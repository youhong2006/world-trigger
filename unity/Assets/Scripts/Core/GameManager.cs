using System;
using UnityEngine;
using UnityEngine.Rendering;

namespace BorderFieldSystem
{
    [DefaultExecutionOrder(-100)]
    public class GameManager : MonoBehaviour
    {
        private const string SettingsPrefsKey = "border_user_settings_v1";

        public static GameManager Instance { get; private set; }

        [Header("Lifecycle")]
        [SerializeField] private bool dontDestroyOnLoad = false;

        [Header("System References (Auto-Discovered if Null)")]
        [SerializeField] private BorderPlayerMotor playerMotor;
        [SerializeField] private BorderCameraRig cameraRig;
        [SerializeField] private TrionCore trionCore;
        [SerializeField] private BattleBody battleBody;
        [SerializeField] private TriggerArmory triggerArmory;
        [SerializeField] private ShootingSystem shootingSystem;
        [SerializeField] private MeleeCombat meleeCombat;
        [SerializeField] private GrasshopperTrigger grasshopperTrigger;
        [SerializeField] private BattleSessionManager battleSessionManager;

        [Header("Environment Lighting")]
        [SerializeField] private Light sunLight;

        private GameMode _modeBeforePause = GameMode.Exploring;
        private bool _listenersBound;

        public BorderPlayerMotor PlayerMotor => playerMotor;
        public BorderCameraRig CameraRig => cameraRig;
        public TrionCore TrionCore => trionCore;
        public BattleBody BattleBody => battleBody;
        public TriggerArmory TriggerArmory => triggerArmory;
        public ShootingSystem ShootingSystem => shootingSystem;
        public MeleeCombat MeleeCombat => meleeCombat;
        public GrasshopperTrigger GrasshopperTrigger => grasshopperTrigger;
        public BattleSessionManager BattleSessionManager => battleSessionManager;

        public HQManifestRoot Manifest { get; private set; }
        public UserSettingsData Settings { get; private set; }

        public GameMode Mode { get; private set; } = GameMode.Overview;
        public bool IsDay { get; private set; } = true;
        public int CurrentDestinationIndex { get; private set; } = 0;
        public string ActiveFloorId { get; private set; } = string.Empty;
        public bool IsInHQ { get; private set; } = false;
        public bool IsPaused { get; private set; } = false;
        public Vector3 SafeSpawnPoint { get; set; } = GameConfig.CityGroundReturn;
        public float SafeSpawnYaw { get; set; } = 180f;

        public bool IsGameplayActive =>
            !IsPaused &&
            (Mode == GameMode.Exploring ||
             Mode == GameMode.Battle ||
             Mode == GameMode.RangeChallenge ||
             Mode == GameMode.HQInterior);

        public event Action<string> OnToast;
        public event Action<GameMode> OnModeChanged;
        public event Action<bool> OnDayChanged;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }

            Instance = this;
            if (dontDestroyOnLoad)
            {
                DontDestroyOnLoad(gameObject);
            }

            Manifest = HQManifestRoot.Load();
            LoadSettings();
            DiscoverReferences();

            if (Manifest != null)
            {
                SafeSpawnPoint = Manifest.cityGroundReturn.ToVector3();
            }
        }

        private void Start()
        {
            DiscoverReferences();
            BindCombatListeners();
            gameObject.AddComponent<CoverField>();
            ApplySettings();
            ApplyDayNightLighting(IsDay);

            if (Mode == GameMode.Overview)
            {
                SetCursorLocked(false);
                if (Manifest != null && Manifest.destinations != null && Manifest.destinations.Count > 0)
                {
                    int defaultIdx = Manifest.destinations.Count > 1 ? 1 : 0;
                    SelectDestination(defaultIdx);
                }
                else if (cameraRig != null)
                {
                    cameraRig.SetOverviewTarget(new Vector3(-110f, 165f, 340f), new Vector3(0f, 60f, 160f));
                }
            }
        }

        private void OnDestroy()
        {
            UnbindCombatListeners();
            if (Instance == this)
            {
                if (_hitStopUntil > 0f && !IsPaused) Time.timeScale = 1f;
                Instance = null;
            }
        }

        public void DiscoverReferences()
        {
            if (playerMotor == null) playerMotor = FindFirstObjectByType<BorderPlayerMotor>();
            if (cameraRig == null) cameraRig = FindFirstObjectByType<BorderCameraRig>();
            if (trionCore == null) trionCore = FindFirstObjectByType<TrionCore>();
            if (battleBody == null) battleBody = FindFirstObjectByType<BattleBody>();
            if (triggerArmory == null) triggerArmory = FindFirstObjectByType<TriggerArmory>();
            if (shootingSystem == null) shootingSystem = FindFirstObjectByType<ShootingSystem>();
            if (meleeCombat == null) meleeCombat = FindFirstObjectByType<MeleeCombat>();
            if (grasshopperTrigger == null) grasshopperTrigger = FindFirstObjectByType<GrasshopperTrigger>();
            if (battleSessionManager == null) battleSessionManager = FindFirstObjectByType<BattleSessionManager>();

            if (BorderAudioSystem.Instance == null && FindFirstObjectByType<BorderAudioSystem>() == null)
            {
                gameObject.AddComponent<BorderAudioSystem>();
            }
            if (BorderCombatVFX.Instance == null && FindFirstObjectByType<BorderCombatVFX>() == null)
            {
                gameObject.AddComponent<BorderCombatVFX>();
            }

            if (sunLight == null)
            {
                Light[] lights = FindObjectsByType<Light>(FindObjectsSortMode.None);
                for (int i = 0; i < lights.Length; i++)
                {
                    if (lights[i] != null && lights[i].type == LightType.Directional)
                    {
                        sunLight = lights[i];
                        break;
                    }
                }
            }
        }

        private void BindCombatListeners()
        {
            if (_listenersBound) return;
            _listenersBound = true;

            if (battleBody != null)
            {
                battleBody.OnCriticalBailout += HandleCriticalBailout;
            }

            if (trionCore != null)
            {
                trionCore.OnExhausted += HandleTrionExhausted;
            }
        }

        private void UnbindCombatListeners()
        {
            if (!_listenersBound) return;
            _listenersBound = false;

            if (battleBody != null)
            {
                battleBody.OnCriticalBailout -= HandleCriticalBailout;
            }

            if (trionCore != null)
            {
                trionCore.OnExhausted -= HandleTrionExhausted;
            }
        }

        private void HandleCriticalBailout(BodyPartId part)
        {
            if (playerMotor != null)
            {
                BorderCombatVFX.Instance?.TriggerBailoutBeam(playerMotor.transform.position);
            }
            Notify($"警告：{GameConfig.BodyPartDisplayName(part)}損毀 — 觸發緊急脫離 (Bail Out)");
            if (Mode != GameMode.Battle && Mode != GameMode.RangeChallenge)
            {
                RespawnPlayer();
            }
        }

        private void HandleTrionExhausted()
        {
            if (playerMotor != null)
            {
                BorderCombatVFX.Instance?.TriggerBailoutBeam(playerMotor.transform.position);
            }
            Notify("三離子耗盡 — 緊急脫離啟動");
            if (Mode != GameMode.Battle && Mode != GameMode.RangeChallenge)
            {
                RespawnPlayer();
            }
        }

        public void Notify(string message)
        {
            if (string.IsNullOrEmpty(message)) return;
            OnToast?.Invoke(message);
        }

        private float _hitStopUntil;

        public void BeginHitStop()
        {
            if (!IsGameplayActive) return;
            _hitStopUntil = Time.unscaledTime + 0.04f;
            Time.timeScale = 0f;
        }

        private void Update()
        {
            if (_hitStopUntil <= 0f || Time.unscaledTime < _hitStopUntil) return;
            _hitStopUntil = 0f;
            if (!IsPaused) Time.timeScale = 1f;
        }

        public void SetMode(GameMode newMode)
        {
            if (Mode == newMode) return;

            if (newMode != GameMode.Paused)
            {
                _modeBeforePause = newMode;
                IsPaused = false;
                Time.timeScale = 1f;
            }

            Mode = newMode;

            bool shouldLock = Mode == GameMode.Exploring ||
                              Mode == GameMode.Battle ||
                              Mode == GameMode.RangeChallenge ||
                              Mode == GameMode.HQInterior;
            SetCursorLocked(shouldLock);

            OnModeChanged?.Invoke(Mode);
        }

        public void SetPaused(bool paused)
        {
            if (IsPaused == paused) return;

            IsPaused = paused;
            Time.timeScale = paused ? 0f : 1f;

            if (paused)
            {
                if (Mode != GameMode.Paused)
                {
                    _modeBeforePause = Mode;
                }
                Mode = GameMode.Paused;
                SetCursorLocked(false);
            }
            else
            {
                Mode = _modeBeforePause == GameMode.Paused ? GameMode.Exploring : _modeBeforePause;
                SetCursorLocked(Mode != GameMode.Overview);
            }

            OnModeChanged?.Invoke(Mode);
        }

        public void SetCursorLocked(bool locked)
        {
            Cursor.lockState = locked ? CursorLockMode.Locked : CursorLockMode.None;
            Cursor.visible = !locked;
        }

        public void SelectDestination(int index)
        {
            if (Manifest == null || Manifest.destinations == null || Manifest.destinations.Count == 0)
            {
                CurrentDestinationIndex = 0;
                return;
            }

            int count = Manifest.destinations.Count;
            int wrapped = ((index % count) + count) % count;
            CurrentDestinationIndex = wrapped;

            CityDestinationData dest = Manifest.destinations[wrapped];
            if (dest != null)
            {
                DiscoverReferences();
                if (cameraRig != null)
                {
                    Vector3 previewPos = dest.previewPosition.ToVector3();
                    Vector3 previewLook = dest.previewLook.ToVector3();
                    if (previewPos.sqrMagnitude < 0.01f && previewLook.sqrMagnitude < 0.01f)
                    {
                        Vector3 sp = dest.spawn.ToVector3();
                        previewPos = sp + new Vector3(-28f, 24f, 32f);
                        previewLook = sp + Vector3.up * 2f;
                    }
                    cameraRig.SetOverviewTarget(previewPos, previewLook);
                }

                if (!string.IsNullOrEmpty(dest.name))
                {
                    Notify($"戰術區域預覽：{dest.name}");
                }
            }
        }

        public void StartFreeExplore(int destinationIndex = -1)
        {
            DiscoverReferences();

            if (battleSessionManager != null && battleSessionManager.IsActive)
            {
                battleSessionManager.AbortSession("切換至自由探索");
            }

            if (destinationIndex >= 0)
            {
                SelectDestination(destinationIndex);
            }

            Vector3 spawnPos = Manifest != null ? Manifest.cityGroundReturn.ToVector3() : GameConfig.CityGroundReturn;
            float spawnYaw = 0f;
            string destName = "三門市";

            if (Manifest != null && Manifest.destinations != null && Manifest.destinations.Count > 0)
            {
                int idx = Mathf.Clamp(CurrentDestinationIndex, 0, Manifest.destinations.Count - 1);
                CityDestinationData dest = Manifest.destinations[idx];
                if (dest != null)
                {
                    spawnPos = dest.spawn.ToVector3();
                    spawnYaw = dest.yawDeg;
                    if (!string.IsNullOrEmpty(dest.name))
                    {
                        destName = dest.name;
                    }
                }
            }

            IsInHQ = false;
            ActiveFloorId = string.Empty;
            SafeSpawnPoint = spawnPos;
            SafeSpawnYaw = spawnYaw;

            ResetCombatSystems();

            if (playerMotor != null)
            {
                playerMotor.Teleport(spawnPos, spawnYaw);
            }

            if (cameraRig != null)
            {
                cameraRig.ResetBehind(spawnYaw, 6f);
            }

            IsPaused = false;
            Time.timeScale = 1f;
            _modeBeforePause = GameMode.Exploring;
            Mode = GameMode.Exploring;
            SetCursorLocked(true);
            OnModeChanged?.Invoke(Mode);

            Notify($"已部署至 {destName}");
        }

        public void ReturnToOverview()
        {
            DiscoverReferences();

            if (battleSessionManager != null && battleSessionManager.IsActive)
            {
                battleSessionManager.AbortSession("返回總覽視角");
            }

            ResetCombatSystems();

            IsInHQ = false;
            ActiveFloorId = string.Empty;
            IsPaused = false;
            Time.timeScale = 1f;
            _modeBeforePause = GameMode.Overview;
            Mode = GameMode.Overview;
            SetCursorLocked(false);

            if (Manifest != null && Manifest.destinations != null && Manifest.destinations.Count > 0)
            {
                SelectDestination(CurrentDestinationIndex);
            }
            else if (cameraRig != null)
            {
                cameraRig.SetOverviewTarget(new Vector3(-110f, 165f, 340f), new Vector3(0f, 60f, 160f));
            }

            OnModeChanged?.Invoke(Mode);
        }

        public void RespawnPlayer()
        {
            DiscoverReferences();

            if (playerMotor != null)
            {
                playerMotor.Teleport(SafeSpawnPoint, SafeSpawnYaw);
            }

            if (cameraRig != null)
            {
                cameraRig.ResetBehind(SafeSpawnYaw, 6f);
            }

            if (trionCore != null && trionCore.IsExhausted)
            {
                trionCore.ResetFull();
            }

            if (battleBody != null && battleBody.IsBailoutTriggered)
            {
                battleBody.ResetBody();
            }

            if (grasshopperTrigger != null)
            {
                grasshopperTrigger.Cancel();
            }

            Notify("已傳送回安全座標");
        }

        public void ToggleDayNight()
        {
            IsDay = !IsDay;
            ApplyDayNightLighting(IsDay);
            OnDayChanged?.Invoke(IsDay);
            Notify(IsDay ? "環境時段切換：日間" : "環境時段切換：夜間警戒");
        }

        public void ApplyDayNightLighting(bool day)
        {
            IsDay = day;
            DiscoverReferences();

            if (sunLight != null)
            {
                if (day)
                {
                    sunLight.transform.rotation = Quaternion.Euler(46f, -34f, 0f);
                    sunLight.color = new Color(1.0f, 0.965f, 0.90f, 1f);
                    sunLight.intensity = 1.20f;
                }
                else
                {
                    sunLight.transform.rotation = Quaternion.Euler(28f, 145f, 0f);
                    sunLight.color = new Color(0.42f, 0.56f, 0.85f, 1f);
                    sunLight.intensity = 0.42f;
                }
            }

            RenderSettings.ambientMode = AmbientMode.Trilight;
            Material sky = RenderSettings.skybox;
            if (day)
            {
                RenderSettings.ambientSkyColor = new Color(0.71f, 0.83f, 0.92f, 1f);
                RenderSettings.ambientEquatorColor = new Color(0.57f, 0.67f, 0.75f, 1f);
                RenderSettings.ambientGroundColor = new Color(0.35f, 0.40f, 0.46f, 1f);
                RenderSettings.fogColor = new Color(0.675f, 0.804f, 0.851f, 1f);
                RenderSettings.fogDensity = 0.00032f;
                if (sky != null && sky.HasProperty("_TopColor"))
                {
                    sky.SetColor("_TopColor", new Color(0.259f, 0.561f, 0.820f, 1f));
                    sky.SetColor("_MidColor", new Color(0.447f, 0.710f, 0.894f, 1f));
                    sky.SetColor("_HorizonColor", new Color(0.675f, 0.804f, 0.851f, 1f));
                    sky.SetColor("_GroundColor", new Color(0.675f, 0.804f, 0.851f, 1f));
                    sky.SetFloat("_SunGlowIntensity", 0.28f);
                }
            }
            else
            {
                RenderSettings.ambientSkyColor = new Color(0.14f, 0.21f, 0.34f, 1f);
                RenderSettings.ambientEquatorColor = new Color(0.09f, 0.14f, 0.22f, 1f);
                RenderSettings.ambientGroundColor = new Color(0.05f, 0.07f, 0.12f, 1f);
                RenderSettings.fogColor = new Color(0.055f, 0.095f, 0.165f, 1f);
                RenderSettings.fogDensity = 0.00065f;
                if (sky != null && sky.HasProperty("_TopColor"))
                {
                    sky.SetColor("_TopColor", new Color(0.027f, 0.078f, 0.149f, 1f));
                    sky.SetColor("_MidColor", new Color(0.078f, 0.153f, 0.243f, 1f));
                    sky.SetColor("_HorizonColor", new Color(0.137f, 0.235f, 0.314f, 1f));
                    sky.SetColor("_GroundColor", new Color(0.137f, 0.235f, 0.314f, 1f));
                    sky.SetFloat("_SunGlowIntensity", 0.04f);
                }
            }
        }

        public void SetHQState(bool inHQ, string floorId)
        {
            IsInHQ = inHQ;
            ActiveFloorId = inHQ ? (floorId ?? "1F") : string.Empty;

            if (inHQ)
            {
                HQFloorMetaData floor = Manifest != null ? Manifest.FindFloor(ActiveFloorId) : null;
                if (floor != null)
                {
                    SafeSpawnPoint = floor.spawn.ToVector3();
                    SafeSpawnYaw = floor.spawnYawDeg;
                }

                if (Mode != GameMode.Paused && Mode != GameMode.Overview)
                {
                    SetMode(GameMode.HQInterior);
                }
            }
            else
            {
                if (Manifest != null)
                {
                    SafeSpawnPoint = Manifest.cityGroundReturn.ToVector3();
                    SafeSpawnYaw = 180f;
                }

                if (Mode == GameMode.HQInterior)
                {
                    SetMode(GameMode.Exploring);
                }
            }
        }

        public void ResetCombatSystems()
        {
            if (trionCore != null) trionCore.ResetFull();
            if (battleBody != null) battleBody.ResetBody();
            if (shootingSystem != null) shootingSystem.ResetAll();
            if (meleeCombat != null) meleeCombat.ResetAll();
            if (grasshopperTrigger != null) grasshopperTrigger.ClearAllPads();
        }

        public void SaveSettings()
        {
            if (Settings == null)
            {
                Settings = new UserSettingsData();
            }

            ApplySettings();

            try
            {
                string json = JsonUtility.ToJson(Settings);
                PlayerPrefs.SetString(SettingsPrefsKey, json);
                PlayerPrefs.Save();
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[BORDER] Failed to save settings: {ex.Message}");
            }
        }

        public void LoadSettings()
        {
            Settings = new UserSettingsData();
            try
            {
                if (PlayerPrefs.HasKey(SettingsPrefsKey))
                {
                    string json = PlayerPrefs.GetString(SettingsPrefsKey, string.Empty);
                    if (!string.IsNullOrEmpty(json))
                    {
                        UserSettingsData parsed = JsonUtility.FromJson<UserSettingsData>(json);
                        if (parsed != null)
                        {
                            Settings = parsed;
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[BORDER] Failed to load settings: {ex.Message}");
                Settings = new UserSettingsData();
            }

            SanitizeSettings();
        }

        public void ApplySettings()
        {
            SanitizeSettings();
            AudioListener.volume = Settings.muted ? 0f : Mathf.Clamp01(Settings.masterVolume);

            if (cameraRig != null)
            {
                cameraRig.SetThirdPerson(Settings.thirdPerson);
                cameraRig.SetDistance(Settings.cameraDistance);
            }
        }

        private void SanitizeSettings()
        {
            if (Settings == null) Settings = new UserSettingsData();
            Settings.walkSpeed = Mathf.Clamp(Settings.walkSpeed, 2f, 12f);
            Settings.sprintSpeed = Mathf.Clamp(Settings.sprintSpeed, 6f, 24f);
            Settings.jumpSpeed = Mathf.Clamp(Settings.jumpSpeed, 4f, 16f);
            Settings.boostSpeed = Mathf.Clamp(Settings.boostSpeed, 18f, 65f);
            Settings.mouseSensitivity = Mathf.Clamp(Settings.mouseSensitivity, 0.1f, 5f);
            Settings.aimSensitivity = Mathf.Clamp(Settings.aimSensitivity, 0.1f, 3f);
            Settings.cameraDistance = Mathf.Clamp(Settings.cameraDistance, 2.2f, 9f);
            Settings.cameraFov = Mathf.Clamp(Settings.cameraFov, 45f, 95f);
            Settings.masterVolume = Mathf.Clamp01(Settings.masterVolume);
        }

        public static Material CreateTrionMaterial(Color baseColor, Color emissionColor, bool transparent = false)
        {
            Shader shader = Shader.Find("Universal Render Pipeline/Lit");
            if (shader == null) shader = Shader.Find("Universal Render Pipeline/Unlit");
            if (shader == null) shader = Shader.Find("Standard");
            if (shader == null) shader = Shader.Find("Sprites/Default");

            Material mat = new Material(shader);
            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", baseColor);
            if (mat.HasProperty("_Color")) mat.SetColor("_Color", baseColor);

            if (mat.HasProperty("_EmissionColor"))
            {
                mat.EnableKeyword("_EMISSION");
                mat.SetColor("_EmissionColor", emissionColor);
            }

            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", 0.72f);
            if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", 0.15f);

            if (transparent)
            {
                if (mat.HasProperty("_Surface")) mat.SetFloat("_Surface", 1f);
                if (mat.HasProperty("_Blend")) mat.SetFloat("_Blend", 0f);
                if (mat.HasProperty("_SrcBlend")) mat.SetFloat("_SrcBlend", (float)BlendMode.SrcAlpha);
                if (mat.HasProperty("_DstBlend")) mat.SetFloat("_DstBlend", (float)BlendMode.OneMinusSrcAlpha);
                if (mat.HasProperty("_ZWrite")) mat.SetFloat("_ZWrite", 0f);
                mat.EnableKeyword("_SURFACE_TYPE_TRANSPARENT");
                mat.SetOverrideTag("RenderType", "Transparent");
                mat.renderQueue = (int)RenderQueue.Transparent;
            }

            return mat;
        }
    }
}
