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
            public Vector3 StartPos;
            public Vector3 TargetPos;
            public Vector3 Position;
            public Vector3 Velocity;
            public string PathId;
            public float LateralSign;
            public float Speed;
            public float Damage;
            public float MaxRange;
            public float Traveled;
            public float CurveDuration;
            public float CurveElapsed;
            public ITargetable HomingTarget;
            public bool Expired;
        }

        private sealed class QueuedShot
        {
            public TriggerType Type;
            public WeaponTuneConfig Config;
            public TriggerSide Side;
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

        private readonly Dictionary<TriggerSide, GameObject> _preparedCubeRoot = new Dictionary<TriggerSide, GameObject>();
        private readonly Dictionary<TriggerSide, int> _preparedCubeCount = new Dictionary<TriggerSide, int>
        {
            { TriggerSide.Main, 0 },
            { TriggerSide.Sub, 0 }
        };

        private readonly List<ActiveProjectile> _projectiles = new List<ActiveProjectile>();
        private readonly List<QueuedShot> _queuedShots = new List<QueuedShot>();
        private readonly List<BlastEffect> _blasts = new List<BlastEffect>();
        private readonly List<ITargetable> _targetBuffer = new List<ITargetable>();

        private Material _cyanMat;
        private Material _viperMat;
        private Material _houndMat;
        private Material _meteorMat;
        private Material _blastMat;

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
        }

        private void OnDestroy()
        {
            ResetAll();
            if (_cyanMat != null) Destroy(_cyanMat);
            if (_viperMat != null) Destroy(_viperMat);
            if (_houndMat != null) Destroy(_houndMat);
            if (_meteorMat != null) Destroy(_meteorMat);
            if (_blastMat != null) Destroy(_blastMat);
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

            UpdateQueuedShots(dt);
            UpdateProjectiles(dt);
            UpdateBlasts(dt);
            ValidateCurrentTarget();
            UpdatePreparedCubeVisuals(dt);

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

            TriggerSide fireSide = triggerArmory.FireSide;
            bool cubeReady = HasPreparedCube(fireSide);

            // Right-Click splits prepared cube 1 -> 8 -> 27
            if (Input.GetMouseButtonDown(1) && cubeReady)
            {
                triggerArmory.CycleSplitCount();
                RebuildPreparedCubeVisual(fireSide);
            }

            // Left-Click fires batch (1.0 Trion per volley/burst regardless of split count)
            if (Input.GetMouseButtonDown(0))
            {
                bool guarding = gm != null && gm.MeleeCombat != null && gm.MeleeCombat.IsGuarding;
                if (!guarding)
                {
                    TriggerType activeFire = triggerArmory.GetUsableTrigger(fireSide);
                    if (cubeReady || TriggerArmory.IsShootingTrigger(activeFire))
                    {
                        FireActiveTrigger();
                    }
                }
            }
        }

        private void HandlePrepareToggle()
        {
            TriggerSide side = triggerArmory.FireSide;
            if (HasPreparedCube(side))
            {
                StowCube(side);
                if (GameManager.Instance != null) GameManager.Instance.Notify("已收起三離子彈方塊");
                return;
            }

            TriggerType active = triggerArmory.GetUsableTrigger(side);
            if (!TriggerArmory.IsShootingTrigger(active))
            {
                TriggerSide other = side == TriggerSide.Main ? TriggerSide.Sub : TriggerSide.Main;
                TriggerType otherType = triggerArmory.GetUsableTrigger(other);
                if (TriggerArmory.IsShootingTrigger(otherType))
                {
                    side = other;
                    triggerArmory.SetFireSide(other);
                    active = otherType;
                }
                else
                {
                    if (GameManager.Instance != null)
                        GameManager.Instance.Notify("目前觸發槽非射擊觸發，或手臂已受創停用");
                    return;
                }
            }

            PrepareCube(side, active);
        }

        public void PrepareOrStowCube(TriggerSide side)
        {
            if (HasPreparedCube(side))
            {
                StowCube(side);
                return;
            }

            if (triggerArmory == null) return;
            TriggerType active = triggerArmory.GetUsableTrigger(side);
            if (TriggerArmory.IsShootingTrigger(active))
            {
                PrepareCube(side, active);
            }
        }

        private void PrepareCube(TriggerSide side, TriggerType type)
        {
            _preparedCubeType[side] = type;
            RebuildPreparedCubeVisual(side);

            if (GameManager.Instance != null)
            {
                WeaponTuneConfig cfg = triggerArmory.GetWeaponConfig(type);
                GameManager.Instance.Notify($"已生成 {GameConfig.TriggerDisplayName(type)} 方塊（分割 {cfg.count}）");
            }
        }

        private void StowCube(TriggerSide side)
        {
            _preparedCubeType[side] = TriggerType.None;
            _preparedCubeCount[side] = 0;
            if (_preparedCubeRoot.TryGetValue(side, out GameObject root) && root != null)
            {
                Destroy(root);
            }
            _preparedCubeRoot[side] = null;
        }

        private void RebuildPreparedCubeVisual(TriggerSide side)
        {
            if (_preparedCubeRoot.TryGetValue(side, out GameObject existing) && existing != null)
            {
                Destroy(existing);
            }

            TriggerType type = _preparedCubeType[side];
            if (type == TriggerType.None || triggerArmory == null)
            {
                _preparedCubeRoot[side] = null;
                _preparedCubeCount[side] = 0;
                return;
            }

            WeaponTuneConfig cfg = triggerArmory.GetWeaponConfig(type);
            int count = cfg != null ? cfg.count : 1;
            _preparedCubeCount[side] = count;

            var container = new GameObject($"TrionCube_{side}_{type}");
            Material mat = GetMaterialForTrigger(type);

            int grid = count >= 27 ? 3 : (count >= 8 ? 2 : 1);
            float subSize = grid == 1 ? 0.34f : (grid == 2 ? 0.145f : 0.095f);
            float spacing = grid == 1 ? 0f : (grid == 2 ? 0.19f : 0.135f);
            float centerOffset = (grid - 1) * 0.5f;

            for (int x = 0; x < grid; x++)
            {
                for (int y = 0; y < grid; y++)
                {
                    for (int z = 0; z < grid; z++)
                    {
                        GameObject sub = GameObject.CreatePrimitive(PrimitiveType.Cube);
                        sub.name = "SubCube";
                        sub.transform.SetParent(container.transform, false);
                        sub.transform.localPosition = new Vector3(
                            (x - centerOffset) * spacing,
                            (y - centerOffset) * spacing,
                            (z - centerOffset) * spacing);
                        sub.transform.localScale = Vector3.one * subSize;

                        Collider c = sub.GetComponent<Collider>();
                        if (c != null) Destroy(c);

                        MeshRenderer mr = sub.GetComponent<MeshRenderer>();
                        if (mr != null && mat != null) mr.sharedMaterial = mat;
                    }
                }
            }

            _preparedCubeRoot[side] = container;
            PositionCubeRoot(side, container);
        }

        private void UpdatePreparedCubeVisuals(float dt)
        {
            if (playerMotor == null || triggerArmory == null) return;

            UpdateSingleCubeVisual(TriggerSide.Main, dt);
            UpdateSingleCubeVisual(TriggerSide.Sub, dt);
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

            WeaponTuneConfig cfg = triggerArmory.GetWeaponConfig(currentUsable);
            if (cfg != null && cfg.count != _preparedCubeCount[side])
            {
                RebuildPreparedCubeVisual(side);
            }

            if (_preparedCubeRoot.TryGetValue(side, out GameObject root) && root != null)
            {
                PositionCubeRoot(side, root);
                root.transform.Rotate(Vector3.up, 52f * dt, Space.Self);
            }
        }

        private void PositionCubeRoot(TriggerSide side, GameObject root)
        {
            if (playerMotor == null || root == null) return;
            float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
            Quaternion yawRot = Quaternion.Euler(0f, yaw, 0f);
            float sideSign = side == TriggerSide.Main ? 1f : -1f;
            float bob = Mathf.Sin(Time.time * 4.5f + sideSign) * 0.04f;

            Vector3 anchor = playerMotor.transform.position
                + Vector3.up * (1.38f + bob)
                + (yawRot * Vector3.right) * (0.64f * sideSign)
                + (yawRot * Vector3.forward) * 0.42f;

            root.transform.position = anchor;
        }

        public bool FireActiveTrigger()
        {
            if (triggerArmory == null || playerMotor == null) return false;

            TriggerSide side = triggerArmory.FireSide;
            if (battleBody != null && !battleBody.IsSideUsable(side))
            {
                if (GameManager.Instance != null) GameManager.Instance.Notify("該側手臂受損，無法射擊");
                return false;
            }

            TriggerType type = HasPreparedCube(side)
                ? _preparedCubeType[side]
                : triggerArmory.GetUsableTrigger(side);

            if (!TriggerArmory.IsShootingTrigger(type)) return false;

            // Always 1.0 Trion per volley/burst regardless of split count (1, 8, or 27)
            if (trionCore != null && !trionCore.TrySpend(GameConfig.ShotBatchCost))
            {
                if (GameManager.Instance != null) GameManager.Instance.Notify("三離子不足，無法發射");
                return false;
            }

            WeaponTuneConfig cfg = triggerArmory.GetWeaponConfig(type).Clone();
            Vector3 aimPoint = ResolveAimPoint(cfg.range, out ITargetable aimHitTarget);
            ITargetable lockTarget = CurrentAimTarget != null && CurrentAimTarget.IsAlive
                ? CurrentAimTarget
                : aimHitTarget;

            int count = Mathf.Max(1, cfg.count);
            for (int i = 0; i < count; i++)
            {
                float delay = cfg.delay + (cfg.mode == FireMode.Burst ? i * cfg.burstInterval : 0f);
                if (delay <= 0.0001f)
                {
                    SpawnProjectile(type, cfg, side, aimPoint, lockTarget, i, count);
                }
                else
                {
                    _queuedShots.Add(new QueuedShot
                    {
                        Type = type,
                        Config = cfg,
                        Side = side,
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

            if (cameraRig != null)
            {
                cameraRig.AddShake(type == TriggerType.Meteor ? 0.2f : 0.08f);
            }

            return true;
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
                    SpawnProjectile(q.Type, q.Config, q.Side, aim, q.LockedTarget, q.BulletIndex, q.TotalBullets);
                    _queuedShots.RemoveAt(i);
                }
            }
        }

        private void SpawnProjectile(
            TriggerType type,
            WeaponTuneConfig cfg,
            TriggerSide side,
            Vector3 aimPoint,
            ITargetable lockTarget,
            int index,
            int total)
        {
            Vector3 spawnPos = ComputeMuzzleOrigin(side, index, total);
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

            float lateralSign = (index % 2 == 0) ? 1f : -1f;
            string pathId = TrajectoryPlan.NormalizePathId(cfg.pathId);
            if (type == TriggerType.Asteroid || type == TriggerType.Meteor)
            {
                pathId = "straight";
            }
            else if (type == TriggerType.Hound && pathId == "straight")
            {
                pathId = "overhead-dive";
            }

            float perBulletDamage = ComputePerBulletDamage(cfg.damage, total);
            float curveLen = TrajectoryPlan.EstimateWorldLength(spawnPos, targetPos, pathId, lateralSign);
            float curveDuration = cfg.speed > 0.1f ? Mathf.Max(0.05f, curveLen / cfg.speed) : 1f;

            GameObject visual = GameObject.CreatePrimitive(PrimitiveType.Cube);
            visual.name = $"TrionBullet_{type}";
            visual.transform.position = spawnPos;
            float cubeScale = total == 1 ? 0.24f : (total == 8 ? 0.15f : 0.10f);
            if (type == TriggerType.Meteor) cubeScale *= 1.35f;
            visual.transform.localScale = new Vector3(cubeScale, cubeScale, cubeScale * 1.9f);
            visual.transform.rotation = Quaternion.LookRotation(dir, Vector3.up);

            Collider col = visual.GetComponent<Collider>();
            if (col != null) Destroy(col);

            MeshRenderer mr = visual.GetComponent<MeshRenderer>();
            if (mr != null) mr.sharedMaterial = GetMaterialForTrigger(type);

            _projectiles.Add(new ActiveProjectile
            {
                Type = type,
                Visual = visual,
                StartPos = spawnPos,
                TargetPos = targetPos,
                Position = spawnPos,
                Velocity = dir * cfg.speed,
                PathId = pathId,
                LateralSign = lateralSign,
                Speed = cfg.speed,
                Damage = perBulletDamage,
                MaxRange = cfg.range,
                Traveled = 0f,
                CurveDuration = curveDuration,
                CurveElapsed = 0f,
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

                bool impacted = CheckSweptImpact(p, prevPos, nextPos, out Vector3 hitPoint, out ITargetable hitTarget);

                if (impacted)
                {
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

                    p.Expired = true;
                }
                else if (p.Traveled >= p.MaxRange)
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

        private Vector3 AdvanceProjectilePosition(ActiveProjectile p, float dt)
        {
            if (p.Type == TriggerType.Viper)
            {
                p.CurveElapsed += dt;
                float t = p.CurveElapsed / p.CurveDuration;
                if (t <= 1f)
                {
                    Vector3 sampled = TrajectoryPlan.SampleWorldPoint(p.StartPos, p.TargetPos, p.PathId, t, p.LateralSign);
                    Vector3 stepDir = sampled - p.Position;
                    if (stepDir.sqrMagnitude > 0.00001f)
                    {
                        p.Velocity = stepDir.normalized * p.Speed;
                    }
                    return sampled;
                }
                return p.Position + p.Velocity * dt;
            }

            if (p.Type == TriggerType.Hound)
            {
                p.CurveElapsed += dt;

                if (p.HomingTarget == null || !p.HomingTarget.IsAlive)
                {
                    p.HomingTarget = FindNearestVisibleTarget(p.Position, p.Velocity.normalized);
                }

                Vector3 desiredDir = p.Velocity.normalized;
                if (p.CurveElapsed < p.CurveDuration * 0.32f)
                {
                    float lookAheadT = Mathf.Clamp01((p.CurveElapsed + 0.08f) / p.CurveDuration);
                    Vector3 dest = p.HomingTarget != null && p.HomingTarget.IsAlive
                        ? p.HomingTarget.AimPoint
                        : p.TargetPos;
                    Vector3 arcPt = TrajectoryPlan.SampleWorldPoint(p.StartPos, dest, p.PathId, lookAheadT, p.LateralSign);
                    Vector3 toArc = arcPt - p.Position;
                    if (toArc.sqrMagnitude > 0.001f) desiredDir = toArc.normalized;
                }
                else if (p.HomingTarget != null && p.HomingTarget.IsAlive)
                {
                    Vector3 toTarget = p.HomingTarget.AimPoint - p.Position;
                    if (toTarget.sqrMagnitude > 0.001f) desiredDir = toTarget.normalized;
                }

                float maxRadians = 280f * Mathf.Deg2Rad * dt;
                Vector3 steered = Vector3.RotateTowards(p.Velocity.normalized, desiredDir, maxRadians, 0f);
                p.Velocity = steered.normalized * p.Speed;
                return p.Position + p.Velocity * dt;
            }

            // Asteroid & Meteor: linear swept ballistics
            return p.Position + p.Velocity * dt;
        }

        private bool CheckSweptImpact(
            ActiveProjectile p,
            Vector3 start,
            Vector3 end,
            out Vector3 hitPoint,
            out ITargetable hitTarget)
        {
            hitPoint = end;
            hitTarget = null;

            Vector3 seg = end - start;
            float dist = seg.magnitude;
            if (dist < 0.0001f) return false;
            Vector3 dir = seg / dist;

            float bestT = float.MaxValue;
            Transform playerTransform = playerMotor != null ? playerMotor.transform : null;

            // 1. Swept physics raycast against walls, ground, and target colliders
            RaycastHit[] hits = Physics.RaycastAll(start, dir, dist, hitMask, QueryTriggerInteraction.Ignore);
            for (int i = 0; i < hits.Length; i++)
            {
                Collider col = hits[i].collider;
                if (col == null) continue;
                if (playerTransform != null && col.transform.IsChildOf(playerTransform)) continue;

                if (hits[i].distance < bestT)
                {
                    bestT = hits[i].distance;
                    hitPoint = hits[i].point;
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
                }
            }

            return bestT < float.MaxValue;
        }

        private void DetonateMeteor(Vector3 center, float baseDamage)
        {
            SpawnBlastVisual(center, GameConfig.MeteorBlastRadius);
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

        private Vector3 ComputeMuzzleOrigin(TriggerSide side, int index, int total)
        {
            if (_preparedCubeRoot.TryGetValue(side, out GameObject root) && root != null)
            {
                Vector3 jitter = total > 1 ? UnityEngine.Random.insideUnitSphere * 0.16f : Vector3.zero;
                return root.transform.position + jitter;
            }

            float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
            Quaternion rot = Quaternion.Euler(0f, yaw, 0f);
            float sideSign = side == TriggerSide.Main ? 1f : -1f;
            Vector3 offset = total > 1 ? UnityEngine.Random.insideUnitSphere * 0.18f : Vector3.zero;
            return playerMotor.transform.position
                + Vector3.up * 1.38f
                + (rot * Vector3.right) * (0.58f * sideSign)
                + (rot * Vector3.forward) * 0.5f
                + offset;
        }

        private static float ComputePerBulletDamage(float configDamage, int splitCount)
        {
            if (splitCount <= 1) return configDamage * 1.6f;
            if (splitCount <= 8) return configDamage * 0.55f;
            return configDamage * 0.24f;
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
