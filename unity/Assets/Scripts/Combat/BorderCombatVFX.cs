using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    /// <summary>
    /// Full World Trigger combat visual effects manager reproducing src/battle-visuals.js & src/grasshopper-visuals.js:
    /// - Held glowing Kogetsu / Scorpion Trion energy blade in the player's right hand (3P bone-attached & 1P viewmodel)
    ///   with dynamic tip TrailRenderer and Heavy-Charge energy aura
    /// - Rising cyan Trion leak sparks on wounded BattleBody limbs
    /// - Towering 28m cyan Bailout emergency teleport pillar beam
    /// - Pooled expanding Trion shockwave rings, blast spheres & directional spark bursts
    /// </summary>
    public class BorderCombatVFX : MonoBehaviour
    {
        public static BorderCombatVFX Instance { get; private set; }

        [SerializeField] private Shader holoShader;

        private sealed class ActiveRingFx
        {
            public GameObject Root;
            public Material Mat;
            public float Elapsed;
            public float Duration;
            public float StartScale;
            public float EndScale;
        }

        private sealed class ActiveSpark
        {
            public GameObject Go;
            public Vector3 Velocity;
            public float Elapsed;
            public float Duration;
        }

        private readonly List<ActiveRingFx> _rings = new List<ActiveRingFx>();
        private readonly List<ActiveSpark> _sparks = new List<ActiveSpark>();

        // Held Kogetsu / Scorpion blade
        private GameObject _sheath;
        private GameObject _bladeRoot;
        private GameObject _bladeCoreObj;
        private GameObject _bladeEdgeObj;
        private GameObject _bladeHaloObj;
        private GameObject _chargeAuraObj;
        private TrailRenderer _bladeTrail;
        private Transform _rightHandBone;

        // Bailout pillar beam
        private GameObject _bailoutBeam;
        private float _bailoutBeamTimer;

        // Shared materials
        private Material _hiltMat;
        private Material _bladeCyanMat;
        private Material _bladeWhiteMat;
        private Material _bladeHoloMat;
        private Material _sparkCyanMat;
        private Material _sparkAmberMat;
        private Material _sparkWhiteMat;

        private float _woundSparkTimer;

        public Shader HoloShader => holoShader != null ? holoShader : Shader.Find("BORDER/TrionHolo");

        public void SetHoloShader(Shader s)
        {
            holoShader = s;
        }

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(this);
                return;
            }
            Instance = this;
            BuildMaterials();
            BuildHeldBlade();
            BuildBailoutBeam();
        }

        private void OnDestroy()
        {
            if (Instance == this) Instance = null;
            if (_sheath != null) Destroy(_sheath);
            if (_bladeRoot != null) Destroy(_bladeRoot);
            if (_bailoutBeam != null) Destroy(_bailoutBeam);
            for (int i = 0; i < _rings.Count; i++)
            {
                if (_rings[i].Root != null) Destroy(_rings[i].Root);
                if (_rings[i].Mat != null) Destroy(_rings[i].Mat);
            }
            for (int i = 0; i < _sparks.Count; i++)
            {
                if (_sparks[i].Go != null) Destroy(_sparks[i].Go);
            }
            _rings.Clear();
            _sparks.Clear();
            if (_hiltMat != null) Destroy(_hiltMat);
            if (_bladeCyanMat != null) Destroy(_bladeCyanMat);
            if (_bladeWhiteMat != null) Destroy(_bladeWhiteMat);
            if (_bladeHoloMat != null) Destroy(_bladeHoloMat);
            if (_sparkCyanMat != null) Destroy(_sparkCyanMat);
            if (_sparkAmberMat != null) Destroy(_sparkAmberMat);
            if (_sparkWhiteMat != null) Destroy(_sparkWhiteMat);
        }

        private void BuildMaterials()
        {
            Color cyan = new Color(0.05f, 0.88f, 0.96f, 1f);
            Color amber = new Color(1.0f, 0.68f, 0.24f, 1f);
            Color whiteHot = new Color(0.84f, 0.99f, 1.0f, 1f);

            _hiltMat = GameManager.CreateTrionMaterial(new Color(0.14f, 0.20f, 0.27f, 1f), Color.black, false);
            _bladeCyanMat = GameManager.CreateTrionMaterial(cyan, cyan * 3.0f, false);
            _bladeWhiteMat = GameManager.CreateTrionMaterial(whiteHot, whiteHot * 4.2f, false);
            _sparkCyanMat = GameManager.CreateTrionMaterial(cyan, cyan * 3.4f, false);
            _sparkAmberMat = GameManager.CreateTrionMaterial(amber, amber * 3.4f, false);
            _sparkWhiteMat = GameManager.CreateTrionMaterial(whiteHot, whiteHot * 3.8f, false);

            _bladeHoloMat = CreateHoloMaterial(cyan, 0.42f, 2.2f);
        }

        public Material CreateHoloMaterial(Color color, float opacity = 0.55f, float glowBoost = 1.6f)
        {
            Shader s = HoloShader;
            if (s != null)
            {
                var mat = new Material(s);
                mat.SetColor("_BaseColor", color);
                mat.SetFloat("_Opacity", opacity);
                mat.SetFloat("_FresnelPower", 2.2f);
                mat.SetFloat("_FresnelIntensity", 1.85f);
                mat.SetFloat("_ScanlineDensity", 26f);
                mat.SetFloat("_ScanlineStrength", 0.22f);
                mat.SetFloat("_ScanlineSpeed", 2.2f);
                mat.SetFloat("_PulseSpeed", 3.0f);
                mat.SetFloat("_PulseAmount", 0.14f);
                mat.SetFloat("_GlowBoost", glowBoost);
                return mat;
            }
            return GameManager.CreateTrionMaterial(new Color(color.r, color.g, color.b, opacity), color * glowBoost, true);
        }

        private void BuildHeldBlade()
        {
            _sheath = new GameObject("Kogetsu Scabbard");
            DontDestroyOnLoad(_sheath);
            MakePart("Black lacquer", _sheath.transform, Vector3.back * 0.55f, new Vector3(0.053f, 0.078f, 1.12f), _hiltMat);
            MakePart("Mouth", _sheath.transform, Vector3.zero, new Vector3(0.066f, 0.095f, 0.055f), _sparkAmberMat);
            MakePart("Tip", _sheath.transform, Vector3.back * 1.1f, new Vector3(0.058f, 0.084f, 0.038f), _sparkAmberMat);
            _sheath.SetActive(false);
            _bladeRoot = new GameObject("HeldTrionBlade");
            DontDestroyOnLoad(_bladeRoot);

            // Sleek anime Kogetsu katana proportions (hilt, tsuba guard, sharp cyan/white Trion blade + subtle aura)
            MakePart("Hilt", _bladeRoot.transform, new Vector3(0f, 0.01f, 0f), new Vector3(0.028f, 0.24f, 0.034f), _hiltMat);
            MakePart("Guard", _bladeRoot.transform, new Vector3(0f, 0.14f, 0f), new Vector3(0.092f, 0.020f, 0.064f), _bladeCyanMat);
            // Main glowing cyan blade body (1.12m sleek katana blade)
            _bladeEdgeObj = MakePart("BladeCyan", _bladeRoot.transform, new Vector3(0f, 0.71f, 0f), new Vector3(0.016f, 1.12f, 0.042f), _bladeCyanMat);
            // White-hot inner cutting edge
            _bladeCoreObj = MakePart("BladeCore", _bladeRoot.transform, new Vector3(0f, 0.71f, 0.006f), new Vector3(0.008f, 1.10f, 0.040f), _bladeWhiteMat);
            // Subtle translucent holographic aura sheath
            _bladeHaloObj = MakePart("BladeHolo", _bladeRoot.transform, new Vector3(0f, 0.71f, 0f), new Vector3(0.036f, 1.16f, 0.066f), _bladeHoloMat);

            // Heavy-charge energy aura sphere at blade base
            _chargeAuraObj = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            _chargeAuraObj.name = "HeavyChargeAura";
            _chargeAuraObj.transform.SetParent(_bladeRoot.transform, false);
            _chargeAuraObj.transform.localPosition = new Vector3(0f, 0.55f, 0f);
            _chargeAuraObj.transform.localScale = Vector3.one * 0.45f;
            Destroy(_chargeAuraObj.GetComponent<Collider>());
            _chargeAuraObj.GetComponent<MeshRenderer>().sharedMaterial = _bladeHoloMat;
            _chargeAuraObj.SetActive(false);

            // Blade tip TrailRenderer (produces crisp anime energy ribbon during slashes!)
            var tipGo = new GameObject("BladeTipTrail");
            tipGo.transform.SetParent(_bladeRoot.transform, false);
            tipGo.transform.localPosition = new Vector3(0f, 1.32f, 0f);
            _bladeTrail = tipGo.AddComponent<TrailRenderer>();
            _bladeTrail.generateLightingData = true;
            _bladeTrail.time = 0.24f;
            _bladeTrail.minVertexDistance = 0.04f;
            _bladeTrail.startWidth = 0.48f;
            _bladeTrail.endWidth = 0.02f;
            _bladeTrail.sharedMaterial = _bladeCyanMat;
            _bladeTrail.emitting = false;

            _bladeRoot.SetActive(false);
        }

        private void BuildBailoutBeam()
        {
            _bailoutBeam = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            _bailoutBeam.name = "TrionBailoutPillar";
            DontDestroyOnLoad(_bailoutBeam);
            Destroy(_bailoutBeam.GetComponent<Collider>());
            _bailoutBeam.GetComponent<MeshRenderer>().sharedMaterial = _bladeHoloMat;
            _bailoutBeam.SetActive(false);
        }

        private static GameObject MakePart(string name, Transform parent, Vector3 localPos, Vector3 localScale, Material mat)
        {
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = localScale;
            Destroy(go.GetComponent<Collider>());
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
            return go;
        }

        private void LateUpdate()
        {
            float dt = Time.deltaTime;
            UpdateHeldBlade();
            UpdateWoundLeaks(dt);
            UpdateBailoutBeam(dt);
            UpdateRings(dt);
            UpdateSparks(dt);
        }

        private void UpdateHeldBlade()
        {
            if (_bladeRoot == null) return;
            GameManager gm = GameManager.Instance;
            if (gm == null || !gm.IsGameplayActive || gm.PlayerMotor == null || gm.TriggerArmory == null)
            {
                _bladeRoot.SetActive(false);
                _sheath.SetActive(false);
                return;
            }

            bool hasBlade = gm.TriggerArmory.HasActive(TriggerType.Blade);
            if (!hasBlade || gm.PlayerMotor.IsSeated)
            {
                _bladeRoot.SetActive(false);
                _sheath.SetActive(false);
                return;
            }

            _bladeRoot.SetActive(true);

            // Slightly sleeker blade profile when Blade is on Sub side (Scorpion feel) vs Main side (Kogetsu feel)
            bool subSideBlade = gm.TriggerArmory.GetUsableTrigger(TriggerSide.Sub) == TriggerType.Blade
                             && gm.TriggerArmory.GetUsableTrigger(TriggerSide.Main) != TriggerType.Blade;
            if (_bladeEdgeObj != null)
            {
                _bladeEdgeObj.transform.localScale = subSideBlade
                    ? new Vector3(0.013f, 0.98f, 0.034f)
                    : new Vector3(0.016f, 1.12f, 0.042f);
            }

            bool thirdPerson = gm.CameraRig == null || gm.CameraRig.ThirdPerson;
            _sheath.SetActive(thirdPerson);
            if (thirdPerson)
            {
                Quaternion waist = Quaternion.Euler(0f, gm.PlayerMotor.YawDeg, 0f);
                _sheath.transform.SetPositionAndRotation(gm.PlayerMotor.transform.position + waist * new Vector3(-0.28f, 0.96f, 0.16f),
                    waist * Quaternion.Euler(-24f, 10f, 0f));
                if (_rightHandBone == null && gm.PlayerMotor.VisualRoot != null)
                {
                    _rightHandBone = FindChildRecursive(gm.PlayerMotor.VisualRoot, "J_Bip_R_Hand");
                }

                if (_rightHandBone != null)
                {
                    _bladeRoot.transform.position = _rightHandBone.position;
                    _bladeRoot.transform.rotation = _rightHandBone.rotation * Quaternion.Euler(-82f, 12f, 8f);
                }
                else
                {
                    Quaternion yawRot = Quaternion.Euler(0f, gm.PlayerMotor.YawDeg, 0f);
                    _bladeRoot.transform.position = gm.PlayerMotor.transform.position + Vector3.up * 1.05f + yawRot * new Vector3(0.38f, 0f, 0.28f);
                    _bladeRoot.transform.rotation = yawRot * Quaternion.Euler(52f, 0f, -15f);
                }
            }
            else if (gm.CameraRig != null && gm.CameraRig.MainCamera != null)
            {
                Transform camT = gm.CameraRig.MainCamera.transform;
                float swingOffset = (gm.MeleeCombat != null && gm.MeleeCombat.IsAttacking) ? Mathf.Sin(Time.time * 32f) * 0.25f : 0f;
                _bladeRoot.transform.position = camT.position + camT.right * (0.42f - swingOffset) - camT.up * 0.28f + camT.forward * 0.55f;
                _bladeRoot.transform.rotation = camT.rotation * Quaternion.Euler(28f - swingOffset * 90f, -22f, 18f);
            }

            bool attacking = gm.MeleeCombat != null && gm.MeleeCombat.IsAttacking;
            bool charging = gm.MeleeCombat != null && gm.MeleeCombat.IsChargingHeavy;
            if (_bladeTrail != null)
            {
                _bladeTrail.emitting = attacking || charging;
            }

            if (_chargeAuraObj != null)
            {
                _chargeAuraObj.SetActive(charging);
                if (charging)
                {
                    float p = gm.MeleeCombat.HeavyChargeProgress;
                    float s = 0.28f + p * 0.58f + Mathf.Sin(Time.time * 24f) * 0.06f;
                    _chargeAuraObj.transform.localScale = Vector3.one * s;
                }
            }
        }

        private void UpdateWoundLeaks(float dt)
        {
            GameManager gm = GameManager.Instance;
            if (gm == null || !gm.IsGameplayActive || gm.BattleBody == null || gm.PlayerMotor == null) return;

            _woundSparkTimer -= dt;
            if (_woundSparkTimer > 0f) return;
            _woundSparkTimer = 0.09f;

            Vector3 pPos = gm.PlayerMotor.transform.position;
            Quaternion yawRot = Quaternion.Euler(0f, gm.PlayerMotor.YawDeg, 0f);

            foreach (BodyPartId part in Enum.GetValues(typeof(BodyPartId)))
            {
                float ratio = gm.BattleBody.GetPartRatio(part);
                if (ratio >= 0.99f) continue;

                Vector3 localOff = part switch
                {
                    BodyPartId.Head => new Vector3(0f, 1.56f, 0f),
                    BodyPartId.Core => new Vector3(0f, 1.12f, 0f),
                    BodyPartId.LeftArm => new Vector3(-0.34f, 1.15f, 0f),
                    BodyPartId.RightArm => new Vector3(0.34f, 1.15f, 0f),
                    BodyPartId.LeftLeg => new Vector3(-0.16f, 0.55f, 0f),
                    _ => new Vector3(0.16f, 0.55f, 0f),
                };

                int count = ratio <= 0.01f ? 3 : 1;
                Vector3 origin = pPos + yawRot * localOff;
                for (int i = 0; i < count; i++)
                {
                    SpawnSingleSpark(origin + UnityEngine.Random.insideUnitSphere * 0.08f,
                        new Vector3(UnityEngine.Random.Range(-0.5f, 0.5f), UnityEngine.Random.Range(0.9f, 2.2f), UnityEngine.Random.Range(-0.5f, 0.5f)),
                        0.055f, 0.42f, _sparkCyanMat);
                }
            }
        }

        public void TriggerBailoutBeam(Vector3 worldPos)
        {
            if (_bailoutBeam == null) return;
            _bailoutBeam.transform.position = worldPos + Vector3.up * 14f;
            _bailoutBeam.transform.localScale = new Vector3(2.2f, 14f, 2.2f);
            _bailoutBeam.SetActive(true);
            _bailoutBeamTimer = 0.85f;
            SpawnShockwave(worldPos + Vector3.up * 0.4f, GameConfig.TacticalCyan, 0.4f, 5.5f, 0.55f);
            SpawnSparkBurst(worldPos + Vector3.up * 1.0f, true, 16, 6.5f);
            BorderAudioSystem.Instance?.PlayBailout();
        }

        private void UpdateBailoutBeam(float dt)
        {
            if (_bailoutBeamTimer <= 0f || _bailoutBeam == null) return;
            _bailoutBeamTimer -= dt;
            if (_bailoutBeamTimer <= 0f)
            {
                _bailoutBeam.SetActive(false);
                return;
            }
            float t = _bailoutBeamTimer / 0.85f;
            float w = 0.12f + t * 2.1f;
            _bailoutBeam.transform.localScale = new Vector3(w, 14f, w);
        }

        public void SpawnShockwave(Vector3 position, Color color, float startScale, float endScale, float duration)
        {
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            go.name = "TrionShockwave";
            go.transform.position = position;
            go.transform.localScale = Vector3.one * startScale;
            Destroy(go.GetComponent<Collider>());

            Material mat = CreateHoloMaterial(color, 0.58f, 2.2f);
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;

            _rings.Add(new ActiveRingFx
            {
                Root = go,
                Mat = mat,
                Elapsed = 0f,
                Duration = Mathf.Max(0.08f, duration),
                StartScale = startScale,
                EndScale = endScale
            });

            if (_rings.Count > 36)
            {
                var old = _rings[0];
                if (old.Root != null) Destroy(old.Root);
                if (old.Mat != null) Destroy(old.Mat);
                _rings.RemoveAt(0);
            }
        }

        public void SpawnSparkBurst(Vector3 position, bool cyan, int count = 10, float speed = 5.5f)
        {
            Material mat = cyan ? _sparkCyanMat : _sparkAmberMat;
            for (int i = 0; i < count; i++)
            {
                Vector3 dir = UnityEngine.Random.onUnitSphere;
                dir.y = Mathf.Abs(dir.y) * 0.75f + 0.25f;
                SpawnSingleSpark(position, dir * UnityEngine.Random.Range(speed * 0.55f, speed * 1.25f),
                    UnityEngine.Random.Range(0.055f, 0.11f), UnityEngine.Random.Range(0.24f, 0.48f),
                    (i % 4 == 0) ? _sparkWhiteMat : mat);
            }
        }

        private void SpawnSingleSpark(Vector3 pos, Vector3 vel, float scale, float duration, Material mat)
        {
            if (_sparks.Count > 120)
            {
                if (_sparks[0].Go != null) Destroy(_sparks[0].Go);
                _sparks.RemoveAt(0);
            }
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = "TrionSpark";
            go.transform.position = pos;
            go.transform.localScale = Vector3.one * scale;
            go.transform.rotation = UnityEngine.Random.rotation;
            Destroy(go.GetComponent<Collider>());
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
            _sparks.Add(new ActiveSpark { Go = go, Velocity = vel, Elapsed = 0f, Duration = duration });
        }

        private void UpdateRings(float dt)
        {
            for (int i = _rings.Count - 1; i >= 0; i--)
            {
                ActiveRingFx fx = _rings[i];
                fx.Elapsed += dt;
                if (fx.Elapsed >= fx.Duration || fx.Root == null)
                {
                    if (fx.Root != null) Destroy(fx.Root);
                    if (fx.Mat != null) Destroy(fx.Mat);
                    _rings.RemoveAt(i);
                    continue;
                }
                float t = fx.Elapsed / fx.Duration;
                float eased = 1f - (1f - t) * (1f - t);
                fx.Root.transform.localScale = Vector3.one * Mathf.Lerp(fx.StartScale, fx.EndScale, eased);
                if (fx.Mat != null && fx.Mat.HasProperty("_Opacity"))
                {
                    fx.Mat.SetFloat("_Opacity", Mathf.Lerp(0.62f, 0f, t));
                }
            }
        }

        private void UpdateSparks(float dt)
        {
            for (int i = _sparks.Count - 1; i >= 0; i--)
            {
                ActiveSpark sp = _sparks[i];
                sp.Elapsed += dt;
                if (sp.Elapsed >= sp.Duration || sp.Go == null)
                {
                    if (sp.Go != null) Destroy(sp.Go);
                    _sparks.RemoveAt(i);
                    continue;
                }
                sp.Velocity *= (1f - Mathf.Clamp01(dt * 3.5f));
                sp.Go.transform.position += sp.Velocity * dt;
                float shrink = 1f - (sp.Elapsed / sp.Duration);
                sp.Go.transform.localScale *= Mathf.Clamp(shrink, 0.88f, 1f);
            }
        }

        private static Transform FindChildRecursive(Transform root, string targetName)
        {
            if (root == null) return null;
            if (string.Equals(root.name, targetName, StringComparison.OrdinalIgnoreCase)) return root;
            for (int i = 0; i < root.childCount; i++)
            {
                Transform found = FindChildRecursive(root.GetChild(i), targetName);
                if (found != null) return found;
            }
            return null;
        }
    }
}
