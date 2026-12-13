using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    public class GrasshopperTrigger : MonoBehaviour
    {
        private sealed class ActivePad
        {
            public GameObject Root;
            public Vector3 Position;
            public float RemainingLife;
            public float ArmDelay;
            public bool BurstOnly;
            public bool Consumed;
        }

        [Header("References")]
        [SerializeField] private BorderPlayerMotor playerMotor;
        [SerializeField] private BorderCameraRig cameraRig;
        [SerializeField] private TrionCore trionCore;
        [SerializeField] private TriggerArmory triggerArmory;

        [Header("Pad Tuning")]
        [SerializeField] private float padRadius = 1.15f;
        [SerializeField] private float padTriggerRadius = 1.25f;
        [SerializeField] private float padTriggerVerticalTolerance = 1.45f;
        [SerializeField] private int maxActivePads = 6;

        private readonly List<ActivePad> _pads = new List<ActivePad>();
        private float _pressedAt;
        private GameObject _previewPad;
        private GameObject _chargeOrb;
        private Mesh _hexMesh;
        private Material _padMaterial;
        private Material _previewMaterial;
        private Material _rimMaterial;

        public int ActivePadCount
        {
            get
            {
                int count = 0;
                for (int i = 0; i < _pads.Count; i++)
                {
                    if (!_pads[i].Consumed && !_pads[i].BurstOnly) count++;
                }
                return count;
            }
        }

        public bool IsCharging { get; private set; }

        private void Awake()
        {
            DiscoverReferences();
            BuildSharedAssets();
            CreatePreviewPad();
        }

        private void OnDestroy()
        {
            ClearAllPads();
            if (_previewPad != null) Destroy(_previewPad);
            if (_chargeOrb != null) Destroy(_chargeOrb);
            if (_hexMesh != null) Destroy(_hexMesh);
            if (_padMaterial != null) Destroy(_padMaterial);
            if (_previewMaterial != null) Destroy(_previewMaterial);
            if (_rimMaterial != null) Destroy(_rimMaterial);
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
        }

        private void BuildSharedAssets()
        {
            _hexMesh = BuildHexagonPrismMesh(padRadius, 0.08f);
            Color cyan = GameConfig.TacticalCyan;
            _padMaterial = BorderCombatVFX.Instance != null
                ? BorderCombatVFX.Instance.CreateHoloMaterial(cyan, 0.74f, 2.2f)
                : GameManager.CreateTrionMaterial(
                    new Color(cyan.r, cyan.g, cyan.b, 0.72f),
                    cyan * 2.4f,
                    transparent: true);
            _previewMaterial = GameManager.CreateTrionMaterial(
                new Color(cyan.r, cyan.g, cyan.b, 0.36f),
                cyan * 1.45f,
                transparent: true);
            _rimMaterial = GameManager.CreateTrionMaterial(
                new Color(0.55f, 1.0f, 1.0f, 1f),
                cyan * 3.8f,
                transparent: false);
        }

        private void CreatePreviewPad()
        {
            _previewPad = new GameObject("GrasshopperPreviewPad");
            _previewPad.transform.SetParent(transform, false);
            MeshFilter mf = _previewPad.AddComponent<MeshFilter>();
            mf.sharedMesh = _hexMesh;
            MeshRenderer mr = _previewPad.AddComponent<MeshRenderer>();
            mr.sharedMaterial = _previewMaterial;
            AttachHexRim(_previewPad, padRadius + 0.04f, 0.05f);
            _previewPad.SetActive(false);

            // Glowing pulsing Trion charge orb in hand while holding Q (matching src/grasshopper-visuals.js)
            _chargeOrb = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            _chargeOrb.name = "GrasshopperHandChargeOrb";
            _chargeOrb.transform.SetParent(transform, false);
            Destroy(_chargeOrb.GetComponent<Collider>());
            _chargeOrb.GetComponent<MeshRenderer>().sharedMaterial = _rimMaterial;
            _chargeOrb.transform.localScale = Vector3.one * 0.16f;
            _chargeOrb.SetActive(false);
        }

        private void AttachHexRim(GameObject parent, float radius, float width)
        {
            var rimGo = new GameObject("HexRim");
            rimGo.transform.SetParent(parent.transform, false);
            LineRenderer lr = rimGo.AddComponent<LineRenderer>();
            lr.generateLightingData = true;
            lr.useWorldSpace = false;
            lr.loop = true;
            lr.positionCount = 6;
            lr.startWidth = width;
            lr.endWidth = width;
            lr.sharedMaterial = _rimMaterial;
            for (int i = 0; i < 6; i++)
            {
                float a = i * 60f * Mathf.Deg2Rad;
                lr.SetPosition(i, new Vector3(Mathf.Cos(a) * radius, 0.06f, Mathf.Sin(a) * radius));
            }
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            if (gm != null && !gm.IsGameplayActive)
            {
                if (IsCharging) Cancel();
                return;
            }

            if (playerMotor == null) DiscoverReferences();
            if (playerMotor == null) return;

            UpdateActivePads(Time.deltaTime);

            bool hasGrasshopper = triggerArmory == null || triggerArmory.HasActive(TriggerType.Grasshopper);
            if (!hasGrasshopper || playerMotor.IsSeated)
            {
                if (IsCharging) Cancel();
                return;
            }

            if (Input.GetKeyDown(KeyCode.Q))
            {
                if (trionCore != null && (trionCore.IsExhausted || trionCore.Remaining < GameConfig.GrasshopperCost))
                {
                    if (gm != null) gm.Notify("三離子不足，無法展開蚱蜢踏板");
                    return;
                }
                if (!playerMotor.IsGrounded && TryFindWall(out RaycastHit wall))
                {
                    if (trionCore != null && !trionCore.TrySpend(GameConfig.GrasshopperCost)) return;
                    Vector3 normal = Vector3.ProjectOnPlane(wall.normal, Vector3.up).normalized;
                    Vector3 alongWall = Vector3.ProjectOnPlane(playerMotor.MoveInputWorld, normal);
                    Vector3 direction = (normal + alongWall * 0.65f + Vector3.up * 1.12f).normalized;
                    GameObject pad = SpawnPadObject(wall.point + normal * 0.18f, 0.42f, true);
                    pad.transform.rotation = Quaternion.FromToRotation(Vector3.up, normal + Vector3.up * 0.14f);
                    TriggerBoostLaunch(true, direction);
                    return;
                }
                _pressedAt = Time.time;
                IsCharging = true;
            }

            if (IsCharging)
            {
                if (Time.time - _pressedAt < 0.18f)
                {
                    if (Input.GetKeyUp(KeyCode.Q)) ExecuteRelease(true);
                    return;
                }
                Vector3 previewPos = ComputePreviewPosition(out _);
                if (_previewPad != null)
                {
                    _previewPad.SetActive(true);
                    _previewPad.transform.position = previewPos;
                    float pulse = 0.95f + Mathf.Sin(Time.time * 10f) * 0.07f;
                    _previewPad.transform.localScale = new Vector3(pulse, 1f, pulse);
                    _previewPad.transform.Rotate(0f, 45f * Time.deltaTime, 0f, Space.World);
                }
                if (_chargeOrb != null && playerMotor != null)
                {
                    _chargeOrb.SetActive(true);
                    float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
                    Quaternion yawRot = Quaternion.Euler(0f, yaw, 0f);
                    _chargeOrb.transform.position = playerMotor.transform.position + Vector3.up * 1.18f + yawRot * new Vector3(0.42f, 0f, 0.34f);
                    float orbPulse = 0.14f + Mathf.Sin(Time.time * 16f) * 0.03f;
                    _chargeOrb.transform.localScale = Vector3.one * orbPulse;
                }

                if (Input.GetKeyUp(KeyCode.Q))
                {
                    ExecuteRelease();
                }
                else if (Input.GetKeyDown(KeyCode.Escape))
                {
                    Cancel();
                }
            }
            else if (_chargeOrb != null && _chargeOrb.activeSelf)
            {
                _chargeOrb.SetActive(false);
            }
        }

        private bool TryFindWall(out RaycastHit wall)
        {
            Vector3 origin = playerMotor.transform.position + Vector3.up * 0.9f;
            Vector3 approach = playerMotor.MoveInputWorld;
            if (approach.sqrMagnitude < 0.01f)
                approach = Quaternion.Euler(0f, cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg, 0f) * Vector3.forward;
            wall = default;
            float best = 1.65f;
            for (int i = 0; i < 8; i++)
            {
                Vector3 dir = Quaternion.Euler(0f, i * 45f, 0f) * approach.normalized;
                if (!Physics.Raycast(origin, dir, out RaycastHit hit, best, ~0, QueryTriggerInteraction.Ignore)) continue;
                if (Mathf.Abs(hit.normal.y) > 0.22f || hit.transform.IsChildOf(playerMotor.transform)
                    || hit.rigidbody != null || hit.collider.GetComponentInParent<ITargetable>() != null) continue;
                best = hit.distance;
                wall = hit;
            }
            return wall.collider != null;
        }

        private Vector3 ComputePreviewPosition(out bool isMidAir)
        {
            isMidAir = !playerMotor.IsGrounded;
            if (isMidAir)
            {
                return playerMotor.transform.position - Vector3.up * 0.06f;
            }

            float yaw = cameraRig != null ? cameraRig.YawDeg : playerMotor.YawDeg;
            Vector3 forward = Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
            Vector3 probePos = playerMotor.transform.position + forward * GameConfig.GrasshopperPlaceDistance;

            Vector3 rayOrigin = probePos + Vector3.up * 1.4f;
            RaycastHit[] hits = Physics.RaycastAll(rayOrigin, Vector3.down, 4.5f, ~0, QueryTriggerInteraction.Ignore);
            float bestY = playerMotor.transform.position.y;
            float bestDist = float.MaxValue;

            for (int i = 0; i < hits.Length; i++)
            {
                if (hits[i].collider == null) continue;
                if (hits[i].collider.transform.IsChildOf(playerMotor.transform)) continue;
                if (hits[i].distance < bestDist)
                {
                    bestDist = hits[i].distance;
                    bestY = hits[i].point.y;
                }
            }

            return new Vector3(probePos.x, bestY + 0.05f, probePos.z);
        }

        private void ExecuteRelease(bool tap = false)
        {
            Cancel();

            if (trionCore != null && !trionCore.TrySpend(GameConfig.GrasshopperCost))
            {
                if (GameManager.Instance != null)
                {
                    GameManager.Instance.Notify("三離子不足，蚱蜢啟動失敗");
                }
                return;
            }

            Vector3 spawnPos = ComputePreviewPosition(out bool isMidAir);

            if (tap || isMidAir)
            {
                SpawnPadObject(playerMotor.transform.position + Vector3.up * 0.05f, 0.42f, true);
                TriggerBoostLaunch(isMidAir);
            }
            else
            {
                EnforcePadCap();
                SpawnPadObject(spawnPos, GameConfig.GrasshopperPadLifetime, burstOnly: false);
            }
        }

        private void TriggerBoostLaunch(bool isMidAir, Vector3 wallDirection = default)
        {
            float boostSpeed = GameConfig.GrasshopperBoostSpeed;
            if (GameManager.Instance != null && GameManager.Instance.Settings != null)
            {
                boostSpeed = GameManager.Instance.Settings.boostSpeed;
            }

            Vector3 moveDir = playerMotor.MoveInputWorld;
            Vector3 launchDir;
            if (wallDirection != default) launchDir = wallDirection;
            else if (moveDir.sqrMagnitude > 0.04f)
            {
                float upWeight = isMidAir ? 0.46f : 0.68f;
                launchDir = (moveDir.normalized + Vector3.up * upWeight).normalized;
            }
            else
            {
                launchDir = Vector3.up;
            }

            playerMotor.ApplyImpulse(launchDir * boostSpeed);
            Vector3 burstPos = playerMotor.transform.position + Vector3.up * 0.15f;
            BorderCombatVFX.Instance?.SpawnShockwave(burstPos, GameConfig.TacticalCyan, 0.5f, 3.2f, 0.32f);
            BorderCombatVFX.Instance?.SpawnSparkBurst(burstPos, true, 14, 6.5f);
            BorderAudioSystem.Instance?.PlayLaunch();
            if (cameraRig != null)
            {
                cameraRig.AddShake(0.22f);
            }
        }

        private GameObject SpawnPadObject(Vector3 pos, float lifetime, bool burstOnly)
        {
            var go = new GameObject(burstOnly ? "GrasshopperAirBurst" : "GrasshopperPad");
            go.transform.position = pos;
            MeshFilter mf = go.AddComponent<MeshFilter>();
            mf.sharedMesh = _hexMesh;
            MeshRenderer mr = go.AddComponent<MeshRenderer>();
            mr.sharedMaterial = _padMaterial;
            AttachHexRim(go, padRadius + 0.04f, 0.06f);

            _pads.Add(new ActivePad
            {
                Root = go,
                Position = pos,
                RemainingLife = lifetime,
                ArmDelay = 0.08f,
                BurstOnly = burstOnly,
                Consumed = false
            });
            return go;
        }

        private void EnforcePadCap()
        {
            int persistentCount = ActivePadCount;
            if (persistentCount < maxActivePads) return;

            for (int i = 0; i < _pads.Count; i++)
            {
                if (!_pads[i].BurstOnly && !_pads[i].Consumed)
                {
                    if (_pads[i].Root != null) Destroy(_pads[i].Root);
                    _pads.RemoveAt(i);
                    break;
                }
            }
        }

        private void UpdateActivePads(float dt)
        {
            Vector3 playerPos = playerMotor.transform.position;

            for (int i = _pads.Count - 1; i >= 0; i--)
            {
                ActivePad pad = _pads[i];
                pad.RemainingLife -= dt;
                pad.ArmDelay = Mathf.Max(0f, pad.ArmDelay - dt);

                if (pad.Root != null)
                {
                    pad.Root.transform.Rotate(0f, (pad.BurstOnly ? 180f : 32f) * dt, 0f, Space.Self);
                    if (pad.BurstOnly)
                    {
                        float expand = 1f + (1f - Mathf.Clamp01(pad.RemainingLife / 0.42f)) * 0.65f;
                        pad.Root.transform.localScale = new Vector3(expand, 0.7f, expand);
                    }
                    else
                    {
                        float bob = Mathf.Sin(Time.time * 5f + i) * 0.03f;
                        pad.Root.transform.position = pad.Position + Vector3.up * bob;
                    }
                }

                if (!pad.BurstOnly && !pad.Consumed && pad.ArmDelay <= 0f)
                {
                    Vector2 horizDelta = new Vector2(playerPos.x - pad.Position.x, playerPos.z - pad.Position.z);
                    float vertDelta = Mathf.Abs(playerPos.y - pad.Position.y);
                    if (horizDelta.magnitude <= padTriggerRadius && vertDelta <= padTriggerVerticalTolerance)
                    {
                        pad.Consumed = true;
                        pad.BurstOnly = true;
                        pad.RemainingLife = 0.25f;
                        TriggerBoostLaunch(isMidAir: false);
                        continue;
                    }
                }

                if (pad.RemainingLife <= 0f)
                {
                    if (pad.Root != null) Destroy(pad.Root);
                    _pads.RemoveAt(i);
                }
            }
        }

        public void Cancel()
        {
            if (_chargeOrb != null) _chargeOrb.SetActive(false);
            IsCharging = false;
            if (_previewPad != null)
            {
                _previewPad.SetActive(false);
            }
        }

        public void ClearAllPads()
        {
            Cancel();
            for (int i = _pads.Count - 1; i >= 0; i--)
            {
                if (_pads[i].Root != null) Destroy(_pads[i].Root);
            }
            _pads.Clear();
        }

        private static Mesh BuildHexagonPrismMesh(float radius, float height)
        {
            Mesh mesh = new Mesh { name = "GrasshopperHexMesh" };
            int sides = 6;
            float halfH = height * 0.5f;

            // Top center (0), top ring (1..6), bottom center (7), bottom ring (8..13)
            Vector3[] verts = new Vector3[14];
            verts[0] = new Vector3(0f, halfH, 0f);
            verts[7] = new Vector3(0f, -halfH, 0f);

            for (int i = 0; i < sides; i++)
            {
                float angle = i * Mathf.PI / 3f;
                float x = Mathf.Cos(angle) * radius;
                float z = Mathf.Sin(angle) * radius;
                verts[1 + i] = new Vector3(x, halfH, z);
                verts[8 + i] = new Vector3(x, -halfH, z);
            }

            List<int> tris = new List<int>(sides * 12);
            for (int i = 0; i < sides; i++)
            {
                int next = (i + 1) % sides;
                // Top cap
                tris.Add(0);
                tris.Add(1 + next);
                tris.Add(1 + i);

                // Bottom cap
                tris.Add(7);
                tris.Add(8 + i);
                tris.Add(8 + next);

                // Side quad
                int t0 = 1 + i;
                int t1 = 1 + next;
                int b0 = 8 + i;
                int b1 = 8 + next;
                tris.Add(t0);
                tris.Add(t1);
                tris.Add(b1);
                tris.Add(t0);
                tris.Add(b1);
                tris.Add(b0);
            }

            mesh.vertices = verts;
            mesh.triangles = tris.ToArray();
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
        }
    }
}
