using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    public interface ITargetable
    {
        string TargetId { get; }
        Vector3 AimPoint { get; }
        float Health { get; }
        float MaxHealth { get; }
        bool IsAlive { get; }
        void TakeDamage(float amount, bool armorBreak = false);
    }

    public static class TargetRegistry
    {
        private static readonly List<ITargetable> _registered = new List<ITargetable>();
        private static readonly List<ITargetable> _discoveredCache = new List<ITargetable>();
        private static float _lastDiscoveryTime = -10f;

        public static void Register(ITargetable target)
        {
            if (target == null) return;
            if (!_registered.Contains(target))
            {
                _registered.Add(target);
            }
        }

        public static void Unregister(ITargetable target)
        {
            if (target == null) return;
            _registered.Remove(target);
        }

        public static void GetAliveTargets(List<ITargetable> results)
        {
            results.Clear();

            for (int i = _registered.Count - 1; i >= 0; i--)
            {
                ITargetable t = _registered[i];
                if (IsDestroyedUnityObject(t))
                {
                    _registered.RemoveAt(i);
                    continue;
                }

                if (t.IsAlive)
                {
                    results.Add(t);
                }
            }

            // Refresh scene scan periodically so external ITargetable targets (e.g., 7F Sniper Range) work automatically
            if (Time.unscaledTime - _lastDiscoveryTime > 0.5f)
            {
                _lastDiscoveryTime = Time.unscaledTime;
                _discoveredCache.Clear();
                MonoBehaviour[] behaviours = UnityEngine.Object.FindObjectsByType<MonoBehaviour>(FindObjectsSortMode.None);
                for (int i = 0; i < behaviours.Length; i++)
                {
                    if (behaviours[i] is ITargetable target && !_registered.Contains(target))
                    {
                        _discoveredCache.Add(target);
                    }
                }
            }

            for (int i = _discoveredCache.Count - 1; i >= 0; i--)
            {
                ITargetable t = _discoveredCache[i];
                if (IsDestroyedUnityObject(t))
                {
                    _discoveredCache.RemoveAt(i);
                    continue;
                }

                if (t.IsAlive && !results.Contains(t))
                {
                    results.Add(t);
                }
            }
        }

        private static bool IsDestroyedUnityObject(ITargetable target)
        {
            if (target == null) return true;
            if (target is UnityEngine.Object unityObj)
            {
                return unityObj == null;
            }
            return false;
        }
    }

    public enum TrionArchetype
    {
        BamsterScout,
        MarmodRusher,
        IlgaShooter,
        RabitsBoss
    }

    public enum SoldierState
    {
        Patrol,
        Chase,
        Telegraph,
        Attack,
        Staggered,
        Dead
    }

    public class TrionSoldierAI : MonoBehaviour, ITargetable
    {
        private sealed class EnemyBolt
        {
            public GameObject Visual;
            public Vector3 Position;
            public Vector3 Velocity;
            public float Damage;
            public float RemainingLife;
        }

        [Header("Archetype & Identity")]
        [SerializeField] private string targetId = "TRION-01";
        [SerializeField] private TrionArchetype archetype = TrionArchetype.BamsterScout;

        private float _maxHealth = 75f;
        private float _health = 75f;
        private float _moveSpeed = 6.2f;
        private float _attackDamage = 12f;
        private float _attackRange = 3.1f;
        private float _attackCooldown = 1.45f;
        private float _windupDuration = 0.62f;
        private float _armorMultiplier = 0.9f;
        private float _height = 2.1f;
        private float _radius = 0.62f;
        private bool _isRanged;

        private Vector3 _homePos;
        private Vector3 _patrolTarget;
        private float _stateTimer;
        private float _cooldownTimer = 0.8f;
        private float _hitFlashTimer;
        private float _deathTimer;
        private bool _modelBuilt;
        private bool _attackCommitted;

        private Transform _visualRoot;
        private Transform _weakspotTransform;
        private Material _hullMat;
        private Material _accentMat;
        private Material _coreMat;
        private Material _boltMat;
        private Color _coreBaseColor = GameConfig.TacticalCyan;
        private Color _telegraphColor = new Color(1.0f, 0.48f, 0.12f, 1f);

        private readonly List<EnemyBolt> _bolts = new List<EnemyBolt>();

        public string TargetId => targetId;
        public TrionArchetype Archetype => archetype;
        public SoldierState State { get; private set; } = SoldierState.Patrol;
        public Vector3 AimPoint => transform.position + Vector3.up * (_height * 0.62f);
        public float Health => _health;
        public float MaxHealth => _maxHealth;
        public bool IsAlive => _health > 0f && State != SoldierState.Dead;
        public bool IsBoss => archetype == TrionArchetype.RabitsBoss;

        public event Action<TrionSoldierAI> OnDefeated;

        private void OnEnable()
        {
            TargetRegistry.Register(this);
        }

        private void OnDisable()
        {
            TargetRegistry.Unregister(this);
        }

        private void Start()
        {
            if (!_modelBuilt)
            {
                Initialize(targetId, archetype, transform.position, 1f, 1f, 1f);
            }
        }

        private void OnDestroy()
        {
            TargetRegistry.Unregister(this);
            ClearBolts();
            if (_hullMat != null) Destroy(_hullMat);
            if (_accentMat != null) Destroy(_accentMat);
            if (_coreMat != null) Destroy(_coreMat);
            if (_boltMat != null) Destroy(_boltMat);
        }

        public void Initialize(
            string id,
            TrionArchetype type,
            Vector3 homePos,
            float healthScale = 1f,
            float damageScale = 1f,
            float speedScale = 1f)
        {
            targetId = string.IsNullOrEmpty(id) ? $"TRION-{UnityEngine.Random.Range(10, 99)}" : id;
            archetype = type;
            _homePos = homePos;
            transform.position = homePos;

            ApplyArchetypeStats(type, healthScale, damageScale, speedScale);
            State = SoldierState.Patrol;
            _patrolTarget = PickPatrolPoint();
            _cooldownTimer = UnityEngine.Random.Range(0.4f, 1.1f);
            _stateTimer = 0f;
            _deathTimer = 0f;

            BuildProceduralModel();
            TargetRegistry.Register(this);
        }

        private void ApplyArchetypeStats(TrionArchetype type, float hpScale, float dmgScale, float spdScale)
        {
            switch (type)
            {
                case TrionArchetype.BamsterScout:
                    _maxHealth = 76f * hpScale;
                    _moveSpeed = 6.4f * spdScale;
                    _attackDamage = 13f * dmgScale;
                    _attackRange = 3.2f;
                    _attackCooldown = 1.4f;
                    _windupDuration = 0.62f;
                    _armorMultiplier = 0.9f;
                    _height = 2.15f;
                    _radius = 0.65f;
                    _isRanged = false;
                    break;

                case TrionArchetype.MarmodRusher:
                    _maxHealth = 58f * hpScale;
                    _moveSpeed = 10.2f * spdScale;
                    _attackDamage = 11f * dmgScale;
                    _attackRange = 2.9f;
                    _attackCooldown = 1.05f;
                    _windupDuration = 0.45f;
                    _armorMultiplier = 1.0f;
                    _height = 1.85f;
                    _radius = 0.55f;
                    _isRanged = false;
                    break;

                case TrionArchetype.IlgaShooter:
                    _maxHealth = 70f * hpScale;
                    _moveSpeed = 4.6f * spdScale;
                    _attackDamage = 12f * dmgScale;
                    _attackRange = 54f;
                    _attackCooldown = 1.65f;
                    _windupDuration = 0.78f;
                    _armorMultiplier = 0.85f;
                    _height = 2.3f;
                    _radius = 0.65f;
                    _isRanged = true;
                    break;

                case TrionArchetype.RabitsBoss:
                    _maxHealth = 240f * hpScale;
                    _moveSpeed = 4.3f * spdScale;
                    _attackDamage = 23f * dmgScale;
                    _attackRange = 4.2f;
                    _attackCooldown = 1.85f;
                    _windupDuration = 0.88f;
                    _armorMultiplier = 0.36f;
                    _height = 3.1f;
                    _radius = 0.95f;
                    _isRanged = false;
                    break;
            }

            _health = _maxHealth;
        }

        private void BuildProceduralModel()
        {
            if (_modelBuilt && _visualRoot != null)
            {
                Destroy(_visualRoot.gameObject);
            }

            _modelBuilt = true;

            Color hullColor = archetype == TrionArchetype.RabitsBoss
                ? new Color(0.84f, 0.86f, 0.90f, 1f)
                : new Color(0.14f, 0.19f, 0.25f, 1f);

            Color accentColor = archetype switch
            {
                TrionArchetype.BamsterScout => new Color(0.28f, 0.42f, 0.52f, 1f),
                TrionArchetype.MarmodRusher => new Color(0.72f, 0.22f, 0.24f, 1f),
                TrionArchetype.IlgaShooter => new Color(0.24f, 0.36f, 0.66f, 1f),
                TrionArchetype.RabitsBoss => new Color(0.22f, 0.25f, 0.32f, 1f),
                _ => GameConfig.SteelBorder
            };

            _hullMat = GameManager.CreateTrionMaterial(hullColor, Color.black, false);
            _accentMat = GameManager.CreateTrionMaterial(accentColor, accentColor * 0.15f, false);
            _coreMat = GameManager.CreateTrionMaterial(_coreBaseColor, _coreBaseColor * 2.5f, false);
            _boltMat = GameManager.CreateTrionMaterial(_telegraphColor, _telegraphColor * 3.0f, false);

            var rootGo = new GameObject("SoldierVisual");
            rootGo.transform.SetParent(transform, false);
            _visualRoot = rootGo.transform;

            float s = archetype == TrionArchetype.RabitsBoss ? 1.45f
                : archetype == TrionArchetype.MarmodRusher ? 0.88f : 1.0f;

            // Torso chassis
            CreatePart("Torso", PrimitiveType.Cube, _hullMat, new Vector3(0f, 1.25f * s, 0f), new Vector3(0.72f * s, 0.82f * s, 0.48f * s));
            // Head / sensor pod
            CreatePart("Head", PrimitiveType.Cube, _accentMat, new Vector3(0f, 1.88f * s, 0.04f * s), new Vector3(0.42f * s, 0.36f * s, 0.42f * s));
            // Glowing cyan weakspot core on chest
            GameObject core = CreatePart("WeakspotCore", PrimitiveType.Sphere, _coreMat, new Vector3(0f, 1.32f * s, 0.26f * s), Vector3.one * (0.34f * s));
            _weakspotTransform = core.transform;

            // Limbs / wings by archetype
            if (archetype == TrionArchetype.IlgaShooter)
            {
                CreatePart("HoverRing", PrimitiveType.Cylinder, _accentMat, new Vector3(0f, 0.55f * s, 0f), new Vector3(1.1f * s, 0.08f * s, 1.1f * s));
                CreatePart("LeftPod", PrimitiveType.Cube, _hullMat, new Vector3(-0.62f * s, 1.35f * s, 0.15f * s), new Vector3(0.24f * s, 0.28f * s, 0.92f * s));
                CreatePart("RightPod", PrimitiveType.Cube, _hullMat, new Vector3(0.62f * s, 1.35f * s, 0.15f * s), new Vector3(0.24f * s, 0.28f * s, 0.92f * s));
            }
            else
            {
                // Legs
                CreatePart("LeftLeg", PrimitiveType.Cube, _hullMat, new Vector3(-0.22f * s, 0.45f * s, 0f), new Vector3(0.22f * s, 0.86f * s, 0.24f * s));
                CreatePart("RightLeg", PrimitiveType.Cube, _hullMat, new Vector3(0.22f * s, 0.45f * s, 0f), new Vector3(0.22f * s, 0.86f * s, 0.24f * s));

                // Arms / blades / pauldrons
                Vector3 armScale = archetype == TrionArchetype.MarmodRusher
                    ? new Vector3(0.16f * s, 0.2f * s, 1.05f * s)
                    : new Vector3(0.22f * s, 0.78f * s, 0.26f * s);
                Vector3 armOffset = archetype == TrionArchetype.MarmodRusher
                    ? new Vector3(0.50f * s, 1.2f * s, 0.36f * s)
                    : new Vector3(0.52f * s, 1.18f * s, 0.08f * s);

                CreatePart("LeftArm", PrimitiveType.Cube, _accentMat, new Vector3(-armOffset.x, armOffset.y, armOffset.z), armScale);
                CreatePart("RightArm", PrimitiveType.Cube, _accentMat, armOffset, armScale);

                if (archetype == TrionArchetype.RabitsBoss)
                {
                    CreatePart("LeftPauldron", PrimitiveType.Cube, _hullMat, new Vector3(-0.66f * s, 1.65f * s, 0f), new Vector3(0.45f * s, 0.4f * s, 0.56f * s));
                    CreatePart("RightPauldron", PrimitiveType.Cube, _hullMat, new Vector3(0.66f * s, 1.65f * s, 0f), new Vector3(0.45f * s, 0.4f * s, 0.56f * s));
                    CreatePart("Horns", PrimitiveType.Cube, _coreMat, new Vector3(0f, 2.15f * s, 0f), new Vector3(0.68f * s, 0.14f * s, 0.14f * s));
                }
            }

            CapsuleCollider col = GetComponent<CapsuleCollider>();
            if (col == null) col = gameObject.AddComponent<CapsuleCollider>();
            col.radius = _radius;
            col.height = _height;
            col.center = new Vector3(0f, _height * 0.5f, 0f);
        }

        private GameObject CreatePart(string partName, PrimitiveType type, Material mat, Vector3 localPos, Vector3 localScale)
        {
            GameObject go = GameObject.CreatePrimitive(type);
            go.name = partName;
            go.transform.SetParent(_visualRoot, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = localScale;

            Collider c = go.GetComponent<Collider>();
            if (c != null) Destroy(c);

            MeshRenderer mr = go.GetComponent<MeshRenderer>();
            if (mr != null && mat != null)
            {
                mr.sharedMaterial = mat;
            }
            return go;
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsPaused) return;

            float dt = Time.deltaTime;
            if (dt <= 0f) return;

            UpdateEnemyBolts(dt);
            UpdateCoreVisual(dt);

            if (State == SoldierState.Dead)
            {
                _deathTimer += dt;
                if (_visualRoot != null)
                {
                    float shrink = Mathf.Clamp01(1f - _deathTimer / 0.55f);
                    _visualRoot.localScale = Vector3.one * shrink;
                }
                if (_deathTimer >= 0.55f)
                {
                    Destroy(gameObject);
                }
                return;
            }

            _cooldownTimer = Mathf.Max(0f, _cooldownTimer - dt);

            BorderPlayerMotor player = gm != null ? gm.PlayerMotor : FindFirstObjectByType<BorderPlayerMotor>();
            if (player == null) return;

            Vector3 toPlayer = player.transform.position - transform.position;
            Vector3 flatToPlayer = new Vector3(toPlayer.x, 0f, toPlayer.z);
            float distToPlayer = flatToPlayer.magnitude;

            switch (State)
            {
                case SoldierState.Patrol:
                    UpdatePatrol(dt, distToPlayer);
                    break;
                case SoldierState.Chase:
                    UpdateChase(dt, flatToPlayer, distToPlayer, player);
                    break;
                case SoldierState.Telegraph:
                    UpdateTelegraph(dt, flatToPlayer, player);
                    break;
                case SoldierState.Attack:
                    UpdateAttackRecovery(dt);
                    break;
                case SoldierState.Staggered:
                    _stateTimer -= dt;
                    if (_visualRoot != null)
                    {
                        _visualRoot.localRotation = Quaternion.Euler(Mathf.Sin(Time.time * 28f) * 8f, 0f, 0f);
                    }
                    if (_stateTimer <= 0f)
                    {
                        if (_visualRoot != null) _visualRoot.localRotation = Quaternion.identity;
                        State = SoldierState.Chase;
                    }
                    break;
            }
        }

        private void UpdatePatrol(float dt, float distToPlayer)
        {
            if (distToPlayer <= 85f)
            {
                State = SoldierState.Chase;
                return;
            }

            Vector3 toPatrol = _patrolTarget - transform.position;
            toPatrol.y = 0f;
            if (toPatrol.magnitude < 1.5f)
            {
                _patrolTarget = PickPatrolPoint();
                return;
            }

            MoveHorizontal(toPatrol.normalized * (_moveSpeed * 0.55f), dt);
        }

        private void UpdateChase(float dt, Vector3 flatToPlayer, float distToPlayer, BorderPlayerMotor player)
        {
            if (flatToPlayer.sqrMagnitude > 0.01f)
            {
                FaceDirection(flatToPlayer.normalized, dt);
            }

            bool bossCanShoot = archetype == TrionArchetype.RabitsBoss && distToPlayer > 8f && distToPlayer < 48f;
            float engageDist = (_isRanged || bossCanShoot) ? (_isRanged ? _attackRange : 46f) : _attackRange;

            if (distToPlayer <= engageDist && _cooldownTimer <= 0f)
            {
                if (!(_isRanged || bossCanShoot) || HasLineOfSightToPlayer(player))
                {
                    State = SoldierState.Telegraph;
                    _stateTimer = _windupDuration;
                    _attackCommitted = false;
                    return;
                }
            }

            float desiredStop = _isRanged ? 18f : (_attackRange * 0.78f);
            if (distToPlayer > desiredStop)
            {
                MoveHorizontal(flatToPlayer.normalized * _moveSpeed, dt);
            }
            else if (_isRanged && distToPlayer < 10f)
            {
                MoveHorizontal(-flatToPlayer.normalized * (_moveSpeed * 0.65f), dt);
            }
        }

        private void UpdateTelegraph(float dt, Vector3 flatToPlayer, BorderPlayerMotor player)
        {
            if (flatToPlayer.sqrMagnitude > 0.01f)
            {
                FaceDirection(flatToPlayer.normalized, dt * 1.4f);
            }

            _stateTimer -= dt;
            if (_stateTimer <= 0f && !_attackCommitted)
            {
                _attackCommitted = true;
                ExecuteAttack(player);
                State = SoldierState.Attack;
                _stateTimer = 0.32f;
                _cooldownTimer = _attackCooldown;
            }
        }

        private void UpdateAttackRecovery(float dt)
        {
            _stateTimer -= dt;
            if (_stateTimer <= 0f)
            {
                State = SoldierState.Chase;
            }
        }

        private void ExecuteAttack(BorderPlayerMotor player)
        {
            if (player == null) return;

            Vector3 toPlayer = player.transform.position - transform.position;
            float horizDist = new Vector3(toPlayer.x, 0f, toPlayer.z).magnitude;

            bool fireProjectile = _isRanged || (archetype == TrionArchetype.RabitsBoss && horizDist > _attackRange + 1.5f);
            if (fireProjectile)
            {
                Vector3 muzzle = AimPoint + transform.forward * 0.6f;
                Vector3 targetPos = player.transform.position + Vector3.up * 1.15f;
                Vector3 dir = (targetPos - muzzle).normalized;
                SpawnEnemyBolt(muzzle, dir * (archetype == TrionArchetype.RabitsBoss ? 48f : 42f), _attackDamage);
                return;
            }

            // Melee strike hit check
            if (horizDist <= _attackRange + 0.9f && Mathf.Abs(toPlayer.y) <= 2.4f)
            {
                ApplyHitToPlayer(player, transform.position, player.transform.position + Vector3.up * 1.1f, _attackDamage, allowParryStagger: true);
            }
        }

        private void SpawnEnemyBolt(Vector3 origin, Vector3 velocity, float damage)
        {
            GameObject bolt = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            bolt.name = "TrionSoldierBolt";
            bolt.transform.position = origin;
            bolt.transform.localScale = Vector3.one * (archetype == TrionArchetype.RabitsBoss ? 0.36f : 0.24f);
            Collider c = bolt.GetComponent<Collider>();
            if (c != null) Destroy(c);
            MeshRenderer mr = bolt.GetComponent<MeshRenderer>();
            if (mr != null && _boltMat != null) mr.sharedMaterial = _boltMat;

            _bolts.Add(new EnemyBolt
            {
                Visual = bolt,
                Position = origin,
                Velocity = velocity,
                Damage = damage,
                RemainingLife = 3.2f
            });
        }

        private void UpdateEnemyBolts(float dt)
        {
            if (_bolts.Count == 0) return;
            GameManager gm = GameManager.Instance;
            BorderPlayerMotor player = gm != null ? gm.PlayerMotor : null;

            for (int i = _bolts.Count - 1; i >= 0; i--)
            {
                EnemyBolt bolt = _bolts[i];
                bolt.RemainingLife -= dt;
                Vector3 prevPos = bolt.Position;
                Vector3 nextPos = prevPos + bolt.Velocity * dt;
                Vector3 step = nextPos - prevPos;
                float stepDist = step.magnitude;

                bool hitSomething = false;

                if (stepDist > 0.001f)
                {
                    if (player != null)
                    {
                        Vector3 playerCenter = player.transform.position + Vector3.up * 1.0f;
                        if (DistanceToSegment(playerCenter, prevPos, nextPos) <= 0.72f)
                        {
                            ApplyHitToPlayer(player, prevPos, playerCenter, bolt.Damage, allowParryStagger: false);
                            hitSomething = true;
                        }
                    }

                    if (!hitSomething && Physics.Raycast(prevPos, step / stepDist, out RaycastHit hit, stepDist, ~0, QueryTriggerInteraction.Ignore))
                    {
                        if (!hit.collider.transform.IsChildOf(transform))
                        {
                            hitSomething = true;
                        }
                    }
                }

                bolt.Position = nextPos;
                if (bolt.Visual != null)
                {
                    bolt.Visual.transform.position = nextPos;
                }

                if (hitSomething || bolt.RemainingLife <= 0f)
                {
                    if (bolt.Visual != null) Destroy(bolt.Visual);
                    _bolts.RemoveAt(i);
                }
            }
        }

        private void ApplyHitToPlayer(
            BorderPlayerMotor player,
            Vector3 attackerPos,
            Vector3 impactPoint,
            float damage,
            bool allowParryStagger)
        {
            GameManager gm = GameManager.Instance;
            float mitigated = damage;

            if (gm != null && gm.MeleeCombat != null)
            {
                mitigated = gm.MeleeCombat.DefendIncomingHit(attackerPos, damage, out bool parried, out _);
                if (parried && allowParryStagger)
                {
                    Stagger(1.6f);
                    return;
                }
            }

            if (mitigated <= 0.01f) return;

            if (gm != null && gm.BattleBody != null)
            {
                BodyPartId part = gm.BattleBody.PickHitPart(impactPoint, player.transform);
                gm.BattleBody.ApplyDamage(part, mitigated);
            }

            if (gm != null && gm.CameraRig != null)
            {
                gm.CameraRig.AddShake(0.32f);
            }
        }

        private void MoveHorizontal(Vector3 velocity, float dt)
        {
            Vector3 nextPos = transform.position + velocity * dt;
            // Keep grounded on terrain/floor via downward raycast
            if (Physics.Raycast(nextPos + Vector3.up * 1.8f, Vector3.down, out RaycastHit hit, 5f, ~0, QueryTriggerInteraction.Ignore))
            {
                if (!hit.collider.transform.IsChildOf(transform))
                {
                    nextPos.y = hit.point.y;
                }
            }
            transform.position = nextPos;
        }

        private void FaceDirection(Vector3 dir, float dt)
        {
            Quaternion targetRot = Quaternion.LookRotation(dir, Vector3.up);
            transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, Mathf.Clamp01(dt * 8f));
        }

        private bool HasLineOfSightToPlayer(BorderPlayerMotor player)
        {
            Vector3 origin = AimPoint;
            Vector3 target = player.transform.position + Vector3.up * 1.15f;
            Vector3 dir = target - origin;
            float dist = dir.magnitude;
            if (dist < 0.1f) return true;

            RaycastHit[] hits = Physics.RaycastAll(origin, dir / dist, dist, ~0, QueryTriggerInteraction.Ignore);
            for (int i = 0; i < hits.Length; i++)
            {
                Transform ht = hits[i].collider.transform;
                if (ht.IsChildOf(transform) || ht.IsChildOf(player.transform)) continue;
                return false;
            }
            return true;
        }

        private Vector3 PickPatrolPoint()
        {
            float angle = UnityEngine.Random.Range(0f, Mathf.PI * 2f);
            float dist = UnityEngine.Random.Range(4f, 14f);
            return _homePos + new Vector3(Mathf.Cos(angle) * dist, 0f, Mathf.Sin(angle) * dist);
        }

        private void UpdateCoreVisual(float dt)
        {
            if (_coreMat == null) return;

            if (_hitFlashTimer > 0f)
            {
                _hitFlashTimer = Mathf.Max(0f, _hitFlashTimer - dt);
                SetMaterialGlow(_coreMat, Color.white, Color.white * 3.8f);
            }
            else if (State == SoldierState.Telegraph)
            {
                float flash = 0.65f + 0.35f * Mathf.Sin(Time.time * 32f);
                Color c = Color.Lerp(_telegraphColor, Color.yellow, flash * 0.35f);
                SetMaterialGlow(_coreMat, c, c * 3.6f);
            }
            else if (State == SoldierState.Staggered)
            {
                Color c = new Color(0.55f, 0.85f, 1.0f, 1f);
                SetMaterialGlow(_coreMat, c, c * 1.1f);
            }
            else
            {
                float pulse = 2.0f + Mathf.Sin(Time.time * 4f) * 0.45f;
                SetMaterialGlow(_coreMat, _coreBaseColor, _coreBaseColor * pulse);
            }

            if (_weakspotTransform != null)
            {
                float scaleBoost = State == SoldierState.Telegraph ? 1.25f : 1.0f;
                _weakspotTransform.localScale = Vector3.Lerp(
                    _weakspotTransform.localScale,
                    Vector3.one * ((archetype == TrionArchetype.RabitsBoss ? 0.48f : 0.34f) * scaleBoost),
                    Mathf.Clamp01(dt * 12f));
            }
        }

        private static void SetMaterialGlow(Material mat, Color baseCol, Color emissionCol)
        {
            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", baseCol);
            if (mat.HasProperty("_Color")) mat.SetColor("_Color", baseCol);
            if (mat.HasProperty("_EmissionColor")) mat.SetColor("_EmissionColor", emissionCol);
        }

        public void Stagger(float duration = 1.4f)
        {
            if (!IsAlive) return;
            State = SoldierState.Staggered;
            _stateTimer = Mathf.Max(_stateTimer, duration);
            _attackCommitted = false;
        }

        public void TakeDamage(float amount, bool armorBreak = false)
        {
            if (!IsAlive || amount <= 0f) return;

            float mult = armorBreak ? Mathf.Max(1.15f, _armorMultiplier * 1.5f) : _armorMultiplier;
            float effective = amount * mult;
            _health = Mathf.Max(0f, _health - effective);
            _hitFlashTimer = 0.14f;

            if (armorBreak && State != SoldierState.Dead)
            {
                Stagger(0.75f);
            }
            else if (State == SoldierState.Patrol)
            {
                State = SoldierState.Chase;
            }

            if (_health <= 0f)
            {
                State = SoldierState.Dead;
                _deathTimer = 0f;
                ClearBolts();

                Collider col = GetComponent<Collider>();
                if (col != null) col.enabled = false;

                TargetRegistry.Unregister(this);
                OnDefeated?.Invoke(this);
            }
        }

        private void ClearBolts()
        {
            for (int i = _bolts.Count - 1; i >= 0; i--)
            {
                if (_bolts[i].Visual != null) Destroy(_bolts[i].Visual);
            }
            _bolts.Clear();
        }

        private static float DistanceToSegment(Vector3 p, Vector3 a, Vector3 b)
        {
            Vector3 ab = b - a;
            float lenSq = ab.sqrMagnitude;
            if (lenSq < 0.00001f) return Vector3.Distance(p, a);
            float t = Mathf.Clamp01(Vector3.Dot(p - a, ab) / lenSq);
            return Vector3.Distance(p, a + ab * t);
        }
    }
}
