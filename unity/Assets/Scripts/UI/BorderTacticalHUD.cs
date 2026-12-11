using System;
using System.Collections.Generic;
using System.Reflection;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.Rendering.Universal;
using UnityEngine.UI;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.UI;
#endif

namespace BorderFieldSystem
{
    /// <summary>
    /// Self-bootstrapping World Trigger Military Tactical Terminal UI built cleanly with Unity uGUI.
    /// Strict V1.0.8 visual language: #101B29 slate panels, 1px #6B8BA4 steel borders, #EAF6FF cold-white text,
    /// #38E8C6 solid tactical cyan active states, #E84A4A military red alerts, pure sharp corners,
    /// and OS Traditional Chinese dynamic font fallback requiring zero manual font setup.
    /// </summary>
    [DefaultExecutionOrder(20)]
    public class BorderTacticalHUD : MonoBehaviour
    {
        public enum TerminalTab
        {
            Operations,
            Loadout,
            Settings,
            Guide
        }

        private const int TrionSegmentCount = 20;

        public static BorderTacticalHUD Instance { get; private set; }

        public bool HasOpenModal =>
            (_elevatorModal != null && _elevatorModal.activeSelf) ||
            (_terminalModal != null && _terminalModal.activeSelf) ||
            (_facilityModal != null && _facilityModal.activeSelf);

        private Font _uiFont;
        private Sprite _whiteSprite;
        private Canvas _canvas;
        private RectTransform _rootRect;

        // Overview overlay
        private GameObject _overviewRoot;
        private readonly List<Button> _destButtons = new List<Button>();
        private readonly List<Image> _destBackgrounds = new List<Image>();
        private readonly List<Image> _destTopAccents = new List<Image>();
        private int _selectedDestIndex;

        // Exploration & Combat HUD
        private GameObject _hudRoot;
        private Text _locationTitleText;
        private Text _coordsText;
        private Text _dayNightBtnLabel;
        private GameObject _battleBanner;
        private Text _battleSummaryText;
        private Text _activeWeaponTitleText;
        private Text _activeWeaponDetailText;
        private Text _movementStateText;
        private Text _trionValueText;
        private Text _trionStateText;
        private readonly Image[] _trionSegments = new Image[TrionSegmentCount];
        private readonly Button[] _mainSlotButtons = new Button[4];
        private readonly Image[] _mainSlotBgs = new Image[4];
        private readonly Text[] _mainSlotLabels = new Text[4];
        private readonly Button[] _subSlotButtons = new Button[4];
        private readonly Image[] _subSlotBgs = new Image[4];
        private readonly Text[] _subSlotLabels = new Text[4];

        private readonly BodyPartId[] _bodyPartOrder =
        {
            BodyPartId.Head,
            BodyPartId.Core,
            BodyPartId.LeftArm,
            BodyPartId.RightArm,
            BodyPartId.LeftLeg,
            BodyPartId.RightLeg
        };
        private readonly Image[] _bodyFillBars = new Image[6];
        private readonly Text[] _bodyPercentTexts = new Text[6];

        private Text _grasshopperStatusText;
        private GameObject _hqElevatorButtonGo;

        // Crosshair & Target Readout
        private GameObject _crosshairRoot;
        private readonly Image[] _crosshairLines = new Image[5];
        private GameObject _targetReadoutRoot;
        private Text _targetNameText;
        private Text _targetHpText;
        private Image _targetHpFill;

        // Interaction Prompt & Toast
        private GameObject _promptPanel;
        private Text _promptText;
        private GameObject _toastPanel;
        private Text _toastText;
        private float _toastTimer;

        // 14-Floor Elevator Modal
        private GameObject _elevatorModal;
        private readonly Dictionary<string, Image> _floorButtonBgs = new Dictionary<string, Image>(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, Image> _floorBadgeBgs = new Dictionary<string, Image>(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, Text> _floorBadgeTexts = new Dictionary<string, Text>(StringComparer.OrdinalIgnoreCase);

        // Personal Terminal Modal (Esc / F2)
        private GameObject _terminalModal;
        private TerminalTab _activeTab = TerminalTab.Operations;
        private readonly Dictionary<TerminalTab, Image> _tabButtonBgs = new Dictionary<TerminalTab, Image>();
        private readonly Dictionary<TerminalTab, Text> _tabButtonTexts = new Dictionary<TerminalTab, Text>();
        private readonly Dictionary<TerminalTab, GameObject> _tabContents = new Dictionary<TerminalTab, GameObject>();

        // Operations Tab State
        private MissionMode _selectedMission = MissionMode.DefenseWaves;
        private DifficultyLevel _selectedDifficulty = DifficultyLevel.Standard;
        private readonly Dictionary<MissionMode, Image> _missionBtnBgs = new Dictionary<MissionMode, Image>();
        private readonly Dictionary<DifficultyLevel, Image> _diffBtnBgs = new Dictionary<DifficultyLevel, Image>();
        private Text _opsStatusText;

        // Loadout Tab State
        private Text _loadoutSummaryText;
        private Text _loadoutWeaponStatsText;
        private readonly Image[] _termMainSlotBgs = new Image[4];
        private readonly Text[] _termMainSlotTexts = new Text[4];
        private readonly Image[] _termSubSlotBgs = new Image[4];
        private readonly Text[] _termSubSlotTexts = new Text[4];

        // Settings Tab State
        private Slider _sensSlider;
        private Text _sensValueText;
        private Text _perspectiveBtnText;
        private Text _outlineBtnText;
        private Image _outlineBtnBg;
        private Slider _volSlider;
        private Text _volValueText;
        private Text _muteBtnText;
        private bool _suppressSettingCallbacks;

        // Facility Report Modal
        private GameObject _facilityModal;
        private Text _facilityEyebrowText;
        private Text _facilityTitleText;
        private Text _facilityBodyText;
        private Button _facilityActionBtn;
        private Text _facilityActionBtnText;
        private Action _facilityActionCallback;

        private bool _eventsBound;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }

            Instance = this;
            if (transform.parent == null)
            {
                DontDestroyOnLoad(gameObject);
            }
            else
            {
                DontDestroyOnLoad(transform.root.gameObject);
            }

            LoadFont();
            _whiteSprite = Sprite.Create(Texture2D.whiteTexture, new Rect(0f, 0f, 1f, 1f), new Vector2(0.5f, 0.5f));
            EnsureEventSystem();
            BuildCanvasHierarchy();
        }

        private void Start()
        {
            BindEvents();
            SyncModeVisibility();
            SyncSettingsUI();
            ApplyAnimeOutlineSetting(GameManager.Instance != null && GameManager.Instance.Settings != null
                ? GameManager.Instance.Settings.animeOutlineEnabled
                : true);
        }

        private void OnDestroy()
        {
            UnbindEvents();
            if (_whiteSprite != null)
            {
                Destroy(_whiteSprite);
                _whiteSprite = null;
            }
            if (Instance == this)
            {
                Instance = null;
            }
        }

        private void Update()
        {
            BindEvents();
            HandleHotkeys();
            UpdateToast();

            GameManager gm = GameManager.Instance;
            if (gm == null) return;

            SyncModeVisibility();

            if (_hudRoot != null && _hudRoot.activeSelf)
            {
                RefreshTelemetryHUD(gm);
            }
        }

        #region Public Modal API

        public void ShowElevatorPanel()
        {
            HideModals(resumeGameplay: false);
            if (_elevatorModal == null) return;

            _elevatorModal.SetActive(true);
            RefreshElevatorFloorHighlight();

            GameManager gm = GameManager.Instance;
            if (gm != null)
            {
                gm.SetPaused(true);
                gm.SetCursorLocked(false);
            }
        }

        public void OpenTerminalTab(TerminalTab tab)
        {
            HideModals(resumeGameplay: false);
            if (_terminalModal == null) return;

            _terminalModal.SetActive(true);
            SwitchTerminalTab(tab);

            GameManager gm = GameManager.Instance;
            if (gm != null)
            {
                gm.SetPaused(true);
                gm.SetCursorLocked(false);
            }
        }

        public void ShowFacilityReport(string title, HQInteractableKind kind, string body)
        {
            HideModals(resumeGameplay: false);
            if (_facilityModal == null) return;

            _facilityEyebrowText.text = kind switch
            {
                HQInteractableKind.Medical => "BORDER MEDICAL BAY // TRION DIAGNOSTICS",
                HQInteractableKind.Briefing => "BORDER COMMAND // OPERATIONS BRIEFING",
                HQInteractableKind.Radar => "BORDER SURVEILLANCE // GATE RADAR",
                HQInteractableKind.Projection => "BORDER TACTICAL // HOLOGRAPHIC PROJECTION",
                _ => "BORDER HQ // FACILITY TERMINAL"
            };
            _facilityTitleText.text = string.IsNullOrEmpty(title) ? "BORDER 設施終端" : title;
            _facilityBodyText.text = string.IsNullOrEmpty(body) ? "系統狀態正常。" : body;

            _facilityActionCallback = null;
            if (kind == HQInteractableKind.Medical)
            {
                _facilityActionBtn.gameObject.SetActive(true);
                _facilityActionBtnText.text = "再次回復三離子與戰鬥體";
                _facilityActionCallback = () =>
                {
                    GameManager gm = GameManager.Instance;
                    gm?.TrionCore?.ResetFull();
                    gm?.BattleBody?.ResetBody();
                    if (gm?.BattleBody != null)
                    {
                        _facilityBodyText.text = $"三離子儲量與戰鬥體已完全恢復。\n\n{gm.BattleBody.GetMedicalReport()}";
                    }
                    gm?.Notify("醫務系統：回復完成");
                };
            }
            else if (kind == HQInteractableKind.Briefing || kind == HQInteractableKind.Radar)
            {
                _facilityActionBtn.gameObject.SetActive(true);
                _facilityActionBtnText.text = "開啟單人作戰終端";
                _facilityActionCallback = () => OpenTerminalTab(TerminalTab.Operations);
            }
            else
            {
                _facilityActionBtn.gameObject.SetActive(false);
            }

            _facilityModal.SetActive(true);
            GameManager.Instance?.SetPaused(true);
            GameManager.Instance?.SetCursorLocked(false);
        }

        public void HideModals(bool resumeGameplay = true)
        {
            if (_elevatorModal != null) _elevatorModal.SetActive(false);
            if (_terminalModal != null) _terminalModal.SetActive(false);
            if (_facilityModal != null) _facilityModal.SetActive(false);

            if (resumeGameplay && GameManager.Instance != null)
            {
                GameManager.Instance.SetPaused(false);
                if (GameManager.Instance.Mode != GameMode.Overview)
                {
                    GameManager.Instance.SetCursorLocked(true);
                }
            }
        }

        public void ShowToast(string message)
        {
            if (string.IsNullOrWhiteSpace(message) || _toastPanel == null) return;
            _toastText.text = message;
            _toastPanel.SetActive(true);
            _toastTimer = 3.2f;
        }

        #endregion

        #region Events & Hotkeys

        private void BindEvents()
        {
            if (_eventsBound) return;
            GameManager gm = GameManager.Instance;
            if (gm == null) return;

            _eventsBound = true;
            gm.OnToast += HandleToast;
            gm.OnModeChanged += HandleModeChanged;
            gm.OnDayChanged += HandleDayChanged;

            if (gm.BattleSessionManager != null)
            {
                gm.BattleSessionManager.OnSessionFinished += HandleSessionFinished;
            }
            if (HQWorldManager.Instance != null)
            {
                HQWorldManager.Instance.OnFloorChanged += HandleFloorChanged;
            }
        }

        private void UnbindEvents()
        {
            if (!_eventsBound) return;
            _eventsBound = false;

            GameManager gm = GameManager.Instance;
            if (gm != null)
            {
                gm.OnToast -= HandleToast;
                gm.OnModeChanged -= HandleModeChanged;
                gm.OnDayChanged -= HandleDayChanged;
                if (gm.BattleSessionManager != null)
                {
                    gm.BattleSessionManager.OnSessionFinished -= HandleSessionFinished;
                }
            }
            if (HQWorldManager.Instance != null)
            {
                HQWorldManager.Instance.OnFloorChanged -= HandleFloorChanged;
            }
        }

        private void HandleToast(string msg) => ShowToast(msg);

        private void HandleModeChanged(GameMode mode)
        {
            SyncModeVisibility();
        }

        private void HandleDayChanged(bool isDay)
        {
            if (_dayNightBtnLabel != null)
            {
                _dayNightBtnLabel.text = isDay ? "日間" : "夜間";
            }
        }

        private void HandleFloorChanged(HQFloorMetaData floor)
        {
            RefreshElevatorFloorHighlight();
        }

        private void HandleSessionFinished(BattleResult result)
        {
            if (result == null) return;
            string header = result.Victory ? "作戰達成" : "作戰終止";
            string bestTag = result.IsNewBest ? " [NEW BEST]" : string.Empty;
            ShowToast($"{header} · 分數 {result.Score}{bestTag} · 擊破 {result.EnemiesDefeated}/{result.TotalTargets} · 命中 {result.Accuracy * 100f:0}%");
        }

        private void HandleHotkeys()
        {
            GameManager gm = GameManager.Instance;
            if (gm == null) return;

            if (WasKeyPressed(KeyCode.Escape))
            {
                if (HasOpenModal)
                {
                    HideModals(resumeGameplay: true);
                }
                else if (gm.Mode != GameMode.Overview)
                {
                    OpenTerminalTab(TerminalTab.Operations);
                }
            }
            else if (WasKeyPressed(KeyCode.F2))
            {
                if (_terminalModal != null && _terminalModal.activeSelf && _activeTab == TerminalTab.Settings)
                {
                    HideModals(resumeGameplay: true);
                }
                else
                {
                    OpenTerminalTab(TerminalTab.Settings);
                }
            }
            else if (WasKeyPressed(KeyCode.Tab))
            {
                if (!HasOpenModal && gm.Mode != GameMode.Overview)
                {
                    bool currentlyLocked = Cursor.lockState == CursorLockMode.Locked;
                    gm.SetCursorLocked(!currentlyLocked);
                    ShowToast(currentlyLocked ? "游標已釋放（點擊畫面按鈕或再按 Tab 鎖定）" : "游標已鎖定");
                }
            }
            else if (WasKeyPressed(KeyCode.B))
            {
                if (!HasOpenModal && gm.BattleSessionManager != null && gm.BattleSessionManager.IsActive)
                {
                    TriggerManualBailout();
                }
            }
        }

        private void TriggerManualBailout()
        {
            GameManager gm = GameManager.Instance;
            if (gm == null) return;
            if (gm.BattleSessionManager != null && gm.BattleSessionManager.IsActive)
            {
                gm.BattleSessionManager.AbortSession("手動緊急脫離 (Bail Out)");
            }
            gm.RespawnPlayer();
            if (gm.Mode == GameMode.Battle || gm.Mode == GameMode.RangeChallenge)
            {
                gm.SetMode(GameMode.Exploring);
            }
        }

        #endregion

        #region Live HUD Refresh

        private void SyncModeVisibility()
        {
            GameManager gm = GameManager.Instance;
            bool isOverview = gm == null || gm.Mode == GameMode.Overview;

            if (_overviewRoot != null) _overviewRoot.SetActive(isOverview && !HasOpenModal);
            if (_hudRoot != null) _hudRoot.SetActive(!isOverview);
            if (_crosshairRoot != null) _crosshairRoot.SetActive(!isOverview && !HasOpenModal);
            if (_hqElevatorButtonGo != null) _hqElevatorButtonGo.SetActive(gm != null && gm.IsInHQ);

            if (gm != null && _dayNightBtnLabel != null)
            {
                _dayNightBtnLabel.text = gm.IsDay ? "日間" : "夜間";
            }

            if (gm != null)
            {
                HighlightDestinationCard(gm.CurrentDestinationIndex);
            }
        }

        private void RefreshTelemetryHUD(GameManager gm)
        {
            // Location & coordinates
            Vector3 playerPos = gm.PlayerMotor != null ? gm.PlayerMotor.transform.position : Vector3.zero;
            float yaw = gm.PlayerMotor != null ? Mathf.Repeat(gm.PlayerMotor.YawDeg, 360f) : 0f;

            if (_locationTitleText != null)
            {
                _locationTitleText.text = HQWorldManager.Instance != null
                    ? HQWorldManager.Instance.GetLocationBreadcrumb(playerPos)
                    : (gm.IsInHQ ? $"BORDER {gm.ActiveFloorId} · 總部基地" : "三門市");
            }
            if (_coordsText != null)
            {
                _coordsText.text = $"X: {playerPos.x,6:0.0}   Y: {playerPos.y,5:0.0}   Z: {playerPos.z,6:0.0}   HDG {yaw:000}°";
            }

            // Battle / Range banner
            BattleSessionManager bs = gm.BattleSessionManager;
            bool battleActive = bs != null && bs.IsActive;
            if (_battleBanner != null)
            {
                _battleBanner.SetActive(battleActive);
                if (battleActive && _battleSummaryText != null)
                {
                    _battleSummaryText.text = $"{bs.ObjectiveSummary}   |   分數 {bs.CurrentScore}   [B 緊急脫離]";
                }
            }

            // Trigger Armory & Active Weapon
            TriggerArmory armory = gm.TriggerArmory;
            ShootingSystem shooting = gm.ShootingSystem;
            if (armory != null)
            {
                LoadoutProfile profile = armory.CurrentProfile;
                TriggerType fireTrig = armory.SelectedFireTrigger;
                string fireSideLabel = armory.FireSide == TriggerSide.Main ? "MAIN" : "SUB";
                bool prepared = shooting != null && shooting.HasPreparedCube(armory.FireSide);

                if (_activeWeaponTitleText != null)
                {
                    _activeWeaponTitleText.text = $"[{fireSideLabel}] {GameConfig.TriggerDisplayName(fireTrig)}";
                }
                if (_activeWeaponDetailText != null)
                {
                    if (TriggerArmory.IsShootingTrigger(fireTrig))
                    {
                        WeaponTuneConfig cfg = armory.GetWeaponConfig(fireTrig);
                        string prepTag = prepared ? " · 彈體展開中" : string.Empty;
                        _activeWeaponDetailText.text = $"分割 x{cfg.count} · {(cfg.mode == FireMode.Volley ? "齊射" : "連射")} · {TrajectoryPlan.GetDisplayName(cfg.pathId)}{prepTag}";
                    }
                    else
                    {
                        _activeWeaponDetailText.text = fireTrig == TriggerType.Blade ? "近戰斬擊 / 蓄力破甲" : "戰術輔助觸發器";
                    }
                }

                for (int i = 0; i < 4; i++)
                {
                    TriggerType mType = profile.mainSlots != null && i < profile.mainSlots.Length ? profile.mainSlots[i] : TriggerType.None;
                    TriggerType sType = profile.subSlots != null && i < profile.subSlots.Length ? profile.subSlots[i] : TriggerType.None;

                    bool mActive = profile.activeMain == i;
                    bool sActive = profile.activeSub == i;
                    bool mFire = mActive && profile.fireSide == TriggerSide.Main;
                    bool sFire = sActive && profile.fireSide == TriggerSide.Sub;

                    UpdateSlotVisual(_mainSlotBgs[i], _mainSlotLabels[i], $"{i + 1} {ShortTriggerName(mType)}", mActive, mFire);
                    UpdateSlotVisual(_subSlotBgs[i], _subSlotLabels[i], $"{i + 5} {ShortTriggerName(sType)}", sActive, sFire);
                }
            }

            // Movement state
            if (_movementStateText != null && gm.PlayerMotor != null)
            {
                _movementStateText.text = $"{gm.PlayerMotor.MovementStateLabel}   {gm.PlayerMotor.HorizontalSpeed:0.0} m/s";
            }

            // Segmented-block Trion Reserve bar
            TrionCore trion = gm.TrionCore;
            if (trion != null)
            {
                float ratio = trion.Normalized;
                int litSegments = trion.IsExhausted ? 0 : Mathf.CeilToInt(ratio * TrionSegmentCount);
                Color litColor = trion.IsExhausted || ratio <= 0.15f
                    ? GameConfig.MilitaryRed
                    : (ratio <= 0.35f ? new Color(0.95f, 0.72f, 0.22f, 1f) : GameConfig.TacticalCyan);
                Color unlitColor = new Color(0.14f, 0.22f, 0.30f, 0.65f);

                for (int i = 0; i < TrionSegmentCount; i++)
                {
                    if (_trionSegments[i] != null)
                    {
                        _trionSegments[i].color = i < litSegments ? litColor : unlitColor;
                    }
                }

                if (_trionValueText != null)
                {
                    _trionValueText.text = $"{trion.Remaining:0.0} / {trion.Maximum:0}";
                    _trionValueText.color = ratio <= 0.15f ? GameConfig.MilitaryRed : GameConfig.ColdWhite;
                }
                if (_trionStateText != null)
                {
                    _trionStateText.text = trion.LeakagePerSec > 0.01f
                        ? $"{trion.StateLabel} (-{trion.LeakagePerSec:0.0}/s)"
                        : trion.StateLabel;
                    _trionStateText.color = trion.IsExhausted || trion.LeakagePerSec > 0.01f
                        ? GameConfig.MilitaryRed
                        : GameConfig.TacticalCyan;
                }
            }

            // 6-part Combat Body integrity bars
            BattleBody body = gm.BattleBody;
            if (body != null)
            {
                for (int i = 0; i < _bodyPartOrder.Length; i++)
                {
                    BodyPartId part = _bodyPartOrder[i];
                    float ratio = body.GetPartRatio(part);
                    bool severed = body.IsPartSevered(part);

                    if (_bodyFillBars[i] != null)
                    {
                        _bodyFillBars[i].fillAmount = ratio;
                        _bodyFillBars[i].color = severed || ratio <= 0.25f
                            ? GameConfig.MilitaryRed
                            : (ratio <= 0.55f ? new Color(0.95f, 0.72f, 0.22f, 1f) : GameConfig.TacticalCyan);
                    }
                    if (_bodyPercentTexts[i] != null)
                    {
                        _bodyPercentTexts[i].text = severed ? "斷裂" : $"{Mathf.RoundToInt(ratio * 100f)}%";
                        _bodyPercentTexts[i].color = severed ? GameConfig.MilitaryRed : GameConfig.ColdWhite;
                    }
                }
            }

            // Grasshopper status
            if (_grasshopperStatusText != null)
            {
                GrasshopperTrigger gh = gm.GrasshopperTrigger;
                if (gh != null)
                {
                    string state = gh.IsCharging
                        ? "蓄力配置中"
                        : (gm.PlayerMotor != null && gm.PlayerMotor.IsBoosted ? "高速彈射中" : "待命");
                    _grasshopperStatusText.text = $"跳板 {gh.ActivePadCount}/6 · {state}";
                }
            }

            // Crosshair & Target HP Readout
            ITargetable aimTarget = shooting != null ? shooting.CurrentAimTarget : null;
            bool hasTarget = aimTarget != null && aimTarget.IsAlive;
            Color reticleColor = hasTarget ? GameConfig.TacticalCyan : new Color(0.92f, 0.96f, 1f, 0.85f);
            for (int i = 0; i < _crosshairLines.Length; i++)
            {
                if (_crosshairLines[i] != null) _crosshairLines[i].color = reticleColor;
            }

            if (_targetReadoutRoot != null)
            {
                _targetReadoutRoot.SetActive(hasTarget && !HasOpenModal);
                if (hasTarget)
                {
                    _targetNameText.text = string.IsNullOrEmpty(aimTarget.TargetId) ? "TARGET LOCKED" : aimTarget.TargetId;
                    float hpRatio = aimTarget.MaxHealth > 0f ? Mathf.Clamp01(aimTarget.Health / aimTarget.MaxHealth) : 0f;
                    _targetHpFill.fillAmount = hpRatio;
                    _targetHpFill.color = hpRatio <= 0.3f ? GameConfig.MilitaryRed : GameConfig.TacticalCyan;
                    _targetHpText.text = $"HP {Mathf.CeilToInt(aimTarget.Health)} / {Mathf.CeilToInt(aimTarget.MaxHealth)}";
                }
            }

            // Bottom-center interaction prompt (portal or HQ interactable)
            if (_promptPanel != null)
            {
                string promptLabel = null;
                if (!HasOpenModal)
                {
                    if (HQPortalTrigger.ActiveNearbyPortal != null)
                    {
                        promptLabel = HQPortalTrigger.ActiveNearbyPortal.PromptLabel;
                    }
                    else if (HQInteractable.CurrentFocused != null)
                    {
                        promptLabel = HQInteractable.CurrentFocused.PromptLabel;
                    }
                }

                bool showPrompt = !string.IsNullOrEmpty(promptLabel);
                _promptPanel.SetActive(showPrompt);
                if (showPrompt)
                {
                    _promptText.text = promptLabel;
                }
            }

            // Refresh terminal dynamic fields if open
            if (_terminalModal != null && _terminalModal.activeSelf)
            {
                RefreshTerminalDynamicTexts(gm);
            }
        }

        private void UpdateToast()
        {
            if (_toastPanel == null || !_toastPanel.activeSelf) return;
            _toastTimer -= Time.unscaledDeltaTime;
            if (_toastTimer <= 0f)
            {
                _toastPanel.SetActive(false);
            }
        }

        #endregion

        #region UI Construction

        private void LoadFont()
        {
            try
            {
                _uiFont = Font.CreateDynamicFontFromOSFont(
                    new[] { "Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", "Noto Sans CJK SC", "Segoe UI", "Arial" },
                    16
                );
            }
            catch
            {
                _uiFont = null;
            }

            if (_uiFont == null)
            {
                _uiFont = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            }
        }

        private static void EnsureEventSystem()
        {
            EventSystem es = FindFirstObjectByType<EventSystem>();
            if (es == null)
            {
                var esGo = new GameObject("BorderEventSystem");
                es = esGo.AddComponent<EventSystem>();
#if ENABLE_INPUT_SYSTEM
                esGo.AddComponent<InputSystemUIInputModule>();
#else
                esGo.AddComponent<StandaloneInputModule>();
#endif
                DontDestroyOnLoad(esGo);
            }
        }

        private void BuildCanvasHierarchy()
        {
            var canvasGo = new GameObject("BorderTacticalCanvas");
            canvasGo.transform.SetParent(transform, false);

            _canvas = canvasGo.AddComponent<Canvas>();
            _canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            _canvas.sortingOrder = 100;

            CanvasScaler scaler = canvasGo.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1920f, 1080f);
            scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.MatchWidthOrHeight;
            scaler.matchWidthOrHeight = 0.5f;

            canvasGo.AddComponent<GraphicRaycaster>();
            _rootRect = canvasGo.GetComponent<RectTransform>();

            BuildOverviewOverlay();
            BuildGameplayHUD();
            BuildCrosshairAndTarget();
            BuildPromptAndToast();
            BuildElevatorModal();
            BuildPersonalTerminalModal();
            BuildFacilityReportModal();

            HideModals(resumeGameplay: false);
        }

        private void BuildOverviewOverlay()
        {
            _overviewRoot = CreateFullStretch("OverviewOverlay", _rootRect);

            // Top-left Mikado City Title Header
            RectTransform header = CreatePanel("OverviewHeader", _overviewRoot.transform,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(36f, -36f), new Vector2(560f, 148f), GameConfig.PanelBgDark);
            AddAccentBar(header, true, GameConfig.TacticalCyan, 3f);

            CreateLabel(header, "BORDER // MIKADO CITY FIELD SYSTEM", 13, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(20f, -16f), new Vector2(520f, 22f));
            CreateLabel(header, "三門市戰術總覽", 30, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(20f, -42f), new Vector2(520f, 42f));
            CreateLabel(header, "選擇部署據點預覽地形、啟動單人作戰模擬，或直接進入 BORDER 14 層總部基地。", 15, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(20f, -92f), new Vector2(520f, 44f));

            // Bottom-left 4 Deployment Cards
            string[][] defaultDests =
            {
                new[] { "01", "住宅街", "街道與屋頂機動" },
                new[] { "02", "BORDER 本部", "可進入基地 · 14 層與 350m 頂樓" },
                new[] { "03", "河川敷", "開闊地帶練習" },
                new[] { "04", "山丘公園", "高低差與視野" }
            };

            HQManifestRoot manifest = HQManifestRoot.Load();
            RectTransform destContainer = CreateRect("DeploymentCards", _overviewRoot.transform,
                new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(0f, 0f),
                new Vector2(36f, 36f), new Vector2(940f, 122f));

            _destButtons.Clear();
            _destBackgrounds.Clear();
            _destTopAccents.Clear();

            float cardW = 224f;
            float gap = 12f;
            for (int i = 0; i < 4; i++)
            {
                int idx = i;
                string code = defaultDests[i][0];
                string title = manifest != null && manifest.destinations != null && i < manifest.destinations.Count && !string.IsNullOrEmpty(manifest.destinations[i].name)
                    ? manifest.destinations[i].name
                    : defaultDests[i][1];
                string sub = manifest != null && manifest.destinations != null && i < manifest.destinations.Count && !string.IsNullOrEmpty(manifest.destinations[i].subtitle)
                    ? manifest.destinations[i].subtitle
                    : defaultDests[i][2];

                RectTransform card = CreatePanel($"DestCard_{i}", destContainer,
                    new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(0f, 0f),
                    new Vector2(i * (cardW + gap), 0f), new Vector2(cardW, 118f), GameConfig.PanelBg);

                Image topBar = AddAccentBar(card, true, GameConfig.SteelBorder, 3f);
                Image cardBg = card.GetComponent<Image>();

                Button btn = card.gameObject.AddComponent<Button>();
                btn.targetGraphic = cardBg;
                btn.onClick.AddListener(() =>
                {
                    _selectedDestIndex = idx;
                    HighlightDestinationCard(idx);
                    GameManager.Instance?.SelectDestination(idx);
                });

                CreateLabel(card, $"SECTOR {code}", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                    TextAnchor.UpperLeft, new Vector2(14f, -14f), new Vector2(cardW - 28f, 18f));
                CreateLabel(card, $"{code} {title}", 19, FontStyle.Bold, GameConfig.ColdWhite,
                    TextAnchor.UpperLeft, new Vector2(14f, -38f), new Vector2(cardW - 28f, 28f));
                CreateLabel(card, sub, 13, FontStyle.Normal, GameConfig.MutedSteel,
                    TextAnchor.UpperLeft, new Vector2(14f, -70f), new Vector2(cardW - 28f, 38f));

                _destButtons.Add(btn);
                _destBackgrounds.Add(cardBg);
                _destTopAccents.Add(topBar);
            }

            // Bottom-right Primary Action Panel
            RectTransform actionBar = CreatePanel("OverviewActions", _overviewRoot.transform,
                new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(1f, 0f),
                new Vector2(-36f, 36f), new Vector2(720f, 118f), GameConfig.PanelBgDark);
            AddAccentBar(actionBar, true, GameConfig.TacticalCyan, 2f);

            CreateLabel(actionBar, "MISSION DEPLOYMENT // 作戰啟動", 12, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(18f, -12f), new Vector2(680f, 20f));

            float btnY = -44f;
            float btnH = 56f;
            CreateTacticalButton(actionBar, "BtnSoloBattle", "單人作戰",
                new Vector2(18f, btnY), new Vector2(156f, btnH), false, () =>
                {
                    GameManager.Instance?.BattleSessionManager?.StartBattle(_selectedMission, _selectedDifficulty);
                });

            CreateTacticalButton(actionBar, "BtnRangeChallenge", "射擊挑戰",
                new Vector2(186f, btnY), new Vector2(156f, btnH), false, () =>
                {
                    GameManager.Instance?.BattleSessionManager?.StartRangeChallenge();
                });

            CreateTacticalButton(actionBar, "BtnFreeExplore", "自由演習",
                new Vector2(354f, btnY), new Vector2(156f, btnH), false, () =>
                {
                    GameManager.Instance?.StartFreeExplore(_selectedDestIndex);
                });

            CreateTacticalButton(actionBar, "BtnEnterHQ", "探索 BORDER 基地",
                new Vector2(522f, btnY), new Vector2(180f, btnH), true, () =>
                {
                    HQWorldManager.Instance?.EnterHQ("1F");
                });

            HighlightDestinationCard(0);
        }

        private void BuildGameplayHUD()
        {
            _hudRoot = CreateFullStretch("GameplayHUD", _rootRect);

            // Top-Left Location & Coordinate Readout
            RectTransform locPanel = CreatePanel("LocationBar", _hudRoot.transform,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(24f, -20f), new Vector2(476f, 74f), GameConfig.PanelBg);
            AddLeftAccent(locPanel, GameConfig.TacticalCyan, 3f);

            CreateLabel(locPanel, "BORDER TACTICAL POSITION", 11, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(14f, -8f), new Vector2(440f, 16f));
            _locationTitleText = CreateLabel(locPanel, "三門市", 19, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(14f, -24f), new Vector2(448f, 26f));
            _coordsText = CreateLabel(locPanel, "X: 0.0   Y: 0.0   Z: 0.0   HDG 000°", 13, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(14f, -50f), new Vector2(448f, 18f));

            // Top-Center Battle Banner
            RectTransform battleRect = CreatePanel("BattleBanner", _hudRoot.transform,
                new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0.5f, 1f),
                new Vector2(0f, -20f), new Vector2(640f, 44f), GameConfig.PanelBgDark);
            AddAccentBar(battleRect, true, GameConfig.MilitaryRed, 2f);
            _battleSummaryText = CreateLabel(battleRect, "作戰待機", 15, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleCenter, new Vector2(12f, -4f), new Vector2(616f, 36f));
            _battleBanner = battleRect.gameObject;
            _battleBanner.SetActive(false);

            // Top-Right Quick Action Buttons
            RectTransform topRight = CreateRect("TopRightToolbar", _hudRoot.transform,
                new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(1f, 1f),
                new Vector2(-24f, -20f), new Vector2(424f, 40f));

            CreateTacticalButton(topRight, "BtnOverview", "城市總覽",
                new Vector2(0f, 0f), new Vector2(100f, 38f), false, () =>
                {
                    if (HQWorldManager.Instance != null)
                        HQWorldManager.Instance.ReturnToCityOverview();
                    else
                        GameManager.Instance?.ReturnToOverview();
                });

            Button dayBtn = CreateTacticalButton(topRight, "BtnDayNight", "日間",
                new Vector2(108f, 0f), new Vector2(96f, 38f), false, () =>
                {
                    GameManager.Instance?.ToggleDayNight();
                });
            _dayNightBtnLabel = dayBtn.GetComponentInChildren<Text>();

            CreateTacticalButton(topRight, "BtnSettings", "設定 F2",
                new Vector2(212f, 0f), new Vector2(100f, 38f), false, () =>
                {
                    OpenTerminalTab(TerminalTab.Settings);
                });

            CreateTacticalButton(topRight, "BtnMenu", "選單 Esc",
                new Vector2(320f, 0f), new Vector2(104f, 38f), false, () =>
                {
                    OpenTerminalTab(TerminalTab.Operations);
                });

            // Bottom-Left Combat, Trion & 6-Part Body Integrity Panel
            RectTransform blPanel = CreatePanel("BottomLeftCombatPanel", _hudRoot.transform,
                new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(0f, 0f),
                new Vector2(24f, 24f), new Vector2(492f, 286f), GameConfig.PanelBg);
            AddLeftAccent(blPanel, GameConfig.TacticalCyan, 3f);

            // Active weapon & movement row
            _activeWeaponTitleText = CreateLabel(blPanel, "[MAIN] 小行星彈", 18, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(14f, -10f), new Vector2(270f, 24f));
            _movementStateText = CreateLabel(blPanel, "站立   0.0 m/s", 14, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperRight, new Vector2(290f, -12f), new Vector2(188f, 22f));
            _activeWeaponDetailText = CreateLabel(blPanel, "分割 x8 · 齊射", 13, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(14f, -34f), new Vector2(464f, 18f));

            // 8-slot trigger rack (1-4 Main, 5-8 Sub)
            CreateLabel(blPanel, "MAIN", 11, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleLeft, new Vector2(14f, -58f), new Vector2(42f, 28f));
            CreateLabel(blPanel, "SUB", 11, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.MiddleLeft, new Vector2(14f, -90f), new Vector2(42f, 28f));

            float slotW = 100f;
            float slotGap = 6f;
            for (int i = 0; i < 4; i++)
            {
                int slotIdx = i;
                Button mBtn = CreateTacticalButton(blPanel, $"MainSlot_{i}", $"{i + 1} ---",
                    new Vector2(58f + i * (slotW + slotGap), -58f), new Vector2(slotW, 28f), false, () =>
                    {
                        GameManager.Instance?.TriggerArmory?.SelectSlot(TriggerSide.Main, slotIdx);
                    });
                _mainSlotButtons[i] = mBtn;
                _mainSlotBgs[i] = mBtn.GetComponent<Image>();
                _mainSlotLabels[i] = mBtn.GetComponentInChildren<Text>();
                _mainSlotLabels[i].fontSize = 12;

                Button sBtn = CreateTacticalButton(blPanel, $"SubSlot_{i}", $"{i + 5} ---",
                    new Vector2(58f + i * (slotW + slotGap), -90f), new Vector2(slotW, 28f), false, () =>
                    {
                        GameManager.Instance?.TriggerArmory?.SelectSlot(TriggerSide.Sub, slotIdx);
                    });
                _subSlotButtons[i] = sBtn;
                _subSlotBgs[i] = sBtn.GetComponent<Image>();
                _subSlotLabels[i] = sBtn.GetComponentInChildren<Text>();
                _subSlotLabels[i].fontSize = 12;
            }

            // Segmented-Block Trion Reserve Bar
            CreateLabel(blPanel, "TRION RESERVE", 12, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(14f, -128f), new Vector2(128f, 18f));
            _trionStateText = CreateLabel(blPanel, "系統就緒", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperCenter, new Vector2(146f, -128f), new Vector2(190f, 18f));
            _trionValueText = CreateLabel(blPanel, "100.0 / 100", 13, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperRight, new Vector2(340f, -128f), new Vector2(138f, 18f));

            float segTotalW = 464f;
            float segGap = 3f;
            float segW = (segTotalW - segGap * (TrionSegmentCount - 1)) / TrionSegmentCount;
            for (int i = 0; i < TrionSegmentCount; i++)
            {
                RectTransform segRect = CreateRect($"TrionSeg_{i}", blPanel,
                    new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                    new Vector2(14f + i * (segW + segGap), -150f), new Vector2(segW, 18f));
                Image segImg = segRect.gameObject.AddComponent<Image>();
                segImg.color = GameConfig.TacticalCyan;
                _trionSegments[i] = segImg;
            }

            // 6-part Combat Body Integrity Grid
            CreateLabel(blPanel, "COMBAT BODY INTEGRITY // 戰鬥體耐久", 11, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(14f, -178f), new Vector2(464f, 16f));

            for (int i = 0; i < _bodyPartOrder.Length; i++)
            {
                int col = i % 2;
                int row = i / 2;
                float x = 14f + col * 236f;
                float y = -200f - row * 28f;

                CreateLabel(blPanel, GameConfig.BodyPartDisplayName(_bodyPartOrder[i]), 13, FontStyle.Bold, GameConfig.ColdWhite,
                    TextAnchor.MiddleLeft, new Vector2(x, y), new Vector2(44f, 20f));

                RectTransform barBgRect = CreateRect($"BodyBg_{i}", blPanel,
                    new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                    new Vector2(x + 48f, y - 4f), new Vector2(124f, 12f));
                Image barBg = barBgRect.gameObject.AddComponent<Image>();
                barBg.color = new Color(0.14f, 0.22f, 0.30f, 0.85f);

                GameObject fillGo = CreateFullStretch($"BodyFill_{i}", barBgRect);
                Image fillImg = fillGo.AddComponent<Image>();
                fillImg.sprite = _whiteSprite;
                fillImg.color = GameConfig.TacticalCyan;
                fillImg.type = Image.Type.Filled;
                fillImg.fillMethod = Image.FillMethod.Horizontal;
                fillImg.fillOrigin = (int)Image.OriginHorizontal.Left;
                fillImg.fillAmount = 1f;
                _bodyFillBars[i] = fillImg;

                _bodyPercentTexts[i] = CreateLabel(blPanel, "100%", 12, FontStyle.Bold, GameConfig.ColdWhite,
                    TextAnchor.MiddleRight, new Vector2(x + 176f, y), new Vector2(48f, 20f));
            }

            // Bottom-Right Grasshopper & HQ Elevator Tools
            RectTransform brStack = CreateRect("BottomRightStack", _hudRoot.transform,
                new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(1f, 0f),
                new Vector2(-24f, 24f), new Vector2(310f, 156f));

            Button hqElevBtn = CreateTacticalButton(brStack, "BtnHQElevator", "電梯選層 / 導覽（14 層）",
                new Vector2(0f, -12f), new Vector2(310f, 44f), true, ShowElevatorPanel);
            _hqElevatorButtonGo = hqElevBtn.gameObject;
            _hqElevatorButtonGo.SetActive(false);

            RectTransform ghCard = CreatePanel("GrasshopperCard", brStack,
                new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(0f, 0f),
                new Vector2(0f, 0f), new Vector2(310f, 94f), GameConfig.PanelBg);
            AddLeftAccent(ghCard, GameConfig.TacticalCyan, 3f);

            CreateLabel(ghCard, "Q  GRASSHOPPER // 蚱蜢跳板", 13, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(14f, -12f), new Vector2(282f, 20f));
            _grasshopperStatusText = CreateLabel(ghCard, "跳板 0/6 · 待命", 15, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(14f, -36f), new Vector2(282f, 24f));
            CreateLabel(ghCard, "Tab 游標 · F 互動 · V 視角 · Z 換側", 12, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(14f, -64f), new Vector2(282f, 20f));
        }

        private void BuildCrosshairAndTarget()
        {
            _crosshairRoot = new GameObject("TacticalCrosshair");
            RectTransform chRect = _crosshairRoot.AddComponent<RectTransform>();
            chRect.SetParent(_rootRect, false);
            chRect.anchorMin = new Vector2(0.5f, 0.5f);
            chRect.anchorMax = new Vector2(0.5f, 0.5f);
            chRect.pivot = new Vector2(0.5f, 0.5f);
            chRect.anchoredPosition = Vector2.zero;
            chRect.sizeDelta = new Vector2(40f, 40f);

            // 4 sharp thin-line reticle arms + center pip
            _crosshairLines[0] = CreateCrosshairBar(chRect, "Top", new Vector2(0f, 11f), new Vector2(1.5f, 11f));
            _crosshairLines[1] = CreateCrosshairBar(chRect, "Bottom", new Vector2(0f, -11f), new Vector2(1.5f, 11f));
            _crosshairLines[2] = CreateCrosshairBar(chRect, "Left", new Vector2(-11f, 0f), new Vector2(11f, 1.5f));
            _crosshairLines[3] = CreateCrosshairBar(chRect, "Right", new Vector2(11f, 0f), new Vector2(11f, 1.5f));
            _crosshairLines[4] = CreateCrosshairBar(chRect, "CenterDot", Vector2.zero, new Vector2(2.5f, 2.5f));

            // Target HP Readout beneath reticle
            RectTransform targetRect = CreatePanel("TargetReadout", _rootRect,
                new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 1f),
                new Vector2(0f, -28f), new Vector2(220f, 46f), GameConfig.PanelBgDark);
            _targetNameText = CreateLabel(targetRect, "TRION SOLDIER", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(10f, -5f), new Vector2(120f, 16f));
            _targetHpText = CreateLabel(targetRect, "HP 100 / 100", 12, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperRight, new Vector2(118f, -5f), new Vector2(92f, 16f));

            RectTransform hpBg = CreateRect("TargetHpBg", targetRect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(10f, -27f), new Vector2(200f, 10f));
            hpBg.gameObject.AddComponent<Image>().color = new Color(0.14f, 0.22f, 0.30f, 0.9f);

            GameObject hpFillGo = CreateFullStretch("TargetHpFill", hpBg);
            _targetHpFill = hpFillGo.AddComponent<Image>();
            _targetHpFill.sprite = _whiteSprite;
            _targetHpFill.color = GameConfig.TacticalCyan;
            _targetHpFill.type = Image.Type.Filled;
            _targetHpFill.fillMethod = Image.FillMethod.Horizontal;
            _targetHpFill.fillOrigin = (int)Image.OriginHorizontal.Left;
            _targetHpFill.fillAmount = 1f;

            _targetReadoutRoot = targetRect.gameObject;
            _targetReadoutRoot.SetActive(false);
        }

        private void BuildPromptAndToast()
        {
            // Bottom-center interaction prompt
            RectTransform promptRect = CreatePanel("InteractionPrompt", _rootRect,
                new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0.5f, 0f),
                new Vector2(0f, 84f), new Vector2(520f, 48f), GameConfig.PanelBgDark);
            AddLeftAccent(promptRect, GameConfig.TacticalCyan, 4f);
            _promptText = CreateLabel(promptRect, "F 進入 BORDER 基地", 17, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleCenter, new Vector2(16f, -4f), new Vector2(488f, 40f));
            _promptPanel = promptRect.gameObject;
            _promptPanel.SetActive(false);

            // Toast notification bar (top-center below battle banner)
            RectTransform toastRect = CreatePanel("ToastNotification", _rootRect,
                new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0.5f, 1f),
                new Vector2(0f, -76f), new Vector2(640f, 42f), GameConfig.PanelBgDark);
            AddLeftAccent(toastRect, GameConfig.TacticalCyan, 4f);
            _toastText = CreateLabel(toastRect, "", 15, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleCenter, new Vector2(16f, -4f), new Vector2(608f, 34f));
            _toastPanel = toastRect.gameObject;
            _toastPanel.SetActive(false);
        }

        private void BuildElevatorModal()
        {
            _elevatorModal = CreateModalBackdrop("ElevatorSelectorModal", _rootRect);
            RectTransform win = CreatePanel("ElevatorWindow", _elevatorModal.transform,
                new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f),
                Vector2.zero, new Vector2(980f, 750f), GameConfig.PanelBgDark);
            AddAccentBar(win, true, GameConfig.TacticalCyan, 3f);

            CreateLabel(win, "BORDER HQ // 14-FLOOR ELEVATOR TERMINAL", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(24f, -16f), new Vector2(720f, 18f));
            CreateLabel(win, "BORDER 總部電梯選層面板（全 14 層獨立空間）", 24, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(24f, -38f), new Vector2(820f, 32f));

            CreateTacticalButton(win, "BtnCloseElevator", "×",
                new Vector2(920f, -18f), new Vector2(40f, 40f), false, () => HideModals(true));

            // 2-column x 7-row grid of all 14 BORDER HQ floors
            HQManifestRoot manifest = HQManifestRoot.Load();
            List<HQFloorMetaData> floors = manifest != null && manifest.floors != null ? manifest.floors : new List<HQFloorMetaData>();

            _floorButtonBgs.Clear();
            _floorBadgeBgs.Clear();
            _floorBadgeTexts.Clear();

            float startX = 24f;
            float startY = -88f;
            float cellW = 458f;
            float cellH = 66f;
            float gapX = 16f;
            float gapY = 8f;

            for (int i = 0; i < floors.Count && i < 14; i++)
            {
                HQFloorMetaData floor = floors[i];
                if (floor == null) continue;
                string fid = floor.id;

                int col = i % 2;
                int row = i / 2;
                float x = startX + col * (cellW + gapX);
                float y = startY - row * (cellH + gapY);

                RectTransform cell = CreatePanel($"FloorBtn_{fid}", win,
                    new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                    new Vector2(x, y), new Vector2(cellW, cellH), GameConfig.PanelBg);

                Image cellBg = cell.GetComponent<Image>();
                Button btn = cell.gameObject.AddComponent<Button>();
                btn.targetGraphic = cellBg;
                btn.onClick.AddListener(() =>
                {
                    HideModals(resumeGameplay: false);
                    HQWorldManager.Instance?.GoToFloor(fid);
                });

                // Floor ID badge
                RectTransform badge = CreateRect($"Badge_{fid}", cell,
                    new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(0f, 0.5f),
                    new Vector2(10f, 0f), new Vector2(58f, 44f));
                Image badgeImg = badge.gameObject.AddComponent<Image>();
                badgeImg.color = new Color(0.14f, 0.23f, 0.33f, 1f);
                Text badgeText = CreateLabel(badge, fid, 16, FontStyle.Bold, GameConfig.TacticalCyan,
                    TextAnchor.MiddleCenter, Vector2.zero, new Vector2(58f, 44f));

                CreateLabel(cell, floor.name, 16, FontStyle.Bold, GameConfig.ColdWhite,
                    TextAnchor.UpperLeft, new Vector2(80f, -10f), new Vector2(cellW - 92f, 22f));
                CreateLabel(cell, floor.subtitle, 12, FontStyle.Normal, GameConfig.MutedSteel,
                    TextAnchor.UpperLeft, new Vector2(80f, -35f), new Vector2(cellW - 92f, 22f));

                _floorButtonBgs[fid] = cellBg;
                _floorBadgeBgs[fid] = badgeImg;
                _floorBadgeTexts[fid] = badgeText;
            }

            // Prominent Cyan CTA: Direct Exit to 350 m Real Exterior Rooftop
            CreateTacticalButton(win, "BtnExitExteriorRoof", "直出外部基地真實頂樓（三門市 350 m 全景）",
                new Vector2(24f, -620f), new Vector2(932f, 52f), true, () =>
                {
                    HideModals(resumeGameplay: false);
                    HQWorldManager.Instance?.ExitToExteriorRoof();
                });

            // Footer quick actions
            CreateTacticalButton(win, "BtnQuickRange", "啟動射擊演習",
                new Vector2(24f, -684f), new Vector2(300f, 44f), false, () =>
                {
                    HideModals(resumeGameplay: false);
                    if (HQWorldManager.Instance != null)
                        HQWorldManager.Instance.LaunchRangeChallengeFromAnywhere();
                    else
                        GameManager.Instance?.BattleSessionManager?.StartRangeChallenge();
                });

            CreateTacticalButton(win, "BtnReturn1F", "返回 1F 總部大廳",
                new Vector2(340f, -684f), new Vector2(300f, 44f), false, () =>
                {
                    HideModals(resumeGameplay: false);
                    HQWorldManager.Instance?.GoToFloor("1F");
                });

            CreateTacticalButton(win, "BtnExitCityGround", "返回三門市地面",
                new Vector2(656f, -684f), new Vector2(300f, 44f), false, () =>
                {
                    HideModals(resumeGameplay: false);
                    HQWorldManager.Instance?.ExitToCityGround();
                });
        }

        private void BuildPersonalTerminalModal()
        {
            _terminalModal = CreateModalBackdrop("PersonalTerminalModal", _rootRect);
            RectTransform win = CreatePanel("TerminalWindow", _terminalModal.transform,
                new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f),
                Vector2.zero, new Vector2(880f, 640f), GameConfig.PanelBgDark);
            AddAccentBar(win, true, GameConfig.TacticalCyan, 3f);

            CreateLabel(win, "BORDER // PERSONAL TACTICAL TERMINAL", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(24f, -16f), new Vector2(640f, 18f));
            CreateLabel(win, "隊員戰術終端", 24, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(24f, -38f), new Vector2(640f, 32f));

            CreateTacticalButton(win, "BtnCloseTerminal", "×",
                new Vector2(820f, -18f), new Vector2(40f, 40f), false, () => HideModals(true));

            // 4 Tab Headers
            var tabDefs = new (TerminalTab tab, string label)[]
            {
                (TerminalTab.Operations, "單人作戰"),
                (TerminalTab.Loadout, "觸發器配裝"),
                (TerminalTab.Settings, "系統設定"),
                (TerminalTab.Guide, "操作指南")
            };

            float tabW = 200f;
            for (int i = 0; i < tabDefs.Length; i++)
            {
                TerminalTab tab = tabDefs[i].tab;
                Button btn = CreateTacticalButton(win, $"Tab_{tab}", tabDefs[i].label,
                    new Vector2(24f + i * (tabW + 10f), -84f), new Vector2(tabW, 40f), false, () => SwitchTerminalTab(tab));
                _tabButtonBgs[tab] = btn.GetComponent<Image>();
                _tabButtonTexts[tab] = btn.GetComponentInChildren<Text>();
            }

            // Tab Content Container
            RectTransform contentRoot = CreateRect("TabContentArea", win,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(24f, -138f), new Vector2(832f, 478f));

            BuildOperationsTab(contentRoot);
            BuildLoadoutTab(contentRoot);
            BuildSettingsTab(contentRoot);
            BuildGuideTab(contentRoot);

            SwitchTerminalTab(TerminalTab.Operations);
        }

        private void BuildOperationsTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Operations", parent);
            _tabContents[TerminalTab.Operations] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            CreateLabel(rect, "作戰任務模式（MISSION MODE）", 14, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(0f, -6f), new Vector2(400f, 22f));

            var missions = new (MissionMode mode, string label)[]
            {
                (MissionMode.DefenseWaves, "防衛波次 (3 Waves)"),
                (MissionMode.PatrolClear, "巡邏清剿 (Patrol)"),
                (MissionMode.CoreHunt, "核心討伐 (拉比特)")
            };

            for (int i = 0; i < missions.Length; i++)
            {
                MissionMode m = missions[i].mode;
                Button btn = CreateTacticalButton(rect, $"Mission_{m}", missions[i].label,
                    new Vector2(i * 278f, -36f), new Vector2(266f, 46f), false, () =>
                    {
                        _selectedMission = m;
                        RefreshOperationsSelectors();
                    });
                _missionBtnBgs[m] = btn.GetComponent<Image>();
            }

            CreateLabel(rect, "警戒難度（DIFFICULTY）", 14, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(0f, -104f), new Vector2(400f, 22f));

            var diffs = new (DifficultyLevel diff, string label)[]
            {
                (DifficultyLevel.Standard, "標準 (Standard)"),
                (DifficultyLevel.Elite, "精銳 (Elite)"),
                (DifficultyLevel.Invasion, "大規模侵攻 (Invasion)")
            };

            for (int i = 0; i < diffs.Length; i++)
            {
                DifficultyLevel d = diffs[i].diff;
                Button btn = CreateTacticalButton(rect, $"Diff_{d}", diffs[i].label,
                    new Vector2(i * 278f, -134f), new Vector2(266f, 46f), false, () =>
                    {
                        _selectedDifficulty = d;
                        RefreshOperationsSelectors();
                    });
                _diffBtnBgs[d] = btn.GetComponent<Image>();
            }

            // Launch buttons
            CreateTacticalButton(rect, "BtnStartMission", "啟動單人作戰",
                new Vector2(0f, -206f), new Vector2(406f, 54f), true, () =>
                {
                    HideModals(resumeGameplay: false);
                    if (HQWorldManager.Instance != null)
                        HQWorldManager.Instance.LaunchBattleFromAnywhere(_selectedMission, _selectedDifficulty);
                    else
                        GameManager.Instance?.BattleSessionManager?.StartBattle(_selectedMission, _selectedDifficulty);
                });

            CreateTacticalButton(rect, "BtnStartRangeOps", "啟動 6 標靶射擊挑戰",
                new Vector2(426f, -206f), new Vector2(406f, 54f), false, () =>
                {
                    HideModals(resumeGameplay: false);
                    if (HQWorldManager.Instance != null)
                        HQWorldManager.Instance.LaunchRangeChallengeFromAnywhere();
                    else
                        GameManager.Instance?.BattleSessionManager?.StartRangeChallenge();
                });

            CreateTacticalButton(rect, "BtnAbortOps", "中止目前作戰",
                new Vector2(0f, -278f), new Vector2(266f, 44f), false, () =>
                {
                    GameManager.Instance?.BattleSessionManager?.AbortSession("已手動中止作戰");
                    HideModals(true);
                });

            CreateTacticalButton(rect, "BtnBailoutOps", "緊急脫離 (Bail Out)",
                new Vector2(283f, -278f), new Vector2(266f, 44f), false, () =>
                {
                    HideModals(true);
                    TriggerManualBailout();
                });

            CreateTacticalButton(rect, "BtnRespawnOps", "傳送回安全座標",
                new Vector2(566f, -278f), new Vector2(266f, 44f), false, () =>
                {
                    HideModals(true);
                    GameManager.Instance?.RespawnPlayer();
                });

            RectTransform statusBox = CreatePanel("OpsStatusBox", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(0f, -346f), new Vector2(832f, 118f), GameConfig.PanelBg);
            _opsStatusText = CreateLabel(statusBox, "目前狀態：待機中", 15, FontStyle.Normal, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(16f, -14f), new Vector2(800f, 92f));

            RefreshOperationsSelectors();
        }

        private void BuildLoadoutTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Loadout", parent);
            _tabContents[TerminalTab.Loadout] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            _loadoutSummaryText = CreateLabel(rect, "觸發器配裝摘要", 16, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(0f, -8f), new Vector2(832f, 28f));

            CreateLabel(rect, "主觸發槽（MAIN 1–4）", 13, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(0f, -46f), new Vector2(400f, 20f));
            CreateLabel(rect, "副觸發槽（SUB 5–8）", 13, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(0f, -132f), new Vector2(400f, 20f));

            for (int i = 0; i < 4; i++)
            {
                int slotIdx = i;
                Button mBtn = CreateTacticalButton(rect, $"TermMain_{i}", $"槽位 {i + 1}",
                    new Vector2(i * 210f, -72f), new Vector2(198f, 46f), false, () =>
                    {
                        GameManager.Instance?.TriggerArmory?.SelectSlot(TriggerSide.Main, slotIdx);
                        RefreshTerminalDynamicTexts(GameManager.Instance);
                    });
                _termMainSlotBgs[i] = mBtn.GetComponent<Image>();
                _termMainSlotTexts[i] = mBtn.GetComponentInChildren<Text>();

                Button sBtn = CreateTacticalButton(rect, $"TermSub_{i}", $"槽位 {i + 5}",
                    new Vector2(i * 210f, -158f), new Vector2(198f, 46f), false, () =>
                    {
                        GameManager.Instance?.TriggerArmory?.SelectSlot(TriggerSide.Sub, slotIdx);
                        RefreshTerminalDynamicTexts(GameManager.Instance);
                    });
                _termSubSlotBgs[i] = sBtn.GetComponent<Image>();
                _termSubSlotTexts[i] = sBtn.GetComponentInChildren<Text>();
            }

            CreateTacticalButton(rect, "BtnSwapFireSide", "切換主 / 副開火側 (Z)",
                new Vector2(0f, -228f), new Vector2(406f, 48f), true, () =>
                {
                    GameManager.Instance?.TriggerArmory?.SwapFireSide();
                    RefreshTerminalDynamicTexts(GameManager.Instance);
                });

            CreateTacticalButton(rect, "BtnCycleSplit", "循環子彈分割數 (1 / 8 / 27)",
                new Vector2(426f, -228f), new Vector2(406f, 48f), false, () =>
                {
                    GameManager.Instance?.TriggerArmory?.CycleSplitCount();
                    RefreshTerminalDynamicTexts(GameManager.Instance);
                });

            RectTransform statsBox = CreatePanel("WeaponStatsBox", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(0f, -298f), new Vector2(832f, 166f), GameConfig.PanelBg);
            _loadoutWeaponStatsText = CreateLabel(statsBox, "武器彈道與傷害參數", 15, FontStyle.Normal, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(18f, -16f), new Vector2(796f, 134f));
        }

        private void BuildSettingsTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Settings", parent);
            _tabContents[TerminalTab.Settings] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            // Mouse Sensitivity
            CreateLabel(rect, "滑鼠靈敏度（Mouse Sensitivity）", 15, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(0f, -14f), new Vector2(320f, 32f));
            _sensSlider = CreateTacticalSlider(rect, "SensSlider", new Vector2(340f, -20f), new Vector2(360f, 22f), 0.2f, 3.0f, 1.0f);
            _sensValueText = CreateLabel(rect, "1.00", 15, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleRight, new Vector2(716f, -14f), new Vector2(116f, 32f));
            _sensSlider.onValueChanged.AddListener(val =>
            {
                if (_suppressSettingCallbacks) return;
                if (GameManager.Instance?.Settings != null)
                {
                    GameManager.Instance.Settings.mouseSensitivity = val;
                    _sensValueText.text = val.ToString("0.00");
                }
            });

            // Camera Perspective
            CreateLabel(rect, "攝影機視角（Camera Perspective）", 15, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(0f, -78f), new Vector2(320f, 40f));
            Button perspBtn = CreateTacticalButton(rect, "BtnPerspective", "第三人稱 (Third Person)",
                new Vector2(340f, -78f), new Vector2(492f, 42f), false, () =>
                {
                    GameManager gm = GameManager.Instance;
                    if (gm?.CameraRig != null)
                    {
                        gm.CameraRig.TogglePerspective();
                        if (gm.Settings != null) gm.Settings.thirdPerson = gm.CameraRig.ThirdPerson;
                    }
                    else if (gm?.Settings != null)
                    {
                        gm.Settings.thirdPerson = !gm.Settings.thirdPerson;
                    }
                    SyncSettingsUI();
                });
            _perspectiveBtnText = perspBtn.GetComponentInChildren<Text>();

            // Anime Outline Toggle
            CreateLabel(rect, "動漫描邊開關（Anime Cel Outline）", 15, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(0f, -142f), new Vector2(320f, 40f));
            Button outlineBtn = CreateTacticalButton(rect, "BtnAnimeOutline", "已開啟 (ON)",
                new Vector2(340f, -142f), new Vector2(492f, 42f), true, () =>
                {
                    GameManager gm = GameManager.Instance;
                    bool next = gm?.Settings == null || !gm.Settings.animeOutlineEnabled;
                    if (gm?.Settings != null) gm.Settings.animeOutlineEnabled = next;
                    ApplyAnimeOutlineSetting(next);
                    SyncSettingsUI();
                });
            _outlineBtnBg = outlineBtn.GetComponent<Image>();
            _outlineBtnText = outlineBtn.GetComponentInChildren<Text>();

            // Master Volume
            CreateLabel(rect, "主音量（Master Volume）", 15, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(0f, -208f), new Vector2(320f, 32f));
            _volSlider = CreateTacticalSlider(rect, "VolSlider", new Vector2(340f, -214f), new Vector2(360f, 22f), 0f, 1f, 0.7f);
            _volValueText = CreateLabel(rect, "70%", 15, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleRight, new Vector2(716f, -208f), new Vector2(116f, 32f));
            _volSlider.onValueChanged.AddListener(val =>
            {
                if (_suppressSettingCallbacks) return;
                if (GameManager.Instance?.Settings != null)
                {
                    GameManager.Instance.Settings.masterVolume = val;
                    GameManager.Instance.ApplySettings();
                    _volValueText.text = $"{Mathf.RoundToInt(val * 100f)}%";
                }
            });

            // Mute Toggle
            CreateLabel(rect, "靜音控制（Audio Mute）", 15, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(0f, -268f), new Vector2(320f, 40f));
            Button muteBtn = CreateTacticalButton(rect, "BtnMute", "音效開啟",
                new Vector2(340f, -268f), new Vector2(492f, 42f), false, () =>
                {
                    GameManager gm = GameManager.Instance;
                    if (gm?.Settings != null)
                    {
                        gm.Settings.muted = !gm.Settings.muted;
                        gm.ApplySettings();
                    }
                    SyncSettingsUI();
                });
            _muteBtnText = muteBtn.GetComponentInChildren<Text>();

            // Save Settings Button
            CreateTacticalButton(rect, "BtnSaveSettings", "儲存系統設定（Save Settings）",
                new Vector2(0f, -366f), new Vector2(832f, 52f), true, () =>
                {
                    GameManager.Instance?.SaveSettings();
                    ShowToast("系統設定已儲存");
                });
        }

        private void BuildGuideTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Guide", parent);
            _tabContents[TerminalTab.Guide] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            string[][] bindings =
            {
                new[] { "W / A / S / D", "角色平面移動（含屋頂與 HQ 全樓層）" },
                new[] { "Shift / Space / C", "高速衝刺 / 跳躍 / 蹲伏切換" },
                new[] { "滑鼠左鍵 / 右鍵", "準備與發射觸發器彈體 / 揮斬弧月 / 護盾防禦" },
                new[] { "滑鼠中鍵 / 滾輪", "精準瞄準縮放 / 調整第三人稱視距" },
                new[] { "數字鍵 1–4 / 5–8", "切換主觸發器（Main）與副觸發器（Sub）槽位" },
                new[] { "Z", "快速切換主側 / 副側開火鎖定" },
                new[] { "Q", "蚱蜢（Grasshopper）生成六角跳板高速彈射" },
                new[] { "F", "傳送門進出 BORDER 基地、電梯選層、設施互動與就座" },
                new[] { "V", "切換第一人稱 / 第三人稱視角" },
                new[] { "B", "作戰中觸發手動緊急脫離（Bail Out）" },
                new[] { "Tab", "釋放 / 重新鎖定滑鼠游標以點選 HUD 按鈕" },
                new[] { "Esc / F2", "開啟或關閉隊員戰術終端 / 系統設定" }
            };

            for (int i = 0; i < bindings.Length; i++)
            {
                float y = -6f - i * 38f;
                RectTransform row = CreatePanel($"GuideRow_{i}", rect,
                    new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                    new Vector2(0f, y), new Vector2(832f, 34f),
                    i % 2 == 0 ? GameConfig.PanelBg : new Color(0.08f, 0.13f, 0.20f, 0.72f));

                CreateLabel(row, bindings[i][0], 14, FontStyle.Bold, GameConfig.TacticalCyan,
                    TextAnchor.MiddleLeft, new Vector2(16f, -2f), new Vector2(210f, 30f));
                CreateLabel(row, bindings[i][1], 14, FontStyle.Normal, GameConfig.ColdWhite,
                    TextAnchor.MiddleLeft, new Vector2(236f, -2f), new Vector2(580f, 30f));
            }
        }

        private void BuildFacilityReportModal()
        {
            _facilityModal = CreateModalBackdrop("FacilityReportModal", _rootRect);
            RectTransform win = CreatePanel("FacilityWindow", _facilityModal.transform,
                new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f),
                Vector2.zero, new Vector2(680f, 400f), GameConfig.PanelBgDark);
            AddAccentBar(win, true, GameConfig.TacticalCyan, 3f);

            _facilityEyebrowText = CreateLabel(win, "BORDER HQ // FACILITY TERMINAL", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(24f, -16f), new Vector2(560f, 18f));
            _facilityTitleText = CreateLabel(win, "設施終端", 22, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(24f, -40f), new Vector2(580f, 30f));

            CreateTacticalButton(win, "BtnCloseFacility", "×",
                new Vector2(620f, -18f), new Vector2(40f, 40f), false, () => HideModals(true));

            RectTransform bodyPanel = CreatePanel("FacilityBodyPanel", win,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(24f, -84f), new Vector2(632f, 232f), GameConfig.PanelBg);
            _facilityBodyText = CreateLabel(bodyPanel, "", 15, FontStyle.Normal, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(18f, -16f), new Vector2(596f, 200f));

            _facilityActionBtn = CreateTacticalButton(win, "BtnFacilityAction", "執行操作",
                new Vector2(24f, -334f), new Vector2(360f, 46f), true, () => _facilityActionCallback?.Invoke());
            _facilityActionBtnText = _facilityActionBtn.GetComponentInChildren<Text>();

            CreateTacticalButton(win, "BtnFacilityDone", "關閉終端",
                new Vector2(476f, -334f), new Vector2(180f, 46f), false, () => HideModals(true));
        }

        #endregion

        #region Terminal & Selection Helpers

        private void SwitchTerminalTab(TerminalTab tab)
        {
            _activeTab = tab;
            foreach (var kvp in _tabContents)
            {
                if (kvp.Value != null) kvp.Value.SetActive(kvp.Key == tab);
            }

            foreach (var kvp in _tabButtonBgs)
            {
                bool active = kvp.Key == tab;
                kvp.Value.color = active ? GameConfig.TacticalCyan : GameConfig.PanelBg;
                if (_tabButtonTexts.TryGetValue(kvp.Key, out Text label) && label != null)
                {
                    label.color = active ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
                }
            }

            if (tab == TerminalTab.Settings) SyncSettingsUI();
            RefreshTerminalDynamicTexts(GameManager.Instance);
        }

        private void RefreshOperationsSelectors()
        {
            foreach (var kvp in _missionBtnBgs)
            {
                kvp.Value.color = kvp.Key == _selectedMission
                    ? new Color(0.14f, 0.44f, 0.44f, 0.95f)
                    : GameConfig.PanelBg;
            }
            foreach (var kvp in _diffBtnBgs)
            {
                kvp.Value.color = kvp.Key == _selectedDifficulty
                    ? new Color(0.14f, 0.44f, 0.44f, 0.95f)
                    : GameConfig.PanelBg;
            }
        }

        private void RefreshTerminalDynamicTexts(GameManager gm)
        {
            if (gm == null) return;

            if (_opsStatusText != null)
            {
                BattleSessionManager bs = gm.BattleSessionManager;
                if (bs != null && bs.IsActive)
                {
                    _opsStatusText.text = $"【作戰進行中】\n{bs.ObjectiveSummary}\n目前分數：{bs.CurrentScore}";
                }
                else
                {
                    BattleBestRecord rec = bs?.GetBestRecord(_selectedMission, _selectedDifficulty);
                    string bestInfo = rec != null
                        ? $"歷史最高分：{rec.bestScore}（最佳命中 {rec.bestAccuracy * 100f:0}%）"
                        : "尚無此模式通關紀錄";
                    _opsStatusText.text = $"目前模式：{_selectedMission} / {_selectedDifficulty}\n{bestInfo}\n\n提示：於 BORDER 基地內部啟動作戰時，系統將自動切換回三門市實戰場域。";
                }
            }

            TriggerArmory armory = gm.TriggerArmory;
            if (armory != null && _loadoutSummaryText != null)
            {
                LoadoutProfile profile = armory.CurrentProfile;
                _loadoutSummaryText.text = armory.GetInventorySummary();

                for (int i = 0; i < 4; i++)
                {
                    TriggerType mType = profile.mainSlots != null && i < profile.mainSlots.Length ? profile.mainSlots[i] : TriggerType.None;
                    TriggerType sType = profile.subSlots != null && i < profile.subSlots.Length ? profile.subSlots[i] : TriggerType.None;
                    UpdateSlotVisual(_termMainSlotBgs[i], _termMainSlotTexts[i], $"{i + 1} · {GameConfig.TriggerDisplayName(mType)}", profile.activeMain == i, profile.activeMain == i && profile.fireSide == TriggerSide.Main);
                    UpdateSlotVisual(_termSubSlotBgs[i], _termSubSlotTexts[i], $"{i + 5} · {GameConfig.TriggerDisplayName(sType)}", profile.activeSub == i, profile.activeSub == i && profile.fireSide == TriggerSide.Sub);
                }

                TriggerType activeFire = armory.SelectedFireTrigger;
                if (_loadoutWeaponStatsText != null)
                {
                    if (TriggerArmory.IsShootingTrigger(activeFire))
                    {
                        WeaponTuneConfig cfg = armory.GetWeaponConfig(activeFire);
                        _loadoutWeaponStatsText.text =
                            $"目前射擊觸發器：{GameConfig.TriggerDisplayName(activeFire)}（{(armory.FireSide == TriggerSide.Main ? "主側 MAIN" : "副側 SUB")}）\n" +
                            $"• 子彈分割數：{cfg.count} 彈　　• 發射模式：{(cfg.mode == FireMode.Volley ? "同時齊射 (Volley)" : "高速連射 (Burst)")}\n" +
                            $"• 單發威力：{cfg.damage:0.0}　　• 彈速：{cfg.speed:0.0} m/s　　• 有效射程：{cfg.range:0} m\n" +
                            $"• 預設彈道：{TrajectoryPlan.GetDisplayName(cfg.pathId)}";
                    }
                    else
                    {
                        _loadoutWeaponStatsText.text =
                            $"目前鎖定觸發器：{GameConfig.TriggerDisplayName(activeFire)}\n" +
                            "• 弧月 / 刀劍：左鍵三段連擊、長按蓄力破甲斬、右鍵護盾防禦與格擋。\n" +
                            "• 蚱蜢：按 Q 放置六角彈射跳板（三離子消耗極低，適合高速立體機動）。\n" +
                            "• 護盾：按住右鍵展開固定或集中護盾抵擋三離子兵射擊。";
                    }
                }
            }
        }

        private void SyncSettingsUI()
        {
            UserSettingsData s = GameManager.Instance?.Settings;
            if (s == null) return;

            _suppressSettingCallbacks = true;
            if (_sensSlider != null) _sensSlider.value = s.mouseSensitivity;
            if (_sensValueText != null) _sensValueText.text = s.mouseSensitivity.ToString("0.00");
            if (_perspectiveBtnText != null)
            {
                bool tp = GameManager.Instance?.CameraRig != null ? GameManager.Instance.CameraRig.ThirdPerson : s.thirdPerson;
                _perspectiveBtnText.text = tp ? "第三人稱 (Third Person)" : "第一人稱 (First Person)";
            }
            if (_outlineBtnText != null)
            {
                _outlineBtnText.text = s.animeOutlineEnabled ? "動漫描邊：開啟 (ON)" : "動漫描邊：關閉 (OFF)";
            }
            if (_outlineBtnBg != null)
            {
                _outlineBtnBg.color = s.animeOutlineEnabled ? GameConfig.TacticalCyan : GameConfig.PanelBg;
                if (_outlineBtnText != null)
                    _outlineBtnText.color = s.animeOutlineEnabled ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
            }
            if (_volSlider != null) _volSlider.value = s.masterVolume;
            if (_volValueText != null) _volValueText.text = $"{Mathf.RoundToInt(s.masterVolume * 100f)}%";
            if (_muteBtnText != null) _muteBtnText.text = s.muted ? "已靜音 (MUTED)" : "音效開啟 (ACTIVE)";
            _suppressSettingCallbacks = false;
        }

        private void RefreshElevatorFloorHighlight()
        {
            string activeId = GameManager.Instance != null ? GameManager.Instance.ActiveFloorId : "1F";
            if (string.IsNullOrEmpty(activeId) && HQWorldManager.Instance?.CurrentFloorMeta != null)
            {
                activeId = HQWorldManager.Instance.CurrentFloorMeta.id;
            }

            foreach (var kvp in _floorButtonBgs)
            {
                bool current = string.Equals(kvp.Key, activeId, StringComparison.OrdinalIgnoreCase);
                kvp.Value.color = current ? new Color(0.11f, 0.34f, 0.36f, 0.94f) : GameConfig.PanelBg;

                if (_floorBadgeBgs.TryGetValue(kvp.Key, out Image badgeBg) && badgeBg != null)
                {
                    badgeBg.color = current ? GameConfig.TacticalCyan : new Color(0.14f, 0.23f, 0.33f, 1f);
                }
                if (_floorBadgeTexts.TryGetValue(kvp.Key, out Text badgeTxt) && badgeTxt != null)
                {
                    badgeTxt.color = current ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.TacticalCyan;
                }
            }
        }

        private void HighlightDestinationCard(int index)
        {
            for (int i = 0; i < _destBackgrounds.Count; i++)
            {
                bool active = i == index;
                _destBackgrounds[i].color = active ? new Color(0.10f, 0.26f, 0.32f, 0.92f) : GameConfig.PanelBg;
                if (i < _destTopAccents.Count)
                {
                    _destTopAccents[i].color = active ? GameConfig.TacticalCyan : GameConfig.SteelBorder;
                }
            }
        }

        private static void ApplyAnimeOutlineSetting(bool enabled)
        {
            ScriptableRendererFeature[] features = Resources.FindObjectsOfTypeAll<ScriptableRendererFeature>();
            for (int i = 0; i < features.Length; i++)
            {
                ScriptableRendererFeature f = features[i];
                if (f == null) continue;
                if (f.GetType().FullName == "BorderFieldSystem.Rendering.BorderAnimeOutlineFeature")
                {
                    f.SetActive(enabled);
                    FieldInfo settingsField = f.GetType().GetField("settings", BindingFlags.Public | BindingFlags.Instance);
                    if (settingsField != null)
                    {
                        object settingsObj = settingsField.GetValue(f);
                        FieldInfo enabledField = settingsObj?.GetType().GetField("enabled", BindingFlags.Public | BindingFlags.Instance);
                        enabledField?.SetValue(settingsObj, enabled);
                    }
                }
            }
        }

        private static void UpdateSlotVisual(Image bg, Text label, string text, bool isSelectedSlot, bool isFireSide)
        {
            if (label != null)
            {
                label.text = text;
                label.color = isFireSide ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
            }
            if (bg != null)
            {
                bg.color = isFireSide
                    ? GameConfig.TacticalCyan
                    : (isSelectedSlot ? new Color(0.16f, 0.32f, 0.40f, 0.92f) : GameConfig.PanelBgDark);
            }
        }

        private static string ShortTriggerName(TriggerType type) => type switch
        {
            TriggerType.Asteroid => "小行星",
            TriggerType.Viper => "毒蛇",
            TriggerType.Hound => "獵犬",
            TriggerType.Meteor => "美特拉",
            TriggerType.Blade => "弧月",
            TriggerType.Shield => "護盾",
            TriggerType.Grasshopper => "蚱蜢",
            _ => "空槽"
        };

        #endregion

        #region uGUI Primitive Factory Helpers

        private GameObject CreateFullStretch(string name, Transform parent)
        {
            var go = new GameObject(name);
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            return go;
        }

        private GameObject CreateModalBackdrop(string name, Transform parent)
        {
            GameObject go = CreateFullStretch(name, parent);
            Image img = go.AddComponent<Image>();
            img.color = new Color(0.02f, 0.045f, 0.08f, 0.72f);
            return go;
        }

        private RectTransform CreateRect(string name, Transform parent, Vector2 anchorMin, Vector2 anchorMax, Vector2 pivot, Vector2 pos, Vector2 size)
        {
            var go = new GameObject(name);
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = anchorMin;
            rt.anchorMax = anchorMax;
            rt.pivot = pivot;
            rt.anchoredPosition = pos;
            rt.sizeDelta = size;
            return rt;
        }

        private RectTransform CreatePanel(string name, Transform parent, Vector2 anchorMin, Vector2 anchorMax, Vector2 pivot, Vector2 pos, Vector2 size, Color bgColor)
        {
            RectTransform rt = CreateRect(name, parent, anchorMin, anchorMax, pivot, pos, size);
            Image bg = rt.gameObject.AddComponent<Image>();
            bg.color = bgColor;
            AddSharpBorder(rt, GameConfig.SteelBorder, 1f);
            return rt;
        }

        private static void AddSharpBorder(RectTransform parent, Color color, float thickness)
        {
            CreateBorderEdge(parent, "BorderTop", new Vector2(0f, 1f), new Vector2(1f, 1f), new Vector2(0f, -thickness), Vector2.zero, color);
            CreateBorderEdge(parent, "BorderBottom", new Vector2(0f, 0f), new Vector2(1f, 0f), Vector2.zero, new Vector2(0f, thickness), color);
            CreateBorderEdge(parent, "BorderLeft", new Vector2(0f, 0f), new Vector2(0f, 1f), Vector2.zero, new Vector2(thickness, 0f), color);
            CreateBorderEdge(parent, "BorderRight", new Vector2(1f, 0f), new Vector2(1f, 1f), new Vector2(-thickness, 0f), Vector2.zero, color);
        }

        private static void CreateBorderEdge(RectTransform parent, string name, Vector2 min, Vector2 max, Vector2 offMin, Vector2 offMax, Color color)
        {
            var go = new GameObject(name);
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = min;
            rt.anchorMax = max;
            rt.offsetMin = offMin;
            rt.offsetMax = offMax;
            Image img = go.AddComponent<Image>();
            img.color = color;
            img.raycastTarget = false;
        }

        private static Image AddAccentBar(RectTransform parent, bool top, Color color, float thickness)
        {
            var go = new GameObject(top ? "TopAccent" : "BottomAccent");
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = top ? new Vector2(0f, 1f) : new Vector2(0f, 0f);
            rt.anchorMax = top ? new Vector2(1f, 1f) : new Vector2(1f, 0f);
            rt.offsetMin = top ? new Vector2(0f, -thickness) : Vector2.zero;
            rt.offsetMax = top ? Vector2.zero : new Vector2(0f, thickness);
            Image img = go.AddComponent<Image>();
            img.color = color;
            img.raycastTarget = false;
            return img;
        }

        private static Image AddLeftAccent(RectTransform parent, Color color, float thickness)
        {
            var go = new GameObject("LeftAccent");
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = new Vector2(0f, 0f);
            rt.anchorMax = new Vector2(0f, 1f);
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = new Vector2(thickness, 0f);
            Image img = go.AddComponent<Image>();
            img.color = color;
            img.raycastTarget = false;
            return img;
        }

        private Text CreateLabel(Transform parent, string content, int fontSize, FontStyle style, Color color, TextAnchor align, Vector2 pos, Vector2 size)
        {
            RectTransform rt = CreateRect("Label", parent,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f), pos, size);
            Text txt = rt.gameObject.AddComponent<Text>();
            txt.font = _uiFont;
            txt.text = content;
            txt.fontSize = fontSize;
            txt.fontStyle = style;
            txt.color = color;
            txt.alignment = align;
            txt.horizontalOverflow = HorizontalWrapMode.Wrap;
            txt.verticalOverflow = VerticalWrapMode.Truncate;
            txt.raycastTarget = false;
            return txt;
        }

        private Button CreateTacticalButton(Transform parent, string name, string label, Vector2 pos, Vector2 size, bool primaryCyan, Action onClick)
        {
            Color bgCol = primaryCyan ? GameConfig.TacticalCyan : GameConfig.PanelBg;
            Color txtCol = primaryCyan ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;

            RectTransform rt = CreatePanel(name, parent,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f), pos, size, bgCol);
            Image bg = rt.GetComponent<Image>();

            Button btn = rt.gameObject.AddComponent<Button>();
            btn.targetGraphic = bg;
            ColorBlock cb = btn.colors;
            cb.normalColor = Color.white;
            cb.highlightedColor = primaryCyan ? new Color(0.88f, 1f, 0.98f, 1f) : new Color(1.25f, 1.35f, 1.45f, 1f);
            cb.pressedColor = new Color(0.75f, 0.85f, 0.90f, 1f);
            btn.colors = cb;

            if (onClick != null)
            {
                btn.onClick.AddListener(() => onClick());
            }

            GameObject textGo = CreateFullStretch("Text", rt);
            Text txt = textGo.AddComponent<Text>();
            txt.font = _uiFont;
            txt.text = label;
            txt.fontSize = 15;
            txt.fontStyle = FontStyle.Bold;
            txt.color = txtCol;
            txt.alignment = TextAnchor.MiddleCenter;
            txt.raycastTarget = false;

            return btn;
        }

        private Slider CreateTacticalSlider(Transform parent, string name, Vector2 pos, Vector2 size, float min, float max, float value)
        {
            RectTransform rt = CreateRect(name, parent,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f), pos, size);

            // Track background
            GameObject bgGo = CreateFullStretch("Background", rt);
            bgGo.AddComponent<Image>().color = new Color(0.14f, 0.22f, 0.30f, 1f);

            // Fill area
            GameObject fillArea = CreateFullStretch("FillArea", rt);
            GameObject fillGo = CreateFullStretch("Fill", fillArea.transform);
            Image fillImg = fillGo.AddComponent<Image>();
            fillImg.color = GameConfig.TacticalCyan;

            // Handle slide area
            GameObject handleArea = CreateFullStretch("HandleSlideArea", rt);
            RectTransform handleRect = CreateRect("Handle", handleArea.transform,
                new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(0.5f, 0.5f),
                Vector2.zero, new Vector2(14f, size.y + 8f));
            Image handleImg = handleRect.gameObject.AddComponent<Image>();
            handleImg.color = GameConfig.ColdWhite;

            Slider slider = rt.gameObject.AddComponent<Slider>();
            slider.minValue = min;
            slider.maxValue = max;
            slider.value = value;
            slider.fillRect = fillGo.GetComponent<RectTransform>();
            slider.handleRect = handleRect;
            slider.targetGraphic = handleImg;
            return slider;
        }

        private static Image CreateCrosshairBar(RectTransform parent, string name, Vector2 pos, Vector2 size)
        {
            var go = new GameObject(name);
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = new Vector2(0.5f, 0.5f);
            rt.anchorMax = new Vector2(0.5f, 0.5f);
            rt.pivot = new Vector2(0.5f, 0.5f);
            rt.anchoredPosition = pos;
            rt.sizeDelta = size;
            Image img = go.AddComponent<Image>();
            img.color = GameConfig.ColdWhite;
            img.raycastTarget = false;
            return img;
        }

        private static bool WasKeyPressed(KeyCode key)
        {
            bool pressed = false;
#if ENABLE_LEGACY_INPUT_MANAGER
            pressed |= Input.GetKeyDown(key);
#endif
#if ENABLE_INPUT_SYSTEM
            Keyboard kb = Keyboard.current;
            if (kb != null)
            {
                pressed |= key switch
                {
                    KeyCode.Escape => kb.escapeKey.wasPressedThisFrame,
                    KeyCode.F2 => kb.f2Key.wasPressedThisFrame,
                    KeyCode.Tab => kb.tabKey.wasPressedThisFrame,
                    KeyCode.B => kb.bKey.wasPressedThisFrame,
                    _ => false
                };
            }
#endif
            return pressed;
        }

        #endregion
    }
}
