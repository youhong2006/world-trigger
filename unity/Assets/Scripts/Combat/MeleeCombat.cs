using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    public class MeleeCombat : MonoBehaviour
    {
        private readonly struct MoveSpec
        {
            public readonly string Name;
            public readonly float Windup;
            public readonly float Active;
            public readonly float Recovery;
            public readonly float Damage;
            public readonly float Reach;
            public readonly float ArcAngleDeg;
            public readonly float TrionCost;
            public readonly bool ArmorBreak;

            public MoveSpec(string name, float windup, float active, float recovery, float damage, float reach, float arcDeg, float cost, bool armorBreak)
            {
                Name = name;
                Windup = windup;
                Active = active;
                Recovery = recovery;
                Damage = damage;
                Reach = reach;
                ArcAngleDeg = arcDeg;
                TrionCost = cost;
                ArmorBreak = armorBreak;
            }
        }

        private sealed class SlashVisual
        {
            public GameObject Root;
            public float Elapsed;
            public float Duration;
            public float Radius;
            public Quaternion PlaneRotation;
            public Transform Beam;
            public float SweepAngle;
        }

        private static readonly MoveSpec Light1 = new MoveSpec("light1", 0.11f, 0.12f, 0.20f, 18f, 2.85f, 115f, 0.2f, false);
        private static readonly MoveSpec Light2 = new MoveSpec("light2", 0.10f, 0.13f, 0.21f, 22f, 3.05f, 128f, 0.2f, false);
        private static readonly MoveSpec Light3 = new MoveSpec("light3", 0.16f, 0.15f, 0.30f, 30f, 3.35f, 138f, 0.3f, false);
        private static readonly MoveSpec Aerial = new MoveSpec("aerial", 0.10f, 0.18f, 0.24f, 26f, 3.15f, 130f, 0.25f, false);
        private static readonly MoveSpec Senku = new MoveSpec("senku", 0f, 0.17f, 0.52f, 58f, 22f, 116f, 2f, true);
        private static readonly MoveSpec Heavy = new MoveSpec("heavy", 0.20f, 0.17f, 0.36f, 44f, 3.75f, 108f, 0.5f, true);

        [Header("References")]
        [SerializeField] private BorderPlayerMotor playerMotor;
        [SerializeField] private BorderCameraRig cameraRig;
        [SerializeField] private TrionCore trionCore;
        [SerializeField] private TriggerArmory triggerArmory;
        [SerializeField] private ShootingSystem shootingSystem;

        [Header("Combat Tuning")]
        [SerializeField] private float dodgeSpeed = 18f;
        [SerializeField] private float dodgeCooldown = 0.62f;
        [SerializeField] private float dodgeCost = 0.3f;
        [SerializeField] private float heavyChargeDuration = 0.7f;
        [SerializeField] private LayerMask occlusionMask = ~0;

        private bool _isAttacking;
        private MoveSpec _currentMove;
        private float _attackElapsed;
        private bool _attackHitApplied;
        private int _comboStep;
        private float _comboWindowTimer;
        private bool _bufferedLight;

        private bool _isChargingHeavy;
        private float _heavyChargeProgress;

        private bool _isGuarding;
        private float _guardElapsed;
        private float _guardLockTimer;
        private float _parryCooldownTimer;
        private float _dodgeCooldownTimer;

        private readonly List<ITargetable> _targetBuffer = new List<ITargetable>();
        private readonly HashSet<ITargetable> _hitThisSwing = new HashSet<ITargetable>();
        private readonly List<SlashVisual> _slashVisuals = new List<SlashVisual>();

        private Mesh _edgeMesh;
        private Mesh _slashArcMesh;
        private Mesh _shieldHexMesh;
        private Material _slashMat;
        private Material _shieldMat;
        private GameObject _shieldVisual;
        private GameObject _sphere;
        private Material _gold;
        private Material _sphereMat;
        private Quaternion _swingPlane;
        private bool _coverChecked;

        public bool IsFullGuard { get; private set; }
        public bool WantsFullGuard
        {
            get
            {
                if (triggerArmory == null || !triggerArmory.HasActive(TriggerType.Shield)) return false;
                bool twoShields = triggerArmory.GetUsableTrigger(TriggerSide.Main) == TriggerType.Shield
                               && triggerArmory.GetUsableTrigger(TriggerSide.Sub) == TriggerType.Shield;
                if (twoShields) return Input.GetKey(KeyCode.X) || Input.GetMouseButton(1);
                BattleBody body = GameManager.Instance?.BattleBody;
                return Input.GetKey(KeyCode.X) && (Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift))
                    && (body == null || (body.IsSideUsable(TriggerSide.Main) && body.IsSideUsable(TriggerSide.Sub)));
            }
        }

        public bool IsAttacking => _isAttacking;
        public bool IsChargingHeavy => _isChargingHeavy;
        public bool IsGuarding => _isGuarding;
        public bool IsInParryWindow => _isGuarding && _guardElapsed <= GameConfig.ParryWindowSec;
        public int ComboStep => _comboStep;
        public float HeavyChargeProgress => _heavyChargeProgress;

        public event Action<string> OnMeleeSwing;
        public event Action<Vector3> OnParry;
        public event Action OnGuardBreak;

        private void Awake()
        {
            DiscoverReferences();
            BuildVisualAssets();
        }

        private void OnDestroy()
        {
            ResetAll();
            if (_shieldVisual != null) Destroy(_shieldVisual);
            if (_sphere != null) Destroy(_sphere);
            if (_gold != null) Destroy(_gold);
            if (_sphereMat != null) Destroy(_sphereMat);
            if (_edgeMesh != null) Destroy(_edgeMesh);
            if (_slashArcMesh != null) Destroy(_slashArcMesh);
            if (_shieldHexMesh != null) Destroy(_shieldHexMesh);
            if (_slashMat != null) Destroy(_slashMat);
            if (_shieldMat != null) Destroy(_shieldMat);
        }

        private void DiscoverReferences()
        {
            if (playerMotor == null) playerMotor = GetComponent<BorderPlayerMotor>();
            if (playerMotor == null) playerMotor = FindFirstObjectByType<BorderPlayerMotor>();
            if (cameraRig == null) cameraRig = FindFirstObjectByType<BorderCameraRig>();
            if (trionCore == null) trionCore = GetComponent<TrionCore>();
            if (trionCore == null) trionCore = FindFirstObjectByType<TrionCore>();
            if (triggerArmory == null) triggerArmory = GetComponent<TriggerArmory>();
            if (triggerArmory == null) triggerArmory = FindFirstObjectByType<TriggerArmory>();
            if (shootingSystem == null) shootingSystem = GetComponent<ShootingSystem>();
            if (shootingSystem == null) shootingSystem = FindFirstObjectByType<ShootingSystem>();
        }

        private void BuildVisualAssets()
        {
            _edgeMesh = BuildCrescentSlashMesh(1f, 0.945f, 106f, 32);
            _slashArcMesh = BuildCrescentSlashMesh(1f, 0.64f, 106f, 32);
            _shieldHexMesh = BuildHexShieldMesh(0.95f);

            Color cyan = GameConfig.TacticalCyan;
            _slashMat = GameManager.CreateTrionMaterial(
                new Color(cyan.r, cyan.g, cyan.b, 0.76f),
                cyan * 3.4f,
                transparent: true);

            _shieldMat = BorderCombatVFX.Instance != null
                ? BorderCombatVFX.Instance.CreateHoloMaterial(cyan, 0.48f, 1.85f)
                : GameManager.CreateTrionMaterial(
                    new Color(cyan.r, cyan.g, cyan.b, 0.42f),
                    cyan * 2.2f,
                    transparent: true);

            // Each plane has one face. Rendering both sides avoids opposite normals cancelling out.
            _slashMat.SetInt("_Cull", (int)UnityEngine.Rendering.CullMode.Off);
            if (_shieldMat.HasProperty("_Cull")) _shieldMat.SetInt("_Cull", (int)UnityEngine.Rendering.CullMode.Off);

            _shieldVisual = new GameObject("TrionShieldBarrier");
            MeshFilter mf = _shieldVisual.AddComponent<MeshFilter>();
            mf.sharedMesh = _shieldHexMesh;
            MeshRenderer mr = _shieldVisual.AddComponent<MeshRenderer>();
            mr.sharedMaterial = _shieldMat;

            // Glowing hexagonal perimeter rim frame matching src/battle-visuals.js shieldEdge
            var rimGo = new GameObject("ShieldRim");
            rimGo.transform.SetParent(_shieldVisual.transform, false);
            LineRenderer lr = rimGo.AddComponent<LineRenderer>();
            lr.generateLightingData = true;
            lr.useWorldSpace = false;
            lr.loop = true;
            lr.positionCount = 6;
            lr.startWidth = 0.055f;
            lr.endWidth = 0.055f;
            lr.sharedMaterial = _slashMat;
            for (int i = 0; i < 6; i++)
            {
                float a = i * 60f * Mathf.Deg2Rad;
                lr.SetPosition(i, new Vector3(Mathf.Cos(a) * 0.98f, Mathf.Sin(a) * 0.98f, 0f));
            }

            _shieldVisual.SetActive(false);
            _shieldVisual.transform.SetParent(transform, true);
            _gold = GameManager.CreateTrionMaterial(new Color(1f, 0.78f, 0.18f), new Color(3.5f, 2.3f, 0.38f));
            _gold.SetInt("_Cull", (int)UnityEngine.Rendering.CullMode.Off);
            _sphere = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            _sphere.name = "Full Guard";
            _sphere.GetComponent<Collider>().enabled = false;
            Destroy(_sphere.GetComponent<Collider>());
            _sphere.transform.SetParent(transform, false);
            _sphere.transform.localScale = Vector3.one * 3.1f;
            _sphereMat = BorderCombatVFX.Instance != null
                ? BorderCombatVFX.Instance.CreateHoloMaterial(cyan, 0.22f, 1.35f)
                : GameManager.CreateTrionMaterial(new Color(cyan.r, cyan.g, cyan.b, 0.20f), cyan, true);
            _sphere.GetComponent<MeshRenderer>().sharedMaterial = _sphereMat;
            _sphere.SetActive(false);
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            float dt = Time.deltaTime;
            if (gm != null && gm.IsPaused) return;
            if (dt <= 0f)
            {
                if (_isChargingHeavy && !Input.GetKey(KeyCode.G)) _isChargingHeavy = false;
                return;
            }

            UpdateSlashVisuals(dt);

            if (gm != null && !gm.IsGameplayActive)
            {
                SetGuardState(false);
                return;
            }

            if (playerMotor == null || triggerArmory == null)
            {
                DiscoverReferences();
                if (playerMotor == null || triggerArmory == null) return;
            }

            if (playerMotor.IsSeated)
            {
                SetGuardState(false);
                _isChargingHeavy = false;
                return;
            }

            _dodgeCooldownTimer = Mathf.Max(0f, _dodgeCooldownTimer - dt);
            _guardLockTimer = Mathf.Max(0f, _guardLockTimer - dt);
            _parryCooldownTimer = Mathf.Max(0f, _parryCooldownTimer - dt);
            _comboWindowTimer = Mathf.Max(0f, _comboWindowTimer - dt);

            bool hasBlade = triggerArmory.HasActive(TriggerType.Blade);
            bool hasShield = triggerArmory.HasActive(TriggerType.Shield);

            // Alt directional dodge (18 m/s burst, NO i-frames!)
            if (Input.GetKeyDown(KeyCode.LeftAlt) || Input.GetKeyDown(KeyCode.RightAlt))
            {
                TryDodge();
            }

            // Shield / Guard hold via X or Right-Click (when Right-Click isn't splitting a prepared shooting cube)
            bool preparedCubeOnFireSide = shootingSystem != null && shootingSystem.HasAnyPreparedCube;
            bool wantsGuard = (Input.GetKey(KeyCode.X) || (Input.GetMouseButton(1) && !preparedCubeOnFireSide))
                && (hasShield || hasBlade)
                && _guardLockTimer <= 0f
                && !_isAttacking
                && !_isChargingHeavy;

            SetGuardState(wantsGuard);

            if (_isGuarding)
            {
                _guardElapsed += dt;
                if (hasShield && trionCore != null)
                {
                    if (!trionCore.Drain(GameConfig.ShieldDrainPerSec * dt * (IsFullGuard ? 2f : 1f)))
                    {
                        TriggerGuardBreak();
                    }
                }
                UpdateShieldVisualTransform();
            }

            // Heavy armor-break charge via hold G
            if (hasBlade && !_isGuarding)
            {
                if (Input.GetKeyDown(KeyCode.H) && !_isAttacking && !_isChargingHeavy)
                    StartMeleeMove(Senku, 1f);

                if (Input.GetKeyDown(KeyCode.G) && !_isAttacking)
                {
                    _isChargingHeavy = true;
                    _heavyChargeProgress = 0f;
                }

                if (_isChargingHeavy)
                {
                    _heavyChargeProgress = Mathf.Clamp01(_heavyChargeProgress + dt / heavyChargeDuration);
                    if (Input.GetKeyUp(KeyCode.G))
                    {
                        float charge = _heavyChargeProgress;
                        _isChargingHeavy = false;
                        _heavyChargeProgress = 0f;
                        StartMeleeMove(Heavy, 1f + charge * 0.4f);
                    }
                }
            }
            else if (_isChargingHeavy)
            {
                _isChargingHeavy = false;
                _heavyChargeProgress = 0f;
            }

            // Left-Click 3-hit light combo + aerial slash when Blade is active & selected (or no shooting trigger active on fireSide)
            if (hasBlade && !_isGuarding && !_isChargingHeavy && Input.GetMouseButtonDown(0) && Cursor.lockState == CursorLockMode.Locked)
            {
                TriggerType fireTrigger = triggerArmory.GetUsableTrigger(triggerArmory.FireSide);
                bool meleeOwnsClick = fireTrigger == TriggerType.Blade
                    || (!preparedCubeOnFireSide && !TriggerArmory.IsShootingTrigger(fireTrigger));

                if (meleeOwnsClick)
                {
                    if (_isAttacking)
                    {
                        _bufferedLight = true;
                    }
                    else
                    {
                        StartLightOrAerialAttack();
                    }
                }
            }

            UpdateActiveAttack(dt);
        }

        private void StartLightOrAerialAttack()
        {
            if (!playerMotor.IsGrounded)
            {
                _comboStep = 0;
                StartMeleeMove(Aerial, 1f);
                return;
            }

            _comboStep = _comboWindowTimer > 0f ? (_comboStep % 3) + 1 : 1;
            MoveSpec move = _comboStep switch
            {
                1 => Light1,
                2 => Light2,
                _ => Light3
            };
            StartMeleeMove(move, 1f);
        }

        private void StartMeleeMove(MoveSpec move, float damageMult)
        {
            if (trionCore != null && !trionCore.TrySpend(move.TrionCost))
            {
                if (GameManager.Instance != null) GameManager.Instance.Notify("三離子不足，無法揮斬");
                return;
            }

            _currentMove = new MoveSpec(
                move.Name,
                move.Windup,
                move.Active,
                move.Recovery,
                move.Damage * damageMult,
                move.Reach,
                move.ArcAngleDeg,
                move.TrionCost,
                move.ArmorBreak);

            _isAttacking = true;
            _attackElapsed = 0f;
            _attackHitApplied = false;
            _coverChecked = false;
            _bufferedLight = false;
            _hitThisSwing.Clear();

            if (cameraRig != null)
            {
                playerMotor.SetAimYaw(cameraRig.YawDeg);
            }

            SpawnSlashVisual(move);
            playerMotor?.TriggerSwordAttack();
            BorderAudioSystem.Instance?.PlaySwing(move.ArmorBreak);
            OnMeleeSwing?.Invoke(move.Name);
        }

        private void UpdateActiveAttack(float dt)
        {
            if (!_isAttacking) return;

            float previous = _attackElapsed;
            _attackElapsed += dt;

            if (_attackElapsed >= _currentMove.Windup && previous <= _currentMove.Windup + _currentMove.Active)
            {
                EvaluateMeleeHitWindow();
            }

            float totalDuration = _currentMove.Windup + _currentMove.Active + _currentMove.Recovery;
            if (_attackElapsed >= totalDuration)
            {
                _isAttacking = false;
                _comboWindowTimer = 0.65f;

                if (_bufferedLight && triggerArmory != null && triggerArmory.HasActive(TriggerType.Blade))
                {
                    _bufferedLight = false;
                    StartLightOrAerialAttack();
                }
            }
        }

        private void EvaluateMeleeHitWindow()
        {
            if (playerMotor == null) return;
            TargetRegistry.GetAliveTargets(_targetBuffer);

            Vector3 forward = _swingPlane * Vector3.forward;
            Vector3 origin = playerMotor.transform.position + Vector3.up * 1.2f;
            float halfArc = _currentMove.ArcAngleDeg * 0.5f;
            if (!_coverChecked)
            {
                _coverChecked = true;
                if (TacticalCover.Sweep(origin, _swingPlane, _currentMove.Reach, halfArc, occlusionMask))
                {
                    HitStop();
                    cameraRig?.AddShake(0.22f);
                    BorderAudioSystem.Instance?.PlayHit(true);
                }
            }

            for (int i = 0; i < _targetBuffer.Count; i++)
            {
                ITargetable target = _targetBuffer[i];
                if (target == null || !target.IsAlive || _hitThisSwing.Contains(target)) continue;

                Vector3 toTarget = target.AimPoint - origin;
                float dist = toTarget.magnitude;
                if (dist > _currentMove.Reach + 0.65f) continue;
                if (_currentMove.Name == Senku.Name && Mathf.Abs(Vector3.Dot(toTarget, _swingPlane * Vector3.up)) > 1.3f) continue;

                Vector3 flatDir = new Vector3(toTarget.x, 0f, toTarget.z);
                if (flatDir.sqrMagnitude > 0.001f)
                {
                    float angle = Vector3.Angle(forward, flatDir.normalized);
                    if (angle > halfArc) continue;
                }

                // Simple wall check
                if (dist > 0.25f && IsOccludedByWall(origin, target.AimPoint, target)) continue;

                _hitThisSwing.Add(target);
                target.TakeDamage(_currentMove.Damage, _currentMove.ArmorBreak);
                HitStop();
                BorderCombatVFX.Instance?.SpawnShockwave(target.AimPoint, _currentMove.ArmorBreak ? new Color(1f, 0.78f, 0.32f, 1f) : GameConfig.TacticalCyan, 0.2f, _currentMove.ArmorBreak ? 2.4f : 1.5f, 0.24f);
                BorderCombatVFX.Instance?.SpawnSparkBurst(target.AimPoint, !_currentMove.ArmorBreak, _currentMove.ArmorBreak ? 14 : 8, 6.2f);
                BorderAudioSystem.Instance?.PlayHit(true);

                if (cameraRig != null)
                {
                    cameraRig.AddShake(_currentMove.ArmorBreak ? 0.32f : 0.14f);
                }
            }

        }

        private void HitStop()
        {
            if (_attackHitApplied) return;
            _attackHitApplied = true;
            GameManager.Instance?.BeginHitStop();
        }

        private bool IsOccludedByWall(Vector3 origin, Vector3 targetPoint, ITargetable target)
        {
            Vector3 dir = targetPoint - origin;
            float dist = dir.magnitude;
            RaycastHit[] hits = Physics.RaycastAll(origin, dir / dist, dist - 0.1f, occlusionMask, QueryTriggerInteraction.Ignore);
            for (int i = 0; i < hits.Length; i++)
            {
                Collider col = hits[i].collider;
                if (col == null) continue;
                if (col.transform.IsChildOf(playerMotor.transform)) continue;
                if (col.GetComponentInParent<ITargetable>() == target) continue;
                if (_currentMove.Name == Senku.Name && col.GetComponentInParent<TacticalCover>() != null) continue;
                return true;
            }
            return false;
        }

        private void TryDodge()
        {
            if (_dodgeCooldownTimer > 0f || playerMotor == null) return;
            if (trionCore != null && !trionCore.TrySpend(dodgeCost))
            {
                if (GameManager.Instance != null) GameManager.Instance.Notify("三離子不足，無法閃避");
                return;
            }

            SetGuardState(false);
            _isChargingHeavy = false;
            _isAttacking = false;
            _dodgeCooldownTimer = dodgeCooldown;

            Vector3 dir = playerMotor.MoveInputWorld;
            if (dir.sqrMagnitude < 0.02f)
            {
                float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
                dir = Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
            }
            else
            {
                dir.Normalize();
            }

            // Directional 18 m/s burst with NO invulnerability frames
            playerMotor.ApplyImpulse(new Vector3(dir.x * dodgeSpeed, 1.2f, dir.z * dodgeSpeed));
            playerMotor.TriggerDodgeRoll();
            BorderCombatVFX.Instance?.SpawnShockwave(playerMotor.transform.position + Vector3.up * 0.9f, GameConfig.TacticalCyan, 0.3f, 1.8f, 0.22f);
            BorderAudioSystem.Instance?.PlayDodge();
            if (cameraRig != null) cameraRig.AddShake(0.10f);
        }

        public float DefendIncomingHit(Vector3 attackerPos, float damage)
        {
            return DefendIncomingHit(attackerPos, damage, out _, out _);
        }

        public float DefendIncomingHit(Vector3 attackerPos, float damage, out bool parried, out bool blocked)
        {
            parried = false;
            blocked = false;

            if (!_isGuarding || playerMotor == null) return damage;

            float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
            Vector3 forward = Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
            Vector3 toAttacker = attackerPos - playerMotor.transform.position;
            toAttacker.y = 0f;
            if (toAttacker.sqrMagnitude < 0.0001f) toAttacker = forward;
            else toAttacker.Normalize();

            // Frontal cone check
            if (!IsFullGuard && Vector3.Dot(forward, toAttacker) < 0.25f)
            {
                return damage;
            }

            bool hasBlade = triggerArmory != null && triggerArmory.HasActive(TriggerType.Blade);
            bool hasShield = triggerArmory != null && triggerArmory.HasActive(TriggerType.Shield);

            Vector3 center = playerMotor.transform.position + Vector3.up * 1.05f;
            Vector3 contact = IsFullGuard ? center + (attackerPos - center).normalized * 1.55f : center + forward * 0.95f;
            // 0.18s parry window
            if (_guardElapsed <= GameConfig.ParryWindowSec && (hasBlade || hasShield))
            {
                parried = true;
                blocked = true;
                if (cameraRig != null) cameraRig.AddShake(0.35f);
                if (GameManager.Instance != null) GameManager.Instance.Notify("完美彈反 (PARRY)！");
                Vector3 parryPos = contact;
                BorderCombatVFX.Instance?.SpawnShockwave(parryPos, new Color(0.75f, 1f, 1f, 1f), 0.3f, 3.2f, 0.30f);
                BorderCombatVFX.Instance?.SpawnSparkBurst(parryPos, true, 16, 7.5f);
                BorderAudioSystem.Instance?.PlayParry();
                StaggerNearbyAttacker(attackerPos);
                OnParry?.Invoke(attackerPos);
                return 0f;
            }

            float blockCost = hasShield ? (1.2f + damage * 0.08f) : (1.8f + damage * 0.12f);
            if (trionCore != null && !trionCore.TrySpend(blockCost))
            {
                TriggerGuardBreak();
                return damage;
            }

            blocked = true;
            Vector3 blockPos = contact;
            BorderCombatVFX.Instance?.SpawnShockwave(blockPos, GameConfig.TacticalCyan, 0.2f, 1.6f, 0.20f);
            BorderAudioSystem.Instance?.PlayBlock();
            if (cameraRig != null) cameraRig.AddShake(0.16f);
            return hasShield ? 0f : damage * 0.18f;
        }

        private void StaggerNearbyAttacker(Vector3 attackerPos)
        {
            TrionSoldierAI[] soldiers = FindObjectsByType<TrionSoldierAI>(FindObjectsSortMode.None);
            for (int i = 0; i < soldiers.Length; i++)
            {
                if (soldiers[i] != null && soldiers[i].IsAlive)
                {
                    if (Vector3.Distance(soldiers[i].transform.position, attackerPos) <= 3.5f)
                    {
                        soldiers[i].Stagger(1.6f);
                    }
                }
            }
        }

        private void TriggerGuardBreak()
        {
            SetGuardState(false);
            _guardLockTimer = 0.7f;
            if (playerMotor != null)
            {
                Vector3 pos = playerMotor.transform.position + Vector3.up * 1.15f;
                BorderCombatVFX.Instance?.SpawnShockwave(pos, new Color(1.0f, 0.68f, 0.24f, 1f), 0.4f, 2.8f, 0.35f);
                BorderCombatVFX.Instance?.SpawnSparkBurst(pos, false, 16, 7.2f);
            }
            BorderAudioSystem.Instance?.PlayGuardBreak();
            if (cameraRig != null) cameraRig.AddShake(0.4f);
            if (GameManager.Instance != null) GameManager.Instance.Notify("防禦崩潰！");
            OnGuardBreak?.Invoke();
        }

        private void SetGuardState(bool guarding)
        {
            if (guarding && !_isGuarding)
            {
                _isGuarding = true;
                _guardElapsed = _parryCooldownTimer > 0f ? (GameConfig.ParryWindowSec + 0.1f) : 0f;
                _parryCooldownTimer = 0.45f;
            }
            else if (!guarding && _isGuarding)
            {
                _isGuarding = false;
                _guardElapsed = 0f;
            }

            IsFullGuard = _isGuarding && WantsFullGuard;
            if (_sphere != null) _sphere.SetActive(IsFullGuard);
            if (_shieldVisual != null)
            {
                _shieldVisual.SetActive(_isGuarding && !IsFullGuard);
                if (_isGuarding) UpdateShieldVisualTransform();
            }
        }

        private void UpdateShieldVisualTransform()
        {
            if (_shieldVisual == null || playerMotor == null) return;
            float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
            Quaternion rot = Quaternion.Euler(0f, yaw, 0f);
            _sphere.transform.position = playerMotor.transform.position + Vector3.up * 1.05f;
            _shieldVisual.transform.position = playerMotor.transform.position + Vector3.up * 1.15f + (rot * Vector3.forward) * 0.95f;
            _shieldVisual.transform.rotation = rot;
        }

        private void SpawnSlashVisual(MoveSpec move)
        {
            if (playerMotor == null) return;
            var go = new GameObject($"BladeSlash_{move.Name}");
            MeshFilter mf = go.AddComponent<MeshFilter>();
            mf.sharedMesh = _slashArcMesh;
            MeshRenderer mr = go.AddComponent<MeshRenderer>();
            mr.sharedMaterial = _slashMat;

            float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
            float roll = move.Name switch
            {
                "light1" => -18f,
                "light2" => 162f,
                "light3" => 8f,
                "aerial" => -42f,
                "heavy" => 82f,
                _ => 0f
            };

            go.transform.position = playerMotor.transform.position + Vector3.up * 1.22f;
            _swingPlane = Quaternion.Euler(0f, yaw, roll);
            go.transform.rotation = _swingPlane;
            go.transform.localScale = Vector3.one * move.Reach;
            bool extended = move.Name == Senku.Name;
            var edge = new GameObject("Gold arc");
            edge.transform.SetParent(go.transform, false);
            edge.transform.localScale = Vector3.one * 1.035f;
            edge.AddComponent<MeshFilter>().sharedMesh = _edgeMesh;
            edge.AddComponent<MeshRenderer>().sharedMaterial = _gold;
            // Offset the accent to keep the luminous edge visible from both sides.
            edge.transform.localPosition = Vector3.up * 0.002f;
            Transform beam = null;
            if (extended)
            {
                beam = GameObject.CreatePrimitive(PrimitiveType.Cube).transform;
                beam.GetComponent<Collider>().enabled = false;
                Destroy(beam.GetComponent<Collider>());
                beam.name = "Senku";
                beam.SetParent(go.transform, false);
                beam.localScale = new Vector3(0.006f, 0.006f, 1f);
                beam.localPosition = Vector3.forward * 0.5f;
                beam.GetComponent<MeshRenderer>().sharedMaterial = _gold;
            }
            _slashVisuals.Add(new SlashVisual
            {
                Root = go,
                Duration = move.Windup + move.Active + 0.06f,
                Radius = move.Reach,
                PlaneRotation = _swingPlane,
                Beam = beam,
                SweepAngle = move.ArcAngleDeg
            });
        }

        private void UpdateSlashVisuals(float dt)
        {
            for (int i = _slashVisuals.Count - 1; i >= 0; i--)
            {
                SlashVisual sv = _slashVisuals[i];
                sv.Elapsed += dt;
                float t = Mathf.Clamp01(sv.Elapsed / sv.Duration);

                if (sv.Root != null)
                {
                    if (playerMotor != null)
                    {
                        sv.Root.transform.position = playerMotor.transform.position + Vector3.up * 1.22f;
                    }
                    float sweep = Mathf.SmoothStep(-0.5f, 0.5f, Mathf.Clamp01(t * 1.35f)) * sv.SweepAngle;
                    sv.Root.transform.rotation = sv.PlaneRotation * Quaternion.Euler(0f, sweep * 0.38f, 0f);
                    if (sv.Beam != null)
                    {
                        Quaternion beamRotation = Quaternion.Euler(0f, sweep * 0.62f, 0f);
                        sv.Beam.localRotation = beamRotation;
                        sv.Beam.localPosition = beamRotation * Vector3.forward * 0.5f;
                    }
                    sv.Root.transform.localScale = Vector3.one * (sv.Radius * (1f - Mathf.SmoothStep(0f, 1f, (t - 0.72f) / 0.28f)));
                }

                if (sv.Elapsed >= sv.Duration)
                {
                    if (sv.Root != null) Destroy(sv.Root);
                    _slashVisuals.RemoveAt(i);
                }
            }
        }

        public void ResetAll()
        {
            _isAttacking = false;
            _isChargingHeavy = false;
            _heavyChargeProgress = 0f;
            _comboStep = 0;
            _comboWindowTimer = 0f;
            _bufferedLight = false;
            _dodgeCooldownTimer = 0f;
            _guardLockTimer = 0f;
            _parryCooldownTimer = 0f;
            SetGuardState(false);

            for (int i = _slashVisuals.Count - 1; i >= 0; i--)
            {
                if (_slashVisuals[i].Root != null) Destroy(_slashVisuals[i].Root);
            }
            _slashVisuals.Clear();
        }

        private static Mesh BuildCrescentSlashMesh(float outerRadius, float innerRadius, float arcDeg, int segments)
        {
            Mesh mesh = new Mesh { name = "BladeSlashArcMesh" };
            int vertCount = (segments + 1) * 2;
            Vector3[] verts = new Vector3[vertCount];
            Vector3[] normals = new Vector3[vertCount];
            int[] tris = new int[segments * 6];

            float startRad = -arcDeg * 0.5f * Mathf.Deg2Rad;
            float stepRad = (arcDeg * Mathf.Deg2Rad) / segments;

            for (int i = 0; i <= segments; i++)
            {
                float a = startRad + stepRad * i;
                float sin = Mathf.Sin(a);
                float cos = Mathf.Cos(a);
                float taper = Mathf.Sin((float)i / segments * Mathf.PI);
                float rIn = Mathf.Lerp(outerRadius, innerRadius, taper);

                normals[i * 2] = normals[i * 2 + 1] = Vector3.up;
                verts[i * 2] = new Vector3(sin * rIn, 0f, cos * rIn);
                verts[i * 2 + 1] = new Vector3(sin * outerRadius, 0f, cos * outerRadius);
            }

            int ti = 0;
            for (int i = 0; i < segments; i++)
            {
                int i0 = i * 2;
                int i1 = i0 + 1;
                int i2 = i0 + 2;
                int i3 = i0 + 3;

                tris[ti++] = i0; tris[ti++] = i1; tris[ti++] = i3;
                tris[ti++] = i0; tris[ti++] = i3; tris[ti++] = i2;
            }

            mesh.vertices = verts;
            mesh.triangles = tris;
            mesh.normals = normals;
            mesh.RecalculateBounds();
            return mesh;
        }

        private static Mesh BuildHexShieldMesh(float radius)
        {
            Mesh mesh = new Mesh { name = "TrionShieldHexMesh" };
            Vector3[] verts = new Vector3[7];
            verts[0] = Vector3.zero;
            for (int i = 0; i < 6; i++)
            {
                float a = i * Mathf.PI / 3f;
                verts[i + 1] = new Vector3(Mathf.Cos(a) * radius, Mathf.Sin(a) * radius, 0f);
            }

            int[] tris = new int[18];
            int ti = 0;
            for (int i = 0; i < 6; i++)
            {
                int next = (i + 1) % 6;
                // Front
                tris[ti++] = 0; tris[ti++] = 1 + i; tris[ti++] = 1 + next;
            }

            mesh.vertices = verts;
            mesh.triangles = tris;
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
        }
    }
}
