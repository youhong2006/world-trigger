using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    public class ShootingSystem : MonoBehaviour
    {
        private sealed class ActiveProjectile
        {
            public TriggerType Type;
            public GameObject Visual;
            public float Size;
            public Vector3 StartPos;
            public Vector3 TargetPos;
            public Vector3 Position;
            public Vector3 Velocity;
            public BulletGuidanceData Guidance;
            public float Speed;
            public float Damage;
            public float MaxRange;
            public float Traveled;
            public ITargetable HomingTarget;
            public bool Expired;
        }

        private sealed class QueuedShot
        {
            public TriggerType Type;
            public WeaponTuneConfig Config;
            public Vector3 Origin;
            public Vector3 AimPoint;
            public ITargetable LockedTarget;
            public int BulletIndex;
            public int TotalBullets;
            public float DelayRemaining;
        }

        private sealed class BlastEffect
        {
            public GameObject Visual;
            public float Elapsed;
            public float Duration;
            public float MaxRadius;
        }

        [Header("References")]
        [SerializeField] private BorderPlayerMotor playerMotor;
        [SerializeField] private BorderCameraRig cameraRig;
        [SerializeField] private TrionCore trionCore;
        [SerializeField] private BattleBody battleBody;
        [SerializeField] private TriggerArmory triggerArmory;

        [Header("Targeting")]
        [SerializeField] private float maxLockRange = 160f;
        [SerializeField] private LayerMask hitMask = ~0;

        private readonly Dictionary<TriggerSide, TriggerType> _preparedCubeType = new Dictionary<TriggerSide, TriggerType>
        {
            { TriggerSide.Main, TriggerType.None },
            { TriggerSide.Sub, TriggerType.None }
        };

        private readonly float[] _expandTime = new float[2];
        private readonly int[] _preparedCount = new int[2];
        private readonly Dictionary<TriggerType, TrionBatch> _batches = new Dictionary<TriggerType, TrionBatch>();
        private readonly RaycastHit[] _impactHits = new RaycastHit[16];
        private int _impactEffects;

        private readonly List<ActiveProjectile> _projectiles = new List<ActiveProjectile>();
        private readonly List<QueuedShot> _queuedShots = new List<QueuedShot>();
        private readonly List<BlastEffect> _blasts = new List<BlastEffect>();
        private readonly List<ITargetable> _targetBuffer = new List<ITargetable>();

        private Material _cyanMat;
        private Material _viperMat;
        private Material _houndMat;
        private Material _meteorMat;
        private Material _blastMat;
        private LineRenderer _viperPreviewLine;

        public ITargetable CurrentAimTarget { get; private set; }
        public int ShotsFired { get; private set; }
        public int ShotsHit { get; private set; }
        public float Accuracy => ShotsFired > 0 ? Mathf.Clamp01((float)ShotsHit / ShotsFired) : 0f;
        public bool HasAnyPreparedCube => HasPreparedCube(TriggerSide.Main) || HasPreparedCube(TriggerSide.Sub);

        public event Action<int> OnShotFired;
        public event Action<ITargetable, float> OnTargetHit;

        private void Awake()
        {
            DiscoverReferences();
            BuildMaterials();
            foreach (TriggerType type in new[] { TriggerType.Asteroid, TriggerType.Viper, TriggerType.Hound, TriggerType.Meteor })
                _batches[type] = new TrionBatch(GetMaterialForTrigger(type));
        }

        private void OnDestroy()
        {
            ResetAll();
            foreach (var batch in _batches.Values) batch.Dispose();
            if (_cyanMat != null) Destroy(_cyanMat);
            if (_viperMat != null) Destroy(_viperMat);
            if (_houndMat != null) Destroy(_houndMat);
            if (_meteorMat != null) Destroy(_meteorMat);
            if (_blastMat != null) Destroy(_blastMat);
            if (_viperPreviewLine != null) Destroy(_viperPreviewLine.gameObject);
        }

        private void DiscoverReferences()
        {
            if (playerMotor == null) playerMotor = GetComponent<BorderPlayerMotor>();
            if (playerMotor == null) playerMotor = FindFirstObjectByType<BorderPlayerMotor>();
            if (cameraRig == null) cameraRig = FindFirstObjectByType<BorderCameraRig>();
            if (trionCore == null) trionCore = GetComponent<TrionCore>();
            if (trionCore == null) trionCore = FindFirstObjectByType<TrionCore>();
            if (battleBody == null) battleBody = GetComponent<BattleBody>();
            if (battleBody == null) battleBody = FindFirstObjectByType<BattleBody>();
            if (triggerArmory == null) triggerArmory = GetComponent<TriggerArmory>();
            if (triggerArmory == null) triggerArmory = FindFirstObjectByType<TriggerArmory>();
        }

        private void BuildMaterials()
        {
            Color cyan = GameConfig.TacticalCyan;
            _cyanMat = GameManager.CreateTrionMaterial(new Color(cyan.r, cyan.g, cyan.b, 0.86f), cyan * 2.4f, true);
            Color viper = new Color(0.24f, 0.96f, 0.62f, 0.88f);
            _viperMat = GameManager.CreateTrionMaterial(viper, viper * 2.5f, true);
            Color hound = new Color(0.32f, 0.78f, 1.0f, 0.88f);
            _houndMat = GameManager.CreateTrionMaterial(hound, hound * 2.5f, true);
            Color meteor = new Color(1.0f, 0.56f, 0.22f, 0.90f);
            _meteorMat = GameManager.CreateTrionMaterial(meteor, meteor * 2.8f, true);
            _blastMat = GameManager.CreateTrionMaterial(
                new Color(1.0f, 0.52f, 0.18f, 0.38f),
                new Color(1.0f, 0.45f, 0.12f, 1f) * 3.0f,
                true);
        }

        public bool HasPreparedCube(TriggerSide side)
        {
            return _preparedCubeType.TryGetValue(side, out TriggerType t) && t != TriggerType.None;
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsPaused) return;

            _impactEffects = 0;
            UpdateQueuedShots(dt);
            UpdateProjectiles(dt);
            UpdateBlasts(dt);
            ValidateCurrentTarget();
            UpdatePreparedCubeVisuals(dt);
            UpdateViperPreviewLine();

            if (gm != null && !gm.IsGameplayActive) return;
            if (playerMotor == null || triggerArmory == null)
            {
                DiscoverReferences();
                if (playerMotor == null || triggerArmory == null) return;
            }

            if (playerMotor.IsSeated) return;

            // T cycles visible ITargetable target
            if (Input.GetKeyDown(KeyCode.T))
            {
                CycleTarget();
            }

            // E generates/stows floating Trion cube (free, 0 Trion)
            if (Input.GetKeyDown(KeyCode.E))
            {
                HandlePrepareToggle();
            }

            if (Input.GetMouseButtonDown(1) && HasAnyPreparedCube && !FullGuardRequested())
            {
                TriggerSide side = HasPreparedCube(triggerArmory.FireSide) ? triggerArmory.FireSide : Other(triggerArmory.FireSide);
                triggerArmory.SetFireSide(side);
                triggerArmory.CycleSplitCount(HasPreparedCube(Other(side)));
                UpdatePreparedCubeVisuals(0f);
            }

            if (Input.GetMouseButtonDown(0) && Cursor.lockState == CursorLockMode.Locked)
                FireActiveTrigger();
        }

        private static TriggerSide Other(TriggerSide side) => side == TriggerSide.Main ? TriggerSide.Sub : TriggerSide.Main;

        private void HandlePrepareToggle() => PrepareOrStowCube(triggerArmory.FireSide);

        public void PrepareOrStowCube(TriggerSide side)
        {
            if (triggerArmory == null || playerMotor == null || playerMotor.IsSeated || FullGuardRequested()) return;
            if (HasAnyPreparedCube)
            {
                StowCube(TriggerSide.Main);
                StowCube(TriggerSide.Sub);
                return;
            }

            if (!TriggerArmory.IsShootingTrigger(triggerArmory.GetUsableTrigger(side))) side = Other(side);
            if (!TriggerArmory.IsShootingTrigger(triggerArmory.GetUsableTrigger(side)))
            {
                GameManager.Instance?.Notify("請先選擇可用的射擊觸發器");
                return;
            }
            triggerArmory.SetFireSide(side);
            PrepareCube(side);
            if (TriggerArmory.IsShootingTrigger(triggerArmory.GetUsableTrigger(Other(side)))) PrepareCube(Other(side));
            UpdatePreparedCubeVisuals(0f);
        }

        private void PrepareCube(TriggerSide side)
        {
            _preparedCubeType[side] = triggerArmory.GetUsableTrigger(side);
            _preparedCount[(int)side] = 0;
        }

        private void StowCube(TriggerSide side)
        {
            _preparedCubeType[side] = TriggerType.None;
            _preparedCount[(int)side] = 0;
        }

        private bool FullGuardRequested()
        {
            MeleeCombat melee = GameManager.Instance?.MeleeCombat;
            return melee != null && (melee.IsFullGuard || melee.WantsFullGuard);
        }

        private static Color GetTriggerColor(TriggerType type)
        {
            return type switch
            {
                TriggerType.Viper => new Color(0.24f, 0.96f, 0.62f, 1f),
                TriggerType.Hound => new Color(0.32f, 0.78f, 1.0f, 1f),
                TriggerType.Meteor => new Color(1.0f, 0.56f, 0.22f, 1f),
                _ => GameConfig.TacticalCyan
            };
        }

        private void UpdatePreparedCubeVisuals(float dt)
        {
            if (playerMotor == null || triggerArmory == null) return;

            UpdateSingleCubeVisual(TriggerSide.Main, dt);
            UpdateSingleCubeVisual(TriggerSide.Sub, dt);
            if (!HasAnyPreparedCube) return;
            TriggerSide other = HasPreparedCube(TriggerSide.Main) ? TriggerSide.Sub : TriggerSide.Main;
            if (!HasPreparedCube(other) && TriggerArmory.IsShootingTrigger(triggerArmory.GetUsableTrigger(other)))
            {
                PrepareCube(other);
                UpdateSingleCubeVisual(other, 0f);
            }
        }

        private void UpdateSingleCubeVisual(TriggerSide side, float dt)
        {
            if (!HasPreparedCube(side)) return;

            TriggerType currentUsable = triggerArmory.GetUsableTrigger(side);
            if (!TriggerArmory.IsShootingTrigger(currentUsable) || currentUsable != _preparedCubeType[side])
            {
                StowCube(side);
                return;
            }

            int index = (int)side;
            int count = triggerArmory.GetWeaponConfig(currentUsable).count;
            if (_preparedCount[index] != count)
            {
                _preparedCount[index] = count;
                _expandTime[index] = 0f;
                BorderAudioSystem.Instance?.PlayCubeSplit();
            }
            _expandTime[index] = Mathf.Min(1f, _expandTime[index] + dt / 0.24f);
        }

        private float CubeSize => Mathf.Lerp(0.32f, 0.56f, trionCore != null ? trionCore.Normalized : 1f);

        private void LateUpdate()
        {
            foreach (var batch in _batches.Values) batch.Clear();
            DrawFormation(TriggerSide.Main);
            DrawFormation(TriggerSide.Sub);
            for (int i = 0; i < _projectiles.Count; i++)
            {
                ActiveProjectile p = _projectiles[i];
                if (p.Visual == null)
                    _batches[p.Type].Add(p.Position, Quaternion.LookRotation(p.Velocity), p.Size, Mathf.Clamp(p.Speed * 0.008f, 0.18f, 1.2f));
            }
            foreach (var batch in _batches.Values) batch.Draw();
        }

        private void DrawFormation(TriggerSide side)
        {
            if (!HasPreparedCube(side) || playerMotor == null) return;
            TriggerType type = _preparedCubeType[side];
            WeaponTuneConfig cfg = triggerArmory.GetWeaponConfig(type);
            float size = CubeSize / GridSize(cfg.count);
            Quaternion rotation = Quaternion.Euler(10f, Time.time * 32f, 6f);
            for (int i = 0; i < cfg.count; i++)
                _batches[type].Add(ComputeMuzzleOrigin(side, i, cfg.count), rotation, size, size);
        }

        public bool FireActiveTrigger()
        {
            if (triggerArmory == null || playerMotor == null || playerMotor.IsSeated || FullGuardRequested()) return false;
            TriggerSide side = triggerArmory.FireSide;
            TriggerType type = triggerArmory.GetUsableTrigger(side);
            if (type == TriggerType.Blade) return false;
            if (!TriggerArmory.IsShootingTrigger(type))
            {
                side = Other(side);
                type = triggerArmory.GetUsableTrigger(side);
                if (!TriggerArmory.IsShootingTrigger(type)) return false;
                triggerArmory.SetFireSide(side);
            }

            TriggerType second = triggerArmory.GetUsableTrigger(Other(side));
            bool dual = TriggerArmory.IsShootingTrigger(second);
            float cost = GameConfig.ShotBatchCost * (dual ? 2 : 1);
            if (trionCore != null && !trionCore.TrySpend(cost))
            {
                GameManager.Instance?.Notify("三離子不足，無法發射");
                return false;
            }
            // Both hands release on the same frame, even with a burst preset on one side.
            float delay = triggerArmory.GetWeaponConfig(type).delay;
            if (dual) delay = Mathf.Max(delay, triggerArmory.GetWeaponConfig(second).delay);
            FireBatch(side, type, dual, delay);
            if (dual) FireBatch(Other(side), second, true, delay);
            return true;
        }

        private void FireBatch(TriggerSide side, TriggerType type, bool dual, float releaseDelay)
        {
            WeaponTuneConfig cfg = triggerArmory.GetWeaponConfig(type).Clone();
            Vector3 aimPoint = ResolveAimPoint(cfg.range, out ITargetable aimHitTarget);
            ITargetable lockTarget = CurrentAimTarget != null && CurrentAimTarget.IsAlive
                ? CurrentAimTarget
                : aimHitTarget;

            int count = Mathf.Max(1, cfg.count);
            Vector3 center = playerMotor.transform.position + Vector3.up * 1.35f;
            for (int i = 0; i < count; i++)
            {
                Vector3 origin = ComputeMuzzleOrigin(side, i, count);
                // Keep a wide formation from starting a shot behind solid cover.
                if (Physics.Linecast(center, origin, out RaycastHit obstruction, hitMask, QueryTriggerInteraction.Ignore)
                    && !obstruction.transform.IsChildOf(playerMotor.transform))
                    origin = obstruction.point + obstruction.normal * 0.035f;
                float delay = releaseDelay + (!dual && cfg.mode == FireMode.Burst ? i * cfg.burstInterval : 0f);
                if (delay <= 0.0001f)
                {
                    SpawnProjectile(type, cfg, origin, aimPoint, lockTarget, i, count);
                }
                else
                {
                    _queuedShots.Add(new QueuedShot
                    {
                        Type = type,
                        Config = cfg,
                        Origin = origin,
                        AimPoint = aimPoint,
                        LockedTarget = lockTarget,
                        BulletIndex = i,
                        TotalBullets = count,
                        DelayRemaining = delay
                    });
                }
            }

            StowCube(side);
            ShotsFired++;
            OnShotFired?.Invoke(count);
            BorderAudioSystem.Instance?.PlayFire(type);

            if (cameraRig != null)
            {
                cameraRig.AddShake(type == TriggerType.Meteor ? 0.2f : 0.08f);
            }
        }

        private void UpdateQueuedShots(float dt)
        {
            for (int i = _queuedShots.Count - 1; i >= 0; i--)
            {
                QueuedShot q = _queuedShots[i];
                q.DelayRemaining -= dt;
                if (q.DelayRemaining <= 0f)
                {
                    Vector3 aim = q.LockedTarget != null && q.LockedTarget.IsAlive
                        ? q.LockedTarget.AimPoint
                        : q.AimPoint;
                    SpawnProjectile(q.Type, q.Config, q.Origin, aim, q.LockedTarget, q.BulletIndex, q.TotalBullets);
                    _queuedShots.RemoveAt(i);
                }
            }
        }

        private void SpawnProjectile(
            TriggerType type,
            WeaponTuneConfig cfg,
            Vector3 spawnPos,
            Vector3 aimPoint,
            ITargetable lockTarget,
            int index,
            int total)
        {
            Vector3 targetPos = (lockTarget != null && lockTarget.IsAlive && (type == TriggerType.Hound || cfg.assistAim))
                ? lockTarget.AimPoint
                : aimPoint;

            Vector3 dir = (targetPos - spawnPos).normalized;
            if (dir.sqrMagnitude < 0.001f) dir = transform.forward;

            // Apply controlled spread cone
            if (cfg.spreadDeg > 0.01f && total > 1)
            {
                float spreadRad = cfg.spreadDeg * Mathf.Deg2Rad;
                Vector2 jitter = UnityEngine.Random.insideUnitCircle * Mathf.Tan(spreadRad);
                Vector3 right = Vector3.Cross(Vector3.up, dir).normalized;
                if (right.sqrMagnitude < 0.01f) right = Vector3.right;
                Vector3 up = Vector3.Cross(dir, right).normalized;
                dir = (dir + right * jitter.x + up * jitter.y).normalized;
                targetPos = spawnPos + dir * Vector3.Distance(spawnPos, targetPos);
            }

            BulletGuidanceData guidance = TrajectoryPlan.CreateGuidance(type, cfg, spawnPos, targetPos, index);
            if (guidance != null && guidance.Waypoints.Count > 0)
            {
                Vector3 firstLeg = guidance.Waypoints[0] - spawnPos;
                if (firstLeg.sqrMagnitude > 0.0001f) dir = firstLeg.normalized;
            }

            float perBulletDamage = ComputePerBulletDamage(cfg.damage, total);

            float cubeScale = total == 1 ? 0.22f : (total == 8 ? 0.14f : 0.095f);
            if (type == TriggerType.Meteor) cubeScale *= 1.35f;
            GameObject visual = null;
            if (total <= 8)
            {
                visual = GameObject.CreatePrimitive(PrimitiveType.Cube);
                visual.name = $"TrionBullet_{type}";
                visual.transform.position = spawnPos;
                visual.transform.localScale = new Vector3(cubeScale, cubeScale, cubeScale * 2.6f);
                visual.transform.rotation = Quaternion.LookRotation(dir, Vector3.up);

                Collider col = visual.GetComponent<Collider>();
                if (col != null)
                {
                    col.enabled = false;
                    Destroy(col);
                }

                Material bulletMat = GetMaterialForTrigger(type);
                MeshRenderer mr = visual.GetComponent<MeshRenderer>();
                if (mr != null) mr.sharedMaterial = bulletMat;

                // Glowing Trion beam trail ribbon (makes Asteroid, curving Viper & homing Hound trajectories pop!)
                TrailRenderer tr = visual.AddComponent<TrailRenderer>();
                tr.generateLightingData = true;
                tr.time = type == TriggerType.Viper ? 0.38f : (type == TriggerType.Hound ? 0.32f : 0.20f);
                tr.minVertexDistance = 0.08f;
                tr.startWidth = cubeScale * 1.15f;
                tr.endWidth = 0.01f;
                tr.sharedMaterial = bulletMat;
                tr.numCornerVertices = 2;
            }

            _projectiles.Add(new ActiveProjectile
            {
                Type = type,
                Visual = visual,
                Size = cubeScale,
                StartPos = spawnPos,
                TargetPos = targetPos,
                Position = spawnPos,
                Velocity = dir * cfg.speed,
                Guidance = guidance,
                Speed = cfg.speed,
                Damage = perBulletDamage,
                MaxRange = cfg.range,
                Traveled = 0f,
                HomingTarget = type == TriggerType.Hound ? (lockTarget ?? FindNearestVisibleTarget(spawnPos, dir)) : null,
                Expired = false
            });
        }

        private void UpdateProjectiles(float dt)
        {
            if (_projectiles.Count == 0) return;

            TargetRegistry.GetAliveTargets(_targetBuffer);

            for (int i = _projectiles.Count - 1; i >= 0; i--)
            {
                ActiveProjectile p = _projectiles[i];
                Vector3 prevPos = p.Position;
                Vector3 nextPos = AdvanceProjectilePosition(p, dt);

                Vector3 delta = nextPos - prevPos;
                float stepDist = delta.magnitude;
                p.Traveled += stepDist;

                bool impacted = CheckSweptImpact(p, prevPos, nextPos, out Vector3 hitPoint, out ITargetable hitTarget, out TacticalCover cover);

                if (impacted)
                {
                    if (cover != null && p.Type != TriggerType.Meteor) cover.Damage(p.Damage, hitPoint);
                    if (p.Type == TriggerType.Meteor)
                    {
                        DetonateMeteor(hitPoint, p.Damage);
                    }
                    else if (hitTarget != null)
                    {
                        hitTarget.TakeDamage(p.Damage, false);
                        ShotsHit++;
                        OnTargetHit?.Invoke(hitTarget, p.Damage);
                    }
                    if (p.Type != TriggerType.Meteor && _impactEffects++ < 6)
                    {
                        bool targetHit = hitTarget != null;
                        Color tint = targetHit ? GetTriggerColor(p.Type) : new Color(1f, 0.75f, 0.45f);
                        BorderCombatVFX.Instance?.SpawnShockwave(hitPoint, tint, 0.12f, 1.1f, 0.18f);
                        BorderCombatVFX.Instance?.SpawnSparkBurst(hitPoint, targetHit, 4, 4f);
                        BorderAudioSystem.Instance?.PlayHit(targetHit);
                    }

                    p.Expired = true;
                }
                else if (p.Traveled >= p.MaxRange - 0.001f)
                {
                    if (p.Type == TriggerType.Meteor)
                    {
                        DetonateMeteor(nextPos, p.Damage);
                    }
                    p.Expired = true;
                }
                else
                {
                    p.Position = nextPos;
                    if (p.Visual != null)
                    {
                        p.Visual.transform.position = nextPos;
                        if (delta.sqrMagnitude > 0.0001f)
                        {
                            p.Visual.transform.rotation = Quaternion.LookRotation(delta.normalized, Vector3.up);
                        }
                    }
                }

                if (p.Expired)
                {
                    if (p.Visual != null) Destroy(p.Visual);
                    _projectiles.RemoveAt(i);
                }
            }
        }

        private void UpdateViperPreviewLine()
        {
            GameManager gm = GameManager.Instance;
            bool show = gm != null && gm.IsGameplayActive && triggerArmory != null && playerMotor != null
                && !playerMotor.IsSeated
                && HasPreparedCube(triggerArmory.FireSide)
                && _preparedCubeType[triggerArmory.FireSide] == TriggerType.Viper;

            if (!show)
            {
                if (_viperPreviewLine != null) _viperPreviewLine.enabled = false;
                return;
            }

            if (_viperPreviewLine == null)
            {
                var lineGo = new GameObject("ViperTrajectoryPreview");
                _viperPreviewLine = lineGo.AddComponent<LineRenderer>();
                _viperPreviewLine.generateLightingData = true;
                _viperPreviewLine.useWorldSpace = true;
                _viperPreviewLine.startWidth = 0.075f;
                _viperPreviewLine.endWidth = 0.035f;
                _viperPreviewLine.numCornerVertices = 4;
                _viperPreviewLine.sharedMaterial = _viperMat;
                _viperPreviewLine.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                _viperPreviewLine.receiveShadows = false;
            }

            WeaponTuneConfig cfg = triggerArmory.GetWeaponConfig(TriggerType.Viper);
            Vector3 start = ComputeMuzzleOrigin(triggerArmory.FireSide, 0, 1);
            Vector3 aim = ResolveAimPoint(Mathf.Min(cfg.range, 90f), out _);
            BulletGuidanceData g = TrajectoryPlan.CreateGuidance(TriggerType.Viper, cfg, start, aim, 0);
            if (g == null || g.Waypoints.Count == 0)
            {
                _viperPreviewLine.enabled = false;
                return;
            }

            _viperPreviewLine.enabled = true;
            _viperPreviewLine.positionCount = g.Waypoints.Count + 1;
            _viperPreviewLine.SetPosition(0, start);
            for (int i = 0; i < g.Waypoints.Count; i++)
            {
                _viperPreviewLine.SetPosition(i + 1, g.Waypoints[i]);
            }
        }

        private Vector3 AdvanceProjectilePosition(ActiveProjectile p, float dt)
        {
            float stepBudget = Mathf.Min(p.Speed * dt, Mathf.Max(0f, p.MaxRange - p.Traveled));
            if (stepBudget <= 0.00001f) return p.Position;

            BulletGuidanceData g = p.Guidance;
            if (g == null)
            {
                return p.Position + p.Velocity.normalized * stepBudget;
            }

            // Hound live target tracking shifts remaining waypoints smoothly (matching src/bullet-guidance.js)
            if (g.Type == TriggerType.Hound)
            {
                if (p.HomingTarget == null || !p.HomingTarget.IsAlive)
                {
                    p.HomingTarget = FindNearestVisibleTarget(p.Position, p.Velocity.normalized);
                }

                if (p.HomingTarget != null && p.HomingTarget.IsAlive)
                {
                    float progress = Mathf.Clamp01(p.Traveled / Mathf.Max(1f, g.TotalLength));
                    float strength = TrajectoryPlan.GetTrackingStrength(g.Params, progress);
                    float alpha = 1f - Mathf.Exp(-(1f + strength * 10f) * dt);
                    Vector3 shift = (p.HomingTarget.AimPoint - g.TrackedPoint) * alpha;
                    g.TrackedPoint += shift;
                    for (int i = g.WaypointIndex; i < g.Waypoints.Count; i++)
                    {
                        g.Waypoints[i] += shift;
                    }
                }
            }

            Vector3 pos = p.Position;
            float remaining = stepBudget;
            int safety = 0;

            while (remaining > 0.0001f && safety++ < 8)
            {
                if (g.WaypointIndex < g.Waypoints.Count)
                {
                    Vector3 dest = g.Waypoints[g.WaypointIndex];
                    Vector3 toDest = dest - pos;
                    float gap = toDest.magnitude;
                    if (gap < 0.01f)
                    {
                        g.WaypointIndex++;
                        if (g.Type == TriggerType.Hound && g.WaypointIndex >= g.Waypoints.Count)
                        {
                            Vector3 diveDir = (g.TrackedPoint - pos).normalized;
                            if (diveDir.sqrMagnitude > 0.001f) p.Velocity = diveDir * p.Speed;
                        }
                        continue;
                    }

                    Vector3 legDir = toDest / gap;
                    p.Velocity = legDir * p.Speed;
                    float move = Mathf.Min(remaining, gap);
                    pos += legDir * move;
                    remaining -= move;
                    if (move >= gap - 0.001f)
                    {
                        g.WaypointIndex++;
                        if (g.Type == TriggerType.Hound && g.WaypointIndex >= g.Waypoints.Count)
                        {
                            Vector3 diveDir = (g.TrackedPoint - pos).normalized;
                            if (diveDir.sqrMagnitude > 0.001f) p.Velocity = diveDir * p.Speed;
                        }
                    }
                }
                else
                {
                    if (g.Type == TriggerType.Hound && p.HomingTarget != null && p.HomingTarget.IsAlive)
                    {
                        float progress = Mathf.Clamp01((p.Traveled + (stepBudget - remaining)) / Mathf.Max(1f, g.TotalLength));
                        float strength = TrajectoryPlan.GetTrackingStrength(g.Params, progress);
                        float maxRad = (25f + strength * 395f) * Mathf.Deg2Rad * dt;
                        Vector3 toTarget = (p.HomingTarget.AimPoint - pos).normalized;
                        if (toTarget.sqrMagnitude > 0.001f)
                        {
                            Vector3 steered = Vector3.RotateTowards(p.Velocity.normalized, toTarget, maxRad, 0f);
                            p.Velocity = steered.normalized * p.Speed;
                        }
                    }
                    pos += p.Velocity.normalized * remaining;
                    remaining = 0f;
                }
            }

            return pos;
        }

        private bool CheckSweptImpact(
            ActiveProjectile p,
            Vector3 start,
            Vector3 end,
            out Vector3 hitPoint,
            out ITargetable hitTarget, out TacticalCover cover)
        {
            cover = null;
            hitPoint = end;
            hitTarget = null;

            Vector3 seg = end - start;
            float dist = seg.magnitude;
            if (dist < 0.0001f) return false;
            Vector3 dir = seg / dist;

            float bestT = float.MaxValue;
            Transform playerTransform = playerMotor != null ? playerMotor.transform : null;

            // 1. Swept physics raycast against walls, ground, and target colliders
            RaycastHit[] hits = _impactHits;
            int hitCount = Physics.RaycastNonAlloc(start, dir, hits, dist, hitMask, QueryTriggerInteraction.Ignore);
            if (hitCount == hits.Length)
            {
                hits = Physics.RaycastAll(start, dir, dist, hitMask, QueryTriggerInteraction.Ignore);
                hitCount = hits.Length;
            }
            for (int i = 0; i < hitCount; i++)
            {
                Collider col = hits[i].collider;
                if (col == null) continue;
                if (playerTransform != null && col.transform.IsChildOf(playerTransform)) continue;

                if (hits[i].distance < bestT)
                {
                    bestT = hits[i].distance;
                    hitPoint = hits[i].point;
                    cover = col.GetComponent<TacticalCover>();
                    hitTarget = col.GetComponentInParent<ITargetable>();
                    if (hitTarget != null && !hitTarget.IsAlive) hitTarget = null;
                }
            }

            // 2. Swept proximity check against all alive ITargetable AimPoints (guards thin targets)
            float proximityRadius = p.Type == TriggerType.Meteor ? 0.85f : 0.65f;
            for (int i = 0; i < _targetBuffer.Count; i++)
            {
                ITargetable t = _targetBuffer[i];
                if (t == null || !t.IsAlive) continue;

                float proj = Vector3.Dot(t.AimPoint - start, dir);
                if (proj < -proximityRadius || proj > dist + proximityRadius) continue;

                float clampedProj = Mathf.Clamp(proj, 0f, dist);
                Vector3 closestPt = start + dir * clampedProj;
                float radialDist = Vector3.Distance(closestPt, t.AimPoint);
                if (radialDist <= proximityRadius && clampedProj < bestT)
                {
                    bestT = clampedProj;
                    hitPoint = closestPt;
                    hitTarget = t;
                    cover = null;
                }
            }

            return bestT < float.MaxValue;
        }

        private void DetonateMeteor(Vector3 center, float baseDamage)
        {
            TacticalCover.Blast(center, GameConfig.MeteorBlastRadius, baseDamage);
            if (_impactEffects++ < 4)
            {
                SpawnBlastVisual(center, GameConfig.MeteorBlastRadius);
                BorderCombatVFX.Instance?.SpawnShockwave(center, new Color(1f, 0.56f, 0.22f), 0.8f, GameConfig.MeteorBlastRadius * 1.45f, 0.48f);
                BorderCombatVFX.Instance?.SpawnSparkBurst(center, false, 12, 9.5f);
                BorderAudioSystem.Instance?.PlayExplosion();
            }
            TargetRegistry.GetAliveTargets(_targetBuffer);
            Transform playerTransform = playerMotor != null ? playerMotor.transform : null;

            bool anyHit = false;
            for (int i = 0; i < _targetBuffer.Count; i++)
            {
                ITargetable target = _targetBuffer[i];
                if (target == null || !target.IsAlive) continue;

                Vector3 toTarget = target.AimPoint - center;
                float dist = toTarget.magnitude;
                if (dist > GameConfig.MeteorBlastRadius) continue;

                // Wall occlusion raycast check
                bool occluded = false;
                if (dist > 0.15f)
                {
                    RaycastHit[] hits = Physics.RaycastAll(center, toTarget / dist, dist - 0.1f, hitMask, QueryTriggerInteraction.Ignore);
                    for (int h = 0; h < hits.Length; h++)
                    {
                        Collider col = hits[h].collider;
                        if (col == null) continue;
                        if (playerTransform != null && col.transform.IsChildOf(playerTransform)) continue;
                        ITargetable hitT = col.GetComponentInParent<ITargetable>();
                        if (hitT == target) continue;
                        occluded = true;
                        break;
                    }
                }

                if (occluded) continue;

                float falloff = Mathf.Lerp(1f, 0.25f, dist / GameConfig.MeteorBlastRadius);
                float dmg = baseDamage * falloff;
                target.TakeDamage(dmg, armorBreak: true);
                OnTargetHit?.Invoke(target, dmg);
                anyHit = true;
            }

            if (anyHit) ShotsHit++;

            if (cameraRig != null && playerMotor != null)
            {
                float d = Vector3.Distance(playerMotor.transform.position, center);
                if (d < 35f)
                {
                    cameraRig.AddShake(Mathf.Lerp(0.42f, 0.08f, d / 35f));
                }
            }
        }

        private void SpawnBlastVisual(Vector3 center, float radius)
        {
            GameObject sphere = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            sphere.name = "MeteorBlastVFX";
            sphere.transform.position = center;
            sphere.transform.localScale = Vector3.one * 0.5f;
            Collider c = sphere.GetComponent<Collider>();
            if (c != null) Destroy(c);

            MeshRenderer mr = sphere.GetComponent<MeshRenderer>();
            if (mr != null && _blastMat != null) mr.sharedMaterial = _blastMat;

            _blasts.Add(new BlastEffect
            {
                Visual = sphere,
                Elapsed = 0f,
                Duration = 0.36f,
                MaxRadius = radius
            });
        }

        private void UpdateBlasts(float dt)
        {
            for (int i = _blasts.Count - 1; i >= 0; i--)
            {
                BlastEffect b = _blasts[i];
                b.Elapsed += dt;
                float t = Mathf.Clamp01(b.Elapsed / b.Duration);
                if (b.Visual != null)
                {
                    float diameter = Mathf.Lerp(0.6f, b.MaxRadius * 2f, 1f - Mathf.Pow(1f - t, 3f));
                    b.Visual.transform.localScale = Vector3.one * diameter;
                }

                if (b.Elapsed >= b.Duration)
                {
                    if (b.Visual != null) Destroy(b.Visual);
                    _blasts.RemoveAt(i);
                }
            }
        }

        public void CycleTarget()
        {
            TargetRegistry.GetAliveTargets(_targetBuffer);
            if (_targetBuffer.Count == 0)
            {
                CurrentAimTarget = null;
                if (GameManager.Instance != null) GameManager.Instance.Notify("視野內無可鎖定目標");
                return;
            }

            Ray aimRay = cameraRig != null
                ? cameraRig.GetAimRay()
                : new Ray(transform.position + Vector3.up * GameConfig.EyeHeight, transform.forward);

            List<ITargetable> candidates = new List<ITargetable>();
            for (int i = 0; i < _targetBuffer.Count; i++)
            {
                ITargetable t = _targetBuffer[i];
                if (t == null || !t.IsAlive) continue;
                float dist = Vector3.Distance(aimRay.origin, t.AimPoint);
                if (dist <= maxLockRange)
                {
                    candidates.Add(t);
                }
            }

            if (candidates.Count == 0)
            {
                CurrentAimTarget = null;
                return;
            }

            candidates.Sort((a, b) =>
            {
                float scoreA = Vector3.Angle(aimRay.direction, a.AimPoint - aimRay.origin) + Vector3.Distance(aimRay.origin, a.AimPoint) * 0.15f;
                float scoreB = Vector3.Angle(aimRay.direction, b.AimPoint - aimRay.origin) + Vector3.Distance(aimRay.origin, b.AimPoint) * 0.15f;
                return scoreA.CompareTo(scoreB);
            });

            int currentIdx = candidates.IndexOf(CurrentAimTarget);
            CurrentAimTarget = candidates[(currentIdx + 1) % candidates.Count];

            if (GameManager.Instance != null)
            {
                GameManager.Instance.Notify($"目標鎖定：{CurrentAimTarget.TargetId}");
            }
        }

        private void ValidateCurrentTarget()
        {
            if (CurrentAimTarget == null) return;
            if ((CurrentAimTarget is UnityEngine.Object obj && obj == null) || !CurrentAimTarget.IsAlive)
            {
                CurrentAimTarget = null;
            }
        }

        private Vector3 ResolveAimPoint(float maxRange, out ITargetable directTarget)
        {
            directTarget = null;
            Ray ray = cameraRig != null
                ? cameraRig.GetAimRay()
                : new Ray(transform.position + Vector3.up * GameConfig.EyeHeight, transform.forward);

            Transform playerTransform = playerMotor != null ? playerMotor.transform : null;
            RaycastHit[] hits = Physics.RaycastAll(ray, maxRange, hitMask, QueryTriggerInteraction.Ignore);

            float closest = float.MaxValue;
            Vector3 hitPt = ray.origin + ray.direction * maxRange;

            for (int i = 0; i < hits.Length; i++)
            {
                Collider col = hits[i].collider;
                if (col == null) continue;
                if (playerTransform != null && col.transform.IsChildOf(playerTransform)) continue;

                if (hits[i].distance < closest)
                {
                    closest = hits[i].distance;
                    hitPt = hits[i].point;
                    ITargetable t = col.GetComponentInParent<ITargetable>();
                    directTarget = (t != null && t.IsAlive) ? t : null;
                }
            }

            if (directTarget == null && CurrentAimTarget != null && CurrentAimTarget.IsAlive)
            {
                float angle = Vector3.Angle(ray.direction, CurrentAimTarget.AimPoint - ray.origin);
                if (angle < 12f)
                {
                    directTarget = CurrentAimTarget;
                    hitPt = CurrentAimTarget.AimPoint;
                }
            }

            return hitPt;
        }

        private ITargetable FindNearestVisibleTarget(Vector3 origin, Vector3 forward)
        {
            TargetRegistry.GetAliveTargets(_targetBuffer);
            ITargetable best = null;
            float bestScore = float.MaxValue;

            for (int i = 0; i < _targetBuffer.Count; i++)
            {
                ITargetable t = _targetBuffer[i];
                if (t == null || !t.IsAlive) continue;
                Vector3 toTarget = t.AimPoint - origin;
                float dist = toTarget.magnitude;
                if (dist > 110f || dist < 0.5f) continue;

                float angle = Vector3.Angle(forward, toTarget);
                if (angle > 85f) continue;

                float score = dist + angle * 0.6f;
                if (score < bestScore)
                {
                    bestScore = score;
                    best = t;
                }
            }

            return best;
        }

        private static int GridSize(int count) => count switch { 64 => 4, 27 => 3, 8 => 2, _ => 1 };

        private Vector3 ComputeMuzzleOrigin(TriggerSide side, int index, int total)
        {
            float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
            float sign = side == TriggerSide.Main ? 1f : -1f;
            Vector3 local = new Vector3(sign * 0.64f, 1.38f + Mathf.Sin(Time.time * 4f + sign) * 0.045f, 0.45f);
            int grid = GridSize(total);
            if (grid > 1 && HasPreparedCube(side))
            {
                float radius = triggerArmory.GetWeaponConfig(_preparedCubeType[side]).spreadRadius;
                float t = _expandTime[(int)side];
                float ease = 1f - Mathf.Pow(1f - t, 3f) + Mathf.Sin(t * Mathf.PI) * 0.11f;
                Vector3 cell = new Vector3(index % grid, index / grid % grid, index / (grid * grid));
                cell = cell * (2f / (grid - 1)) - Vector3.one;
                float width = Mathf.LerpUnclamped(CubeSize * 0.5f * (grid - 1) / grid, radius, ease);
                local += new Vector3(sign * (width - 0.18f), width * 0.55f, width * 0.3f);
                local += Vector3.Scale(cell, new Vector3(sign, 0.85f, 0.8f)) * width;
            }
            return playerMotor.transform.position + Quaternion.Euler(0f, yaw, 0f) * local;
        }

        private static float ComputePerBulletDamage(float configDamage, int splitCount)
        {
            if (splitCount <= 1) return configDamage * 1.6f;
            if (splitCount <= 8) return configDamage * 0.55f;
            return configDamage * (splitCount == 64 ? 0.105f : 0.24f);
        }

        private Material GetMaterialForTrigger(TriggerType type)
        {
            return type switch
            {
                TriggerType.Viper => _viperMat,
                TriggerType.Hound => _houndMat,
                TriggerType.Meteor => _meteorMat,
                _ => _cyanMat
            };
        }

        public void ResetAll()
        {
            StowCube(TriggerSide.Main);
            StowCube(TriggerSide.Sub);

            for (int i = _projectiles.Count - 1; i >= 0; i--)
            {
                if (_projectiles[i].Visual != null) Destroy(_projectiles[i].Visual);
            }
            _projectiles.Clear();
            _queuedShots.Clear();

            for (int i = _blasts.Count - 1; i >= 0; i--)
            {
                if (_blasts[i].Visual != null) Destroy(_blasts[i].Visual);
            }
            _blasts.Clear();

            CurrentAimTarget = null;
            ShotsFired = 0;
            ShotsHit = 0;
        }
    }
}
