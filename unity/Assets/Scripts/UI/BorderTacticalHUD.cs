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
            Pause,
            Operations,
            Settings,
            Loadout,
            Trajectory,
            Guide
        }

        private enum SettingsCategory
        {
            Controls,
            Movement,
            Camera,
            Graphics,
            AudioUI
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
        private Text _soundBtnLabel;
        private Text _overviewDayLabel;
        private Text _overviewSoundLabel;
        private Text _fpsText;
        private float _fpsAccum;
        private int _fpsFrames;
        private Text _playerCtrlViewLabel;
        private Text _playerCtrlCrouchLabel;
        private BorderFiringMenuUI _firingMenuUI;
        private BorderTrajectoryLabUI _trajectoryLabUI;
        private GameObject _battleBanner;
        private Text _battleSummaryText;
        private Text _activeWeaponTitleText;
        private Text _activeWeaponDetailText;
        private Text _movementStateText;
        private Text _trionValueText;
        private Text _trionStateText;
        private readonly Image[] _trionSegments = new Image[TrionSegmentCount];
        private readonly CombatIcons _icons = new CombatIcons();
        private readonly RawImage[] _slotIcons = new RawImage[8];
        private readonly Outline[] _slotFrames = new Outline[8];
        private Slider _radiusSlider;
        private Text _radiusValue;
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
        private Text _loadoutProfileTitleText;
        private InputField _loadoutProfileNameInput;
        private readonly Image[] _termMainSlotBgs = new Image[4];
        private readonly Text[] _termMainSlotTexts = new Text[4];
        private readonly Text[] _termMainEquipTexts = new Text[4];
        private readonly Image[] _termSubSlotBgs = new Image[4];
        private readonly Text[] _termSubSlotTexts = new Text[4];
        private readonly Text[] _termSubEquipTexts = new Text[4];
        private Image _termMainSideBg;
        private Text _termMainSideText;
        private Image _termSubSideBg;
        private Text _termSubSideText;
        private TriggerType _tunedWeapon = TriggerType.Viper;
        private readonly Dictionary<TriggerType, Image> _tuneWeaponTabBgs = new Dictionary<TriggerType, Image>();
        private Text _tuneCountBtnText;
        private Text _tuneModeBtnText;
        private Text _tuneAssistBtnText;
        private Text _tuneRouteBtnText;
        private Text _tuneExtraBtnText;
        private Slider _tuneDmgSlider, _tuneSpdSlider, _tuneRngSlider, _tuneSpreadSlider, _tuneDelaySlider, _tuneBurstSlider;
        private Text _tuneDmgVal, _tuneSpdVal, _tuneRngVal, _tuneSpreadVal, _tuneDelayVal, _tuneBurstVal;
        private bool _suppressLoadoutCallbacks;

        // Settings Tab State
        private SettingsCategory _activeSettingsCat = SettingsCategory.Controls;
        private readonly Dictionary<SettingsCategory, Image> _settingsCatBtnBgs = new Dictionary<SettingsCategory, Image>();
        private readonly Dictionary<SettingsCategory, GameObject> _settingsCatPanels = new Dictionary<SettingsCategory, GameObject>();
        private Slider _sensSlider, _aimSensSlider;
        private Text _sensValueText, _aimSensValueText, _invertYBtnText;
        private Slider _walkSlider, _sprintSlider, _jumpSlider, _boostSlider;
        private Text _walkValText, _sprintValText, _jumpValText, _boostValText;
        private Slider _fovSlider, _camDistSlider;
        private Text _fovValText, _camDistValText, _perspectiveBtnText;
        private Text _outlineBtnText, _shadowsBtnText;
        private Image _outlineBtnBg, _shadowsBtnBg;
        private Slider _volSlider;
        private Text _volValueText, _muteBtnText, _minimapBtnText, _fpsBtnText;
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
            _icons.Dispose();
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

            if (_firingMenuUI != null)
            {
                _firingMenuUI.Tick(gm, _hudRoot != null && _hudRoot.activeSelf);
            }

            UpdateFpsReadout(gm);
        }

        private void UpdateFpsReadout(GameManager gm)
        {
            if (_fpsText == null) return;
            bool show = gm?.Settings != null && gm.Settings.showFps;
            if (_fpsText.gameObject.activeSelf != show) _fpsText.gameObject.SetActive(show);
            if (!show) return;

            _fpsAccum += Time.unscaledDeltaTime;
            _fpsFrames++;
            if (_fpsAccum >= 0.35f)
            {
                float fps = _fpsFrames / Mathf.Max(0.001f, _fpsAccum);
                _fpsText.text = $"FPS {Mathf.RoundToInt(fps)}";
                _fpsAccum = 0f;
                _fpsFrames = 0;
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
                    OpenTerminalTab(TerminalTab.Pause);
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

            if (gm != null)
            {
                string dayText = gm.IsDay ? "日間" : "夜間";
                if (_dayNightBtnLabel != null) _dayNightBtnLabel.text = dayText;
                if (_overviewDayLabel != null) _overviewDayLabel.text = $"☀ {dayText}";
                bool muted = gm.Settings != null && gm.Settings.muted;
                string sndText = muted ? "♫ 靜音" : "♫ 聲音";
                if (_soundBtnLabel != null) _soundBtnLabel.text = sndText;
                if (_overviewSoundLabel != null) _overviewSoundLabel.text = sndText;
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
                        if (shooting != null && shooting.HasPreparedCube(TriggerSide.Main) && shooting.HasPreparedCube(TriggerSide.Sub))
                            prepTag = " · FULL ATTACK";
                        string routeTag = fireTrig == TriggerType.Viper
                            ? $" · {TrajectoryPlan.GetViperRouteDisplayName(cfg)}"
                            : (fireTrig == TriggerType.Hound
                                ? $" · {TrajectoryPlan.GetHoundRouteDisplayName(cfg.houndRoute)} ({TrajectoryPlan.GetTrackingDisplayName(cfg.tracking)})"
                                : string.Empty);
                        bool fullAttack = TriggerArmory.IsShootingTrigger(armory.GetUsableTrigger(TriggerSide.Main))
                            && TriggerArmory.IsShootingTrigger(armory.GetUsableTrigger(TriggerSide.Sub));
                        string mode = fullAttack || cfg.mode == FireMode.Volley ? "齊射" : "分批";
                        _activeWeaponDetailText.text = $"分割 x{cfg.count} · {mode}{routeTag}{prepTag}";
                    }
                    else
                    {
                        _activeWeaponDetailText.text = fireTrig == TriggerType.Blade ? "左鍵 斬擊 · G 蓄力破甲 · H 旋空 22 m" : "戰術輔助觸發器";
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

                    UpdateSlotIcon(i, mType, mActive);
                    UpdateSlotIcon(i + 4, sType, sActive);
                    UpdateSlotVisual(_mainSlotBgs[i], _mainSlotLabels[i], $"{i + 1} {ShortTriggerName(mType)}", mActive, mFire);
                    UpdateSlotVisual(_subSlotBgs[i], _subSlotLabels[i], $"{i + 5} {ShortTriggerName(sType)}", sActive, sFire);
                }
            }

            // Movement state
            if (_movementStateText != null && gm.PlayerMotor != null)
            {
                _movementStateText.text = $"{gm.PlayerMotor.MovementStateLabel}   {gm.PlayerMotor.HorizontalSpeed:0.0} m/s";
            }
            if (_playerCtrlViewLabel != null && gm.CameraRig != null)
            {
                _playerCtrlViewLabel.text = gm.CameraRig.ThirdPerson ? "V · 第三人稱" : "V · 第一人稱";
            }
            if (_playerCtrlCrouchLabel != null && gm.PlayerMotor != null)
            {
                _playerCtrlCrouchLabel.text = gm.PlayerMotor.IsCrouched ? "C · 蹲下中" : "C · 蹲下";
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

            // Top-right Navigation Bar matching index.html <header><nav>
            RectTransform ovNav = CreateRect("OverviewTopNav", _overviewRoot.transform,
                new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(1f, 1f),
                new Vector2(-36f, -36f), new Vector2(730f, 42f));

            Button ovDayBtn = CreateTacticalButton(ovNav, "OvDay", "☀ 日間",
                new Vector2(0f, 0f), new Vector2(88f, 38f), false, () => GameManager.Instance?.ToggleDayNight());
            _overviewDayLabel = ovDayBtn.GetComponentInChildren<Text>();

            Button ovSndBtn = CreateTacticalButton(ovNav, "OvSound", "♫ 聲音",
                new Vector2(96f, 0f), new Vector2(88f, 38f), false, ToggleMuteQuick);
            _overviewSoundLabel = ovSndBtn.GetComponentInChildren<Text>();

            CreateTacticalButton(ovNav, "OvLoadout", "◇ 配裝",
                new Vector2(192f, 0f), new Vector2(96f, 38f), false, () => OpenTerminalTab(TerminalTab.Loadout));
            CreateTacticalButton(ovNav, "OvTraj", "» 彈道規劃",
                new Vector2(296f, 0f), new Vector2(114f, 38f), true, () => OpenTerminalTab(TerminalTab.Trajectory));
            CreateTacticalButton(ovNav, "OvGuide", "? 指南",
                new Vector2(418f, 0f), new Vector2(92f, 38f), false, () => OpenTerminalTab(TerminalTab.Guide));
            CreateTacticalButton(ovNav, "OvSettings", "⚙ 設定 F2",
                new Vector2(518f, 0f), new Vector2(102f, 38f), false, () => OpenTerminalTab(TerminalTab.Settings));
            CreateTacticalButton(ovNav, "OvMenu", "☰ 選單",
                new Vector2(628f, 0f), new Vector2(102f, 38f), false, () => OpenTerminalTab(TerminalTab.Pause));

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
                new Vector2(-24f, -20f), new Vector2(616f, 40f));

            CreateTacticalButton(topRight, "BtnOverview", "城市總覽",
                new Vector2(0f, 0f), new Vector2(92f, 38f), false, () =>
                {
                    if (HQWorldManager.Instance != null)
                        HQWorldManager.Instance.ReturnToCityOverview();
                    else
                        GameManager.Instance?.ReturnToOverview();
                });

            Button dayBtn = CreateTacticalButton(topRight, "BtnDayNight", "日間",
                new Vector2(98f, 0f), new Vector2(76f, 38f), false, () =>
                {
                    GameManager.Instance?.ToggleDayNight();
                });
            _dayNightBtnLabel = dayBtn.GetComponentInChildren<Text>();

            Button sndBtn = CreateTacticalButton(topRight, "BtnSound", "♫ 聲音",
                new Vector2(180f, 0f), new Vector2(84f, 38f), false, ToggleMuteQuick);
            _soundBtnLabel = sndBtn.GetComponentInChildren<Text>();

            CreateTacticalButton(topRight, "BtnTrajQuick", "» 彈道",
                new Vector2(270f, 0f), new Vector2(84f, 38f), false, () => OpenTerminalTab(TerminalTab.Trajectory));

            CreateTacticalButton(topRight, "BtnLoadoutQuick", "◇ 配裝",
                new Vector2(360f, 0f), new Vector2(80f, 38f), false, () => OpenTerminalTab(TerminalTab.Loadout));

            CreateTacticalButton(topRight, "BtnSettings", "⚙ F2",
                new Vector2(446f, 0f), new Vector2(76f, 38f), false, () =>
                {
                    OpenTerminalTab(TerminalTab.Settings);
                });

            CreateTacticalButton(topRight, "BtnMenu", "☰ Esc",
                new Vector2(528f, 0f), new Vector2(88f, 38f), false, () =>
                {
                    OpenTerminalTab(TerminalTab.Pause);
                });

            // Optional FPS badge below Location Bar
            RectTransform fpsRect = CreatePanel("FpsBadge", _hudRoot.transform,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(24f, -102f), new Vector2(104f, 26f), GameConfig.PanelBgDark);
            _fpsText = CreateLabel(fpsRect, "FPS 60", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleCenter, Vector2.zero, new Vector2(104f, 26f));
            fpsRect.gameObject.SetActive(false);

            // Bottom-Left Combat, Trion & 6-Part Body Integrity Panel
            RectTransform blPanel = CreatePanel("BottomLeftCombatPanel", _hudRoot.transform,
                new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(0f, 0f),
                new Vector2(24f, 24f), new Vector2(492f, 405f), GameConfig.PanelBg);
            AddLeftAccent(blPanel, GameConfig.TacticalCyan, 3f);

            // Active weapon & movement row
            _activeWeaponTitleText = CreateLabel(blPanel, "[MAIN] 小行星彈", 18, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(14f, -10f), new Vector2(250f, 24f));
            _movementStateText = CreateLabel(blPanel, "站立   0.0 m/s", 14, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperRight, new Vector2(270f, -12f), new Vector2(208f, 22f));
            _activeWeaponDetailText = CreateLabel(blPanel, "分割 x8 · 齊射", 13, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(14f, -34f), new Vector2(464f, 18f));

            // Quick weapon actions matching index.html .weapon-actions
            Button prepBtn = CreateTacticalButton(blPanel, "HudPrepCube", "E 生成／收起",
                new Vector2(14f, -56f), new Vector2(128f, 26f), false, () =>
                {
                    GameManager gm = GameManager.Instance;
                    if (gm?.ShootingSystem != null && gm.TriggerArmory != null)
                        gm.ShootingSystem.PrepareOrStowCube(gm.TriggerArmory.FireSide);
                });
            prepBtn.GetComponentInChildren<Text>().fontSize = 12;

            Button fireBtn = CreateTacticalButton(blPanel, "HudFireCube", "左鍵 發射",
                new Vector2(148f, -56f), new Vector2(96f, 26f), false, () => GameManager.Instance?.ShootingSystem?.FireActiveTrigger());
            fireBtn.GetComponentInChildren<Text>().fontSize = 12;

            Button loadBtn = CreateTacticalButton(blPanel, "HudOpenLoadout", "配裝 ↗",
                new Vector2(250f, -56f), new Vector2(108f, 26f), false, () => OpenTerminalTab(TerminalTab.Loadout));
            loadBtn.GetComponentInChildren<Text>().fontSize = 12;

            Button trajBtn = CreateTacticalButton(blPanel, "HudOpenTraj", "彈道規劃 ↗",
                new Vector2(364f, -56f), new Vector2(114f, 26f), true, () => OpenTerminalTab(TerminalTab.Trajectory));
            trajBtn.GetComponentInChildren<Text>().fontSize = 12;

            CreateLabel(blPanel, "SUB", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleCenter, new Vector2(14f, -87f), new Vector2(226f, 20f));
            CreateLabel(blPanel, "MAIN", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleCenter, new Vector2(250f, -87f), new Vector2(226f, 20f));
            for (int i = 0; i < 4; i++)
            {
                int slotIdx = i;
                Button mBtn = CreateTacticalButton(blPanel, $"MainSlot_{i}", $"{i + 1} ---",
                    new Vector2(250f, -110f - i * 32f), new Vector2(226f, 27f), false, () =>
                    {
                        GameManager.Instance?.TriggerArmory?.SelectSlot(TriggerSide.Main, slotIdx);
                    });
                _mainSlotButtons[i] = mBtn;
                _mainSlotBgs[i] = mBtn.GetComponent<Image>();
                _mainSlotLabels[i] = mBtn.GetComponentInChildren<Text>();
                _mainSlotLabels[i].fontSize = 12;

                Button sBtn = CreateTacticalButton(blPanel, $"SubSlot_{i}", $"{i + 5} ---",
                    new Vector2(14f, -110f - i * 32f), new Vector2(226f, 27f), false, () =>
                    {
                        GameManager.Instance?.TriggerArmory?.SelectSlot(TriggerSide.Sub, slotIdx);
                    });
                _subSlotButtons[i] = sBtn;
                _subSlotBgs[i] = sBtn.GetComponent<Image>();
                _subSlotLabels[i] = sBtn.GetComponentInChildren<Text>();
                _subSlotLabels[i].fontSize = 12;
                AddSlotIcon(mBtn, i);
                AddSlotIcon(sBtn, 4 + i);
            }

            // Segmented-Block Trion Reserve Bar
            CreateLabel(blPanel, "TRION RESERVE", 12, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(14f, -245f), new Vector2(128f, 18f));
            _trionStateText = CreateLabel(blPanel, "系統就緒", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperCenter, new Vector2(146f, -245f), new Vector2(190f, 18f));
            _trionValueText = CreateLabel(blPanel, "100.0 / 100", 13, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperRight, new Vector2(340f, -245f), new Vector2(138f, 18f));

            float segTotalW = 464f;
            float segGap = 3f;
            float segW = (segTotalW - segGap * (TrionSegmentCount - 1)) / TrionSegmentCount;
            for (int i = 0; i < TrionSegmentCount; i++)
            {
                RectTransform segRect = CreateRect($"TrionSeg_{i}", blPanel,
                    new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                    new Vector2(14f + i * (segW + segGap), -267f), new Vector2(segW, 18f));
                Image segImg = segRect.gameObject.AddComponent<Image>();
                segImg.color = GameConfig.TacticalCyan;
                _trionSegments[i] = segImg;
            }

            // 6-part Combat Body Integrity Grid
            CreateLabel(blPanel, "COMBAT BODY INTEGRITY // 戰鬥體耐久", 11, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(14f, -295f), new Vector2(464f, 16f));

            for (int i = 0; i < _bodyPartOrder.Length; i++)
            {
                int col = i % 2;
                int row = i / 2;
                float x = 14f + col * 236f;
                float y = -317f - row * 28f;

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

            // Bottom-Center Player Quick Controls matching index.html .player-controls
            RectTransform pCtrl = CreateRect("PlayerQuickControls", _hudRoot.transform,
                new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0.5f, 0f),
                new Vector2(0f, 24f), new Vector2(396f, 34f));

            Button viewBtn = CreateTacticalButton(pCtrl, "CtrlView", "V · 第三人稱",
                new Vector2(0f, 0f), new Vector2(126f, 32f), false, () =>
                {
                    GameManager gm = GameManager.Instance;
                    gm?.CameraRig?.TogglePerspective();
                    if (gm?.Settings != null && gm.CameraRig != null) gm.Settings.thirdPerson = gm.CameraRig.ThirdPerson;
                });
            _playerCtrlViewLabel = viewBtn.GetComponentInChildren<Text>();
            _playerCtrlViewLabel.fontSize = 12;

            Button crouchBtn = CreateTacticalButton(pCtrl, "CtrlCrouch", "C · 蹲下",
                new Vector2(134f, 0f), new Vector2(118f, 32f), false, () => ShowToast("按 C 鍵切換蹲下／站立"));
            _playerCtrlCrouchLabel = crouchBtn.GetComponentInChildren<Text>();
            _playerCtrlCrouchLabel.fontSize = 12;

            Button resetBtn = CreateTacticalButton(pCtrl, "CtrlReset", "R · 返回起點",
                new Vector2(260f, 0f), new Vector2(136f, 32f), false, () => GameManager.Instance?.RespawnPlayer());
            resetBtn.GetComponentInChildren<Text>().fontSize = 12;

            // Attach Right-Side Viper/Hound Firing Parameter Menu + Top-Right Tactical Minimap Radar
            _firingMenuUI = _hudRoot.AddComponent<BorderFiringMenuUI>();
            _firingMenuUI.Build(_hudRoot.GetComponent<RectTransform>(), _uiFont);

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

        private void ToggleMuteQuick()
        {
            GameManager gm = GameManager.Instance;
            if (gm?.Settings == null) return;
            gm.Settings.muted = !gm.Settings.muted;
            gm.ApplySettings();
            gm.SaveSettings();
            SyncModeVisibility();
            SyncSettingsUI();
            ShowToast(gm.Settings.muted ? "已靜音" : "音效已開啟");
        }

        private void BuildPersonalTerminalModal()
        {
            _terminalModal = CreateModalBackdrop("PersonalTerminalModal", _rootRect);
            RectTransform win = CreatePanel("TerminalWindow", _terminalModal.transform,
                new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f),
                Vector2.zero, new Vector2(980f, 668f), GameConfig.PanelBgDark);
            AddAccentBar(win, true, GameConfig.TacticalCyan, 3f);

            CreateLabel(win, "BORDER / PERSONAL TERMINAL", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(24f, -14f), new Vector2(640f, 18f));
            CreateLabel(win, "個人終端", 24, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(24f, -36f), new Vector2(640f, 32f));

            CreateTacticalButton(win, "BtnCloseTerminal", "× Esc",
                new Vector2(876f, -18f), new Vector2(80f, 38f), false, () => HideModals(true));

            // Left Vertical Sidebar matching index.html <nav class="console-nav">
            RectTransform sidebar = CreatePanel("TerminalSidebar", win,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(20f, -80f), new Vector2(186f, 566f), GameConfig.PanelBg);

            var tabDefs = new (TerminalTab tab, string label)[]
            {
                (TerminalTab.Pause, "◈  演習選單"),
                (TerminalTab.Operations, "◎  單人作戰"),
                (TerminalTab.Settings, "⚙  系統設定"),
                (TerminalTab.Loadout, "◇  觸發器配裝"),
                (TerminalTab.Trajectory, "»  彈道規劃"),
                (TerminalTab.Guide, "?  操作指南")
            };

            for (int i = 0; i < tabDefs.Length; i++)
            {
                TerminalTab tab = tabDefs[i].tab;
                Button btn = CreateTacticalButton(sidebar, $"Tab_{tab}", tabDefs[i].label,
                    new Vector2(10f, -14f - i * 54f), new Vector2(166f, 44f), false, () => SwitchTerminalTab(tab));
                _tabButtonBgs[tab] = btn.GetComponent<Image>();
                _tabButtonTexts[tab] = btn.GetComponentInChildren<Text>();
                _tabButtonTexts[tab].alignment = TextAnchor.MiddleLeft;
                _tabButtonTexts[tab].fontSize = 14;
                RectTransform txtRt = _tabButtonTexts[tab].rectTransform;
                txtRt.offsetMin = new Vector2(14f, 0f);
            }

            CreateLabel(sidebar, "單人演習\n選單開啟時暫停\n\nEsc 關閉 · F2 設定", 12, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.LowerLeft, new Vector2(14f, -464f), new Vector2(158f, 90f));

            // Right Content Container (736 x 566)
            RectTransform contentRoot = CreateRect("TabContentArea", win,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(222f, -80f), new Vector2(736f, 566f));

            BuildPauseTab(contentRoot);
            BuildOperationsTab(contentRoot);
            BuildSettingsTab(contentRoot);
            BuildLoadoutTab(contentRoot);
            BuildTrajectoryTab(contentRoot);
            BuildGuideTab(contentRoot);

            SwitchTerminalTab(TerminalTab.Pause);
        }

        private void BuildPauseTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Pause", parent);
            _tabContents[TerminalTab.Pause] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            CreateLabel(rect, "FIELD EXERCISE PAUSED", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(0f, -2f), new Vector2(500f, 18f));
            CreateLabel(rect, "準備下一次躍進。", 24, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(0f, -24f), new Vector2(500f, 32f));
            CreateLabel(rect, "調整配置、規劃毒蛇彈道，或回到三門市與 BORDER 總部繼續演習。", 13, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(0f, -58f), new Vector2(720f, 22f));

            RectTransform banner = CreatePanel("PauseBanner", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(0f, -92f), new Vector2(730f, 96f), GameConfig.PanelBg);
            AddLeftAccent(banner, GameConfig.TacticalCyan, 4f);
            CreateLabel(banner, "◈  MIKADO / MOBILITY & COMBAT TRAINING", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(18f, -14f), new Vector2(680f, 18f));
            CreateLabel(banner, "三門市單人戰鬥與基地探索演習", 20, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(18f, -36f), new Vector2(680f, 28f));
            CreateLabel(banner, "第三人稱／第一人稱 · 立方體射擊與自訂彈道 · 弧月近戰 · 蚱蜢機動 · BORDER 14 層總部", 13, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(18f, -66f), new Vector2(680f, 20f));

            CreateTacticalButton(rect, "BtnResumePlay", "繼續 / 回到場景 ↗",
                new Vector2(0f, -208f), new Vector2(358f, 52f), true, () => HideModals(true));

            CreateTacticalButton(rect, "BtnPauseMissions", "◎  單人作戰任務",
                new Vector2(372f, -208f), new Vector2(358f, 52f), false, () => SwitchTerminalTab(TerminalTab.Operations));

            CreateTacticalButton(rect, "BtnPauseRange", "開始 6 標靶射擊挑戰",
                new Vector2(0f, -274f), new Vector2(358f, 46f), false, () =>
                {
                    HideModals(resumeGameplay: false);
                    if (HQWorldManager.Instance != null) HQWorldManager.Instance.LaunchRangeChallengeFromAnywhere();
                    else GameManager.Instance?.BattleSessionManager?.StartRangeChallenge();
                });

            CreateTacticalButton(rect, "BtnPauseHQ", "探索 BORDER 14 層總部",
                new Vector2(372f, -274f), new Vector2(358f, 46f), false, () =>
                {
                    HideModals(resumeGameplay: false);
                    HQWorldManager.Instance?.EnterHQ("1F");
                });

            CreateTacticalButton(rect, "BtnPauseLoadout", "◇  觸發器自由配裝",
                new Vector2(0f, -334f), new Vector2(358f, 46f), false, () => SwitchTerminalTab(TerminalTab.Loadout));

            CreateTacticalButton(rect, "BtnPauseTraj", "»  彈道規劃實驗室",
                new Vector2(372f, -334f), new Vector2(358f, 46f), false, () => SwitchTerminalTab(TerminalTab.Trajectory));

            CreateTacticalButton(rect, "BtnPauseReset", "返回起點／重整戰鬥體",
                new Vector2(0f, -394f), new Vector2(358f, 46f), false, () =>
                {
                    HideModals(true);
                    GameManager.Instance?.RespawnPlayer();
                });

            CreateTacticalButton(rect, "BtnPauseOverview", "返回城市總覽",
                new Vector2(372f, -394f), new Vector2(358f, 46f), false, () =>
                {
                    HideModals(resumeGameplay: false);
                    if (HQWorldManager.Instance != null) HQWorldManager.Instance.ReturnToCityOverview();
                    else GameManager.Instance?.ReturnToOverview();
                });

            RectTransform noteBox = CreatePanel("PauseNote", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(0f, -456f), new Vector2(730f, 94f), GameConfig.PanelBg);
            CreateLabel(noteBox,
                "• 射擊挑戰：90 秒內擊破 6 座固定練習靶；單人作戰可選防衛波次、巡邏清剿及核心討伐。\n" +
                "• 毒蛇／獵犬在實戰畫面右側提供即時發射選單（] / 前進側鍵展開、[ / 返回側鍵退層、滾輪即時套用）。\n" +
                "• 在「彈道規劃」建立的自訂折線可直接套用至毒蛇（Viper），準備立方體時場景內亦會預覽彈道。",
                13, FontStyle.Normal, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(16f, -12f), new Vector2(698f, 74f));
        }

        private void BuildOperationsTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Operations", parent);
            _tabContents[TerminalTab.Operations] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            CreateLabel(rect, "SOLO / COMBAT OPERATIONS — 選擇作戰任務與難度", 13, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(0f, -4f), new Vector2(720f, 20f));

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
                    new Vector2(i * 246f, -32f), new Vector2(236f, 44f), false, () =>
                    {
                        _selectedMission = m;
                        RefreshOperationsSelectors();
                    });
                _missionBtnBgs[m] = btn.GetComponent<Image>();
            }

            CreateLabel(rect, "警戒難度（DIFFICULTY）", 13, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(0f, -90f), new Vector2(400f, 20f));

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
                    new Vector2(i * 246f, -116f), new Vector2(236f, 44f), false, () =>
                    {
                        _selectedDifficulty = d;
                        RefreshOperationsSelectors();
                    });
                _diffBtnBgs[d] = btn.GetComponent<Image>();
            }

            // Launch & Preset buttons
            CreateTacticalButton(rect, "BtnStartMission", "以目前配裝出擊 ↗",
                new Vector2(0f, -178f), new Vector2(358f, 50f), true, () =>
                {
                    HideModals(resumeGameplay: false);
                    if (HQWorldManager.Instance != null)
                        HQWorldManager.Instance.LaunchBattleFromAnywhere(_selectedMission, _selectedDifficulty);
                    else
                        GameManager.Instance?.BattleSessionManager?.StartBattle(_selectedMission, _selectedDifficulty);
                });

            CreateTacticalButton(rect, "BtnStartRangeOps", "啟動 6 標靶射擊挑戰",
                new Vector2(372f, -178f), new Vector2(358f, 50f), false, () =>
                {
                    HideModals(resumeGameplay: false);
                    if (HQWorldManager.Instance != null)
                        HQWorldManager.Instance.LaunchRangeChallengeFromAnywhere();
                    else
                        GameManager.Instance?.BattleSessionManager?.StartRangeChallenge();
                });

            CreateTacticalButton(rect, "BtnMeleeHybrid", "建立「近戰混合」配裝",
                new Vector2(0f, -242f), new Vector2(236f, 42f), false, () =>
                {
                    TriggerArmory arm = GameManager.Instance?.TriggerArmory;
                    if (arm != null && !arm.CreateMeleeHybridPreset())
                        ShowToast("配置已達 6 套上限，請先至配裝刪除一套");
                    RefreshTerminalDynamicTexts(GameManager.Instance);
                });

            CreateTacticalButton(rect, "BtnOpsLoadout", "前往自由配裝",
                new Vector2(246f, -242f), new Vector2(236f, 42f), false, () => SwitchTerminalTab(TerminalTab.Loadout));

            CreateTacticalButton(rect, "BtnOpsTraj", "前往彈道規劃",
                new Vector2(492f, -242f), new Vector2(238f, 42f), false, () => SwitchTerminalTab(TerminalTab.Trajectory));

            CreateTacticalButton(rect, "BtnAbortOps", "中止目前作戰",
                new Vector2(0f, -298f), new Vector2(236f, 40f), false, () =>
                {
                    GameManager.Instance?.BattleSessionManager?.AbortSession("已手動中止作戰");
                    HideModals(true);
                });

            CreateTacticalButton(rect, "BtnBailoutOps", "緊急脫離 (Bail Out)",
                new Vector2(246f, -298f), new Vector2(236f, 40f), false, () =>
                {
                    HideModals(true);
                    TriggerManualBailout();
                });

            CreateTacticalButton(rect, "BtnRespawnOps", "傳送回安全座標",
                new Vector2(492f, -298f), new Vector2(238f, 40f), false, () =>
                {
                    HideModals(true);
                    GameManager.Instance?.RespawnPlayer();
                });

            RectTransform statusBox = CreatePanel("OpsStatusBox", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(0f, -356f), new Vector2(730f, 192f), GameConfig.PanelBg);
            _opsStatusText = CreateLabel(statusBox, "目前狀態：待機中", 14, FontStyle.Normal, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(16f, -14f), new Vector2(698f, 166f));

            RefreshOperationsSelectors();
        }

        private void BuildLoadoutTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Loadout", parent);
            _tabContents[TerminalTab.Loadout] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            // Row 1: Profile Toolbar (6 Profiles: < Title > Name Input + Copy + Delete)
            CreateTacticalButton(rect, "KitPrev", "‹", new Vector2(0f, -2f), new Vector2(32f, 32f), false, () =>
            {
                TriggerArmory arm = GameManager.Instance?.TriggerArmory;
                if (arm == null || arm.Profiles.Count == 0) return;
                arm.SelectProfile((arm.ActiveProfileIndex - 1 + arm.Profiles.Count) % arm.Profiles.Count);
                RefreshTerminalDynamicTexts(GameManager.Instance);
            });

            RectTransform kitBox = CreatePanel("KitTitleBox", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(36f, -2f), new Vector2(174f, 32f), GameConfig.PanelBg);
            _loadoutProfileTitleText = CreateLabel(kitBox, "1/3 近戰混合標準", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleCenter, Vector2.zero, new Vector2(174f, 32f));

            CreateTacticalButton(rect, "KitNext", "›", new Vector2(214f, -2f), new Vector2(32f, 32f), false, () =>
            {
                TriggerArmory arm = GameManager.Instance?.TriggerArmory;
                if (arm == null || arm.Profiles.Count == 0) return;
                arm.SelectProfile((arm.ActiveProfileIndex + 1) % arm.Profiles.Count);
                RefreshTerminalDynamicTexts(GameManager.Instance);
            });

            _loadoutProfileNameInput = CreateTacticalInputField(rect, "KitNameInput", new Vector2(254f, -2f), new Vector2(198f, 32f));
            _loadoutProfileNameInput.characterLimit = 30;
            _loadoutProfileNameInput.onEndEdit.AddListener(txt =>
            {
                if (_suppressLoadoutCallbacks) return;
                GameManager.Instance?.TriggerArmory?.RenameCurrentProfile(txt);
                RefreshTerminalDynamicTexts(GameManager.Instance);
            });

            Button addKit = CreateTacticalButton(rect, "KitAdd", "＋ 複製配置", new Vector2(460f, -2f), new Vector2(130f, 32f), false, () =>
            {
                TriggerArmory arm = GameManager.Instance?.TriggerArmory;
                if (arm != null && !arm.AddProfile(null)) ShowToast("最多保存 6 套配置");
                RefreshTerminalDynamicTexts(GameManager.Instance);
            });
            addKit.GetComponentInChildren<Text>().fontSize = 12;

            Button delKit = CreateTacticalButton(rect, "KitDel", "刪除配置", new Vector2(598f, -2f), new Vector2(132f, 32f), false, () =>
            {
                TriggerArmory arm = GameManager.Instance?.TriggerArmory;
                if (arm != null && !arm.DeleteProfile(arm.ActiveProfileIndex)) ShowToast("至少須保留 1 套配置");
                RefreshTerminalDynamicTexts(GameManager.Instance);
            });
            delKit.GetComponentInChildren<Text>().fontSize = 12;

            // Row 2: Main 4 Slots (Left) & Sub 4 Slots (Right) — click key to activate, click trigger button to cycle equipment
            RectTransform mainCard = CreatePanel("MainSlotsCard", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(0f, -42f), new Vector2(360f, 184f), GameConfig.PanelBg);
            CreateLabel(mainCard, "主側 MAIN (1–4) · 點右側切換裝備", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(10f, -8f), new Vector2(340f, 18f));

            RectTransform subCard = CreatePanel("SubSlotsCard", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(370f, -42f), new Vector2(360f, 184f), GameConfig.PanelBg);
            CreateLabel(subCard, "副側 SUB (5–8) · 點右側切換裝備", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(10f, -8f), new Vector2(340f, 18f));

            for (int i = 0; i < 4; i++)
            {
                int slotIdx = i;
                float ry = -30f - i * 30f;

                Button mAct = CreateTacticalButton(mainCard, $"TermMainAct_{i}", $"{i + 1}",
                    new Vector2(10f, ry), new Vector2(46f, 26f), false, () =>
                    {
                        GameManager.Instance?.TriggerArmory?.SelectSlot(TriggerSide.Main, slotIdx);
                        RefreshTerminalDynamicTexts(GameManager.Instance);
                    });
                _termMainSlotBgs[i] = mAct.GetComponent<Image>();
                _termMainSlotTexts[i] = mAct.GetComponentInChildren<Text>();
                _termMainSlotTexts[i].fontSize = 12;

                Button mEq = CreateTacticalButton(mainCard, $"TermMainEq_{i}", "小行星彈 ▾",
                    new Vector2(62f, ry), new Vector2(288f, 26f), false, () => CycleSlotTrigger(TriggerSide.Main, slotIdx));
                _termMainEquipTexts[i] = mEq.GetComponentInChildren<Text>();
                _termMainEquipTexts[i].fontSize = 12;

                Button sAct = CreateTacticalButton(subCard, $"TermSubAct_{i}", $"{i + 5}",
                    new Vector2(10f, ry), new Vector2(46f, 26f), false, () =>
                    {
                        GameManager.Instance?.TriggerArmory?.SelectSlot(TriggerSide.Sub, slotIdx);
                        RefreshTerminalDynamicTexts(GameManager.Instance);
                    });
                _termSubSlotBgs[i] = sAct.GetComponent<Image>();
                _termSubSlotTexts[i] = sAct.GetComponentInChildren<Text>();
                _termSubSlotTexts[i].fontSize = 12;

                Button sEq = CreateTacticalButton(subCard, $"TermSubEq_{i}", "蚱蜢 ▾",
                    new Vector2(62f, ry), new Vector2(288f, 26f), false, () => CycleSlotTrigger(TriggerSide.Sub, slotIdx));
                _termSubEquipTexts[i] = sEq.GetComponentInChildren<Text>();
                _termSubEquipTexts[i].fontSize = 12;
            }

            Button mainSideBtn = CreateTacticalButton(mainCard, "SetMainFire", "● 目前射擊側",
                new Vector2(10f, -152f), new Vector2(340f, 26f), true, () =>
                {
                    GameManager.Instance?.TriggerArmory?.SetFireSide(TriggerSide.Main);
                    RefreshTerminalDynamicTexts(GameManager.Instance);
                });
            _termMainSideBg = mainSideBtn.GetComponent<Image>();
            _termMainSideText = mainSideBtn.GetComponentInChildren<Text>();
            _termMainSideText.fontSize = 12;

            Button subSideBtn = CreateTacticalButton(subCard, "SetSubFire", "設為射擊側",
                new Vector2(10f, -152f), new Vector2(340f, 26f), false, () =>
                {
                    GameManager.Instance?.TriggerArmory?.SetFireSide(TriggerSide.Sub);
                    RefreshTerminalDynamicTexts(GameManager.Instance);
                });
            _termSubSideBg = subSideBtn.GetComponent<Image>();
            _termSubSideText = subSideBtn.GetComponentInChildren<Text>();
            _termSubSideText.fontSize = 12;

            // Row 3: Weapon Parameter Tuning Panel (Asteroid / Viper / Hound / Meteor)
            RectTransform tuneCard = CreatePanel("WeaponTuneCard", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(0f, -234f), new Vector2(730f, 322f), GameConfig.PanelBg);

            CreateLabel(tuneCard, "彈種參數調校（每批發射固定 1 三離子 · 即時保存）", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(12f, -8f), new Vector2(400f, 18f));

            TriggerType[] shootTypes = { TriggerType.Asteroid, TriggerType.Viper, TriggerType.Hound, TriggerType.Meteor };
            for (int i = 0; i < shootTypes.Length; i++)
            {
                TriggerType wt = shootTypes[i];
                Button wb = CreateTacticalButton(tuneCard, $"TuneTab_{wt}", ShortTriggerName(wt),
                    new Vector2(406f + i * 79f, -6f), new Vector2(74f, 24f), false, () =>
                    {
                        _tunedWeapon = wt;
                        RefreshTerminalDynamicTexts(GameManager.Instance);
                    });
                _tuneWeaponTabBgs[wt] = wb.GetComponent<Image>();
                wb.GetComponentInChildren<Text>().fontSize = 12;
            }

            // Quick toggles row: Split Count | Fire Mode | Aim Assist | Route / Hound | Trajectory Lab shortcut
            Button cntBtn = CreateTacticalButton(tuneCard, "TuneCount", "分割：8 發",
                new Vector2(12f, -38f), new Vector2(130f, 30f), false, () => ModifyTunedWeapon(c => c.count = TriggerArmory.NextSplitCount(c.count)));
            _tuneCountBtnText = cntBtn.GetComponentInChildren<Text>();
            _tuneCountBtnText.fontSize = 12;

            Button modeBtn = CreateTacticalButton(tuneCard, "TuneMode", "方式：齊射",
                new Vector2(148f, -38f), new Vector2(136f, 30f), false, () => ModifyTunedWeapon(c => c.mode = c.mode == FireMode.Volley ? FireMode.Burst : FireMode.Volley));
            _tuneModeBtnText = modeBtn.GetComponentInChildren<Text>();
            _tuneModeBtnText.fontSize = 12;

            Button assistBtn = CreateTacticalButton(tuneCard, "TuneAssist", "瞄準：手動",
                new Vector2(290f, -38f), new Vector2(136f, 30f), false, () => ModifyTunedWeapon(c => c.assistAim = !c.assistAim));
            _tuneAssistBtnText = assistBtn.GetComponentInChildren<Text>();
            _tuneAssistBtnText.fontSize = 12;

            Button routeBtn = CreateTacticalButton(tuneCard, "TuneRoute", "路線：繞右",
                new Vector2(432f, -38f), new Vector2(166f, 30f), false, CycleTunedWeaponRoute);
            _tuneRouteBtnText = routeBtn.GetComponentInChildren<Text>();
            _tuneRouteBtnText.fontSize = 12;

            Button extraBtn = CreateTacticalButton(tuneCard, "TuneExtra", "» 編輯彈道",
                new Vector2(604f, -38f), new Vector2(114f, 30f), true, HandleTunedExtraAction);
            _tuneExtraBtnText = extraBtn.GetComponentInChildren<Text>();
            _tuneExtraBtnText.fontSize = 12;

            // 6 Numeric Sliders in 2 columns x 3 rows
            (_tuneDmgSlider, _tuneDmgVal) = CreateTuneSliderRow(tuneCard, "每發傷害", 12f, -84f, 2f, 60f, 14f, v => ModifyTunedWeapon(c => c.damage = Mathf.Round(v)));
            (_tuneSpdSlider, _tuneSpdVal) = CreateTuneSliderRow(tuneCard, "子彈速度", 370f, -84f, 15f, 180f, 110f, v => ModifyTunedWeapon(c => { c.speed = Mathf.Round(v); c.customSpeed = c.speed; c.speedPreset = "custom"; }));
            (_tuneRngSlider, _tuneRngVal) = CreateTuneSliderRow(tuneCard, "有效射程", 12f, -140f, 40f, 400f, 220f, v => ModifyTunedWeapon(c => c.range = Mathf.Round(v)));
            (_tuneSpreadSlider, _tuneSpreadVal) = CreateTuneSliderRow(tuneCard, "散射角度", 370f, -140f, 0f, 12f, 2f, v => ModifyTunedWeapon(c => c.spreadDeg = Mathf.Round(v * 10f) * 0.1f));
            (_tuneDelaySlider, _tuneDelayVal) = CreateTuneSliderRow(tuneCard, "釋放延遲", 12f, -196f, 0f, 2f, 0f, v => ModifyTunedWeapon(c => c.delay = Mathf.Round(v * 20f) * 0.05f));
            (_tuneBurstSlider, _tuneBurstVal) = CreateTuneSliderRow(tuneCard, "分批間隔", 370f, -196f, 0.03f, 0.35f, 0.07f, v => ModifyTunedWeapon(c => c.burstInterval = Mathf.Round(v * 100f) * 0.01f));

            (_radiusSlider, _radiusValue) = CreateTuneSliderRow(tuneCard, "展開擴散度", 12f, -252f, 0.25f, 3.5f, 1.8f,
                v => ModifyTunedWeapon(c => c.spreadRadius = Mathf.Round(v * 20f) * 0.05f));
            CreateLabel(tuneCard, "展開擴散度控制方塊間距，散射角度控制彈著範圍。雙側同時選用射擊觸發器可同步開火。",
                12, FontStyle.Normal, GameConfig.MutedSteel, TextAnchor.UpperLeft, new Vector2(370f, -252f), new Vector2(346f, 54f));
        }

        private void BuildTrajectoryTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Trajectory", parent);
            _tabContents[TerminalTab.Trajectory] = go;
            _trajectoryLabUI = go.AddComponent<BorderTrajectoryLabUI>();
            _trajectoryLabUI.Build(go.GetComponent<RectTransform>(), _uiFont, _whiteSprite, ShowToast);
        }

        private void BuildSettingsTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Settings", parent);
            _tabContents[TerminalTab.Settings] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            CreateLabel(rect, "SYSTEM CONFIGURATION // 系統設定（調整即時生效）", 13, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(0f, -2f), new Vector2(560f, 20f));

            // 5 Sub-category tabs matching src/game-ui.js
            var cats = new (SettingsCategory cat, string label)[]
            {
                (SettingsCategory.Controls, "操作"),
                (SettingsCategory.Movement, "移動"),
                (SettingsCategory.Camera, "鏡頭"),
                (SettingsCategory.Graphics, "畫質"),
                (SettingsCategory.AudioUI, "聲音與介面")
            };

            for (int i = 0; i < cats.Length; i++)
            {
                SettingsCategory c = cats[i].cat;
                Button b = CreateTacticalButton(rect, $"SetCat_{c}", cats[i].label,
                    new Vector2(i * 147f, -28f), new Vector2(140f, 34f), false, () => SwitchSettingsCategory(c));
                _settingsCatBtnBgs[c] = b.GetComponent<Image>();
                b.GetComponentInChildren<Text>().fontSize = 13;
            }

            RectTransform bodyRoot = CreatePanel("SettingsBody", rect,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(0f, -72f), new Vector2(730f, 418f), GameConfig.PanelBg);

            // 1. Controls Panel
            RectTransform ctrlP = CreateSettingsSubPanel(bodyRoot, SettingsCategory.Controls);
            (_sensSlider, _sensValueText) = CreateSettingSliderRow(ctrlP, "滑鼠靈敏度", -24f, 0.2f, 3.0f, 1.0f, v =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.mouseSensitivity = v;
                _sensValueText.text = $"{v:0.00}×";
            });
            (_aimSensSlider, _aimSensValueText) = CreateSettingSliderRow(ctrlP, "瞄準靈敏度倍率", -88f, 0.2f, 1.5f, 0.55f, v =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.aimSensitivity = v;
                _aimSensValueText.text = $"{v:0.00}×";
            });
            CreateLabel(ctrlP, "反轉垂直視角（Invert Y）", 14, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(20f, -152f), new Vector2(240f, 36f));
            Button invBtn = CreateTacticalButton(ctrlP, "BtnInvertY", "關閉 (OFF)", new Vector2(276f, -152f), new Vector2(420f, 36f), false, () =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.invertY = !GameManager.Instance.Settings.invertY;
                SyncSettingsUI();
            });
            _invertYBtnText = invBtn.GetComponentInChildren<Text>();

            // 2. Movement Panel
            RectTransform moveP = CreateSettingsSubPanel(bodyRoot, SettingsCategory.Movement);
            (_walkSlider, _walkValText) = CreateSettingSliderRow(moveP, "一般移動速度", -24f, 2f, 12f, GameConfig.WalkSpeed, v =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.walkSpeed = v;
                _walkValText.text = $"{v:0.1} m/s";
            });
            (_sprintSlider, _sprintValText) = CreateSettingSliderRow(moveP, "衝刺速度", -88f, 6f, 24f, GameConfig.SprintSpeed, v =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.sprintSpeed = v;
                _sprintValText.text = $"{v:0.1} m/s";
            });
            (_jumpSlider, _jumpValText) = CreateSettingSliderRow(moveP, "起跳速度", -152f, 4f, 16f, GameConfig.JumpSpeed, v =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.jumpSpeed = v;
                _jumpValText.text = $"{v:0.1} m/s";
            });
            (_boostSlider, _boostValText) = CreateSettingSliderRow(moveP, "蚱蜢水平彈射速度", -216f, 18f, 65f, GameConfig.GrasshopperBoostSpeed, v =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.boostSpeed = v;
                _boostValText.text = $"{v:0.1} m/s";
            });

            // 3. Camera Panel
            RectTransform camP = CreateSettingsSubPanel(bodyRoot, SettingsCategory.Camera);
            CreateLabel(camP, "預設視角（Perspective）", 14, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(20f, -24f), new Vector2(240f, 36f));
            Button perspBtn = CreateTacticalButton(camP, "BtnPerspective", "第三人稱 (Third Person)",
                new Vector2(276f, -24f), new Vector2(420f, 36f), false, () =>
                {
                    GameManager gm = GameManager.Instance;
                    if (gm?.CameraRig != null)
                    {
                        gm.CameraRig.TogglePerspective();
                        if (gm.Settings != null) gm.Settings.thirdPerson = gm.CameraRig.ThirdPerson;
                    }
                    else if (gm?.Settings != null) gm.Settings.thirdPerson = !gm.Settings.thirdPerson;
                    SyncSettingsUI();
                });
            _perspectiveBtnText = perspBtn.GetComponentInChildren<Text>();

            (_fovSlider, _fovValText) = CreateSettingSliderRow(camP, "視野角度 (FOV)", -92f, 45f, 95f, 60f, v =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.cameraFov = Mathf.Round(v);
                _fovValText.text = $"{Mathf.RoundToInt(v)}°";
            });
            (_camDistSlider, _camDistValText) = CreateSettingSliderRow(camP, "第三人稱距離", -156f, 2.2f, 9.0f, 4.2f, v =>
            {
                if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.cameraDistance = v;
                GameManager.Instance?.CameraRig?.SetDistance(v);
                _camDistValText.text = $"{v:0.1} m";
            });

            // 4. Graphics Panel
            RectTransform gfxP = CreateSettingsSubPanel(bodyRoot, SettingsCategory.Graphics);
            CreateLabel(gfxP, "動漫描邊（Anime Cel Outline）", 14, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(20f, -28f), new Vector2(240f, 38f));
            Button outlineBtn = CreateTacticalButton(gfxP, "BtnAnimeOutline", "已開啟 (ON)",
                new Vector2(276f, -28f), new Vector2(420f, 38f), true, () =>
                {
                    GameManager gm = GameManager.Instance;
                    bool next = gm?.Settings == null || !gm.Settings.animeOutlineEnabled;
                    if (gm?.Settings != null) gm.Settings.animeOutlineEnabled = next;
                    ApplyAnimeOutlineSetting(next);
                    SyncSettingsUI();
                });
            _outlineBtnBg = outlineBtn.GetComponent<Image>();
            _outlineBtnText = outlineBtn.GetComponentInChildren<Text>();

            CreateLabel(gfxP, "場景即時陰影（Shadows）", 14, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(20f, -92f), new Vector2(240f, 38f));
            Button shadBtn = CreateTacticalButton(gfxP, "BtnShadows", "已開啟 (ON)",
                new Vector2(276f, -92f), new Vector2(420f, 38f), true, () =>
                {
                    GameManager gm = GameManager.Instance;
                    bool next = gm?.Settings == null || !gm.Settings.shadowsEnabled;
                    if (gm?.Settings != null) gm.Settings.shadowsEnabled = next;
                    ApplyShadowsSetting(next);
                    SyncSettingsUI();
                });
            _shadowsBtnBg = shadBtn.GetComponent<Image>();
            _shadowsBtnText = shadBtn.GetComponentInChildren<Text>();

            // 5. Audio & UI Panel
            RectTransform audP = CreateSettingsSubPanel(bodyRoot, SettingsCategory.AudioUI);
            (_volSlider, _volValueText) = CreateSettingSliderRow(audP, "主音量（Master Volume）", -22f, 0f, 1f, 0.7f, v =>
            {
                if (GameManager.Instance?.Settings != null)
                {
                    GameManager.Instance.Settings.masterVolume = v;
                    GameManager.Instance.ApplySettings();
                }
                _volValueText.text = $"{Mathf.RoundToInt(v * 100f)}%";
            });

            CreateLabel(audP, "全部靜音（Mute）", 14, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(20f, -86f), new Vector2(240f, 36f));
            Button muteBtn = CreateTacticalButton(audP, "BtnMute", "音效開啟",
                new Vector2(276f, -86f), new Vector2(240f, 36f), false, ToggleMuteQuick);
            _muteBtnText = muteBtn.GetComponentInChildren<Text>();

            CreateTacticalButton(audP, "BtnTestAudio", "▷ 試聽技能音效",
                new Vector2(526f, -86f), new Vector2(170f, 36f), true, () => BorderAudioSystem.Instance?.PlayLaunch());

            CreateLabel(audP, "顯示區域雷達（Minimap）", 14, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(20f, -148f), new Vector2(240f, 36f));
            Button mmBtn = CreateTacticalButton(audP, "BtnShowMinimap", "開啟 (ON)",
                new Vector2(276f, -148f), new Vector2(420f, 36f), false, () =>
                {
                    if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.showMinimap = !GameManager.Instance.Settings.showMinimap;
                    SyncSettingsUI();
                });
            _minimapBtnText = mmBtn.GetComponentInChildren<Text>();

            CreateLabel(audP, "顯示 FPS 計數器", 14, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(20f, -208f), new Vector2(240f, 36f));
            Button fpsBtn = CreateTacticalButton(audP, "BtnShowFps", "關閉 (OFF)",
                new Vector2(276f, -208f), new Vector2(420f, 36f), false, () =>
                {
                    if (GameManager.Instance?.Settings != null) GameManager.Instance.Settings.showFps = !GameManager.Instance.Settings.showFps;
                    SyncSettingsUI();
                });
            _fpsBtnText = fpsBtn.GetComponentInChildren<Text>();

            // Footer Save + Reset Defaults
            CreateTacticalButton(rect, "BtnSaveSettings", "儲存系統設定（Save Settings）",
                new Vector2(0f, -504f), new Vector2(478f, 48f), true, () =>
                {
                    GameManager.Instance?.SaveSettings();
                    ShowToast("系統設定已儲存");
                });

            CreateTacticalButton(rect, "BtnResetSettings", "↺ 恢復預設設定",
                new Vector2(490f, -504f), new Vector2(240f, 48f), false, () =>
                {
                    GameManager gm = GameManager.Instance;
                    if (gm == null) return;
                    var def = new UserSettingsData();
                    UserSettingsData cur = gm.Settings;
                    cur.walkSpeed = def.walkSpeed;
                    cur.sprintSpeed = def.sprintSpeed;
                    cur.jumpSpeed = def.jumpSpeed;
                    cur.boostSpeed = def.boostSpeed;
                    cur.mouseSensitivity = def.mouseSensitivity;
                    cur.aimSensitivity = def.aimSensitivity;
                    cur.invertY = def.invertY;
                    cur.thirdPerson = def.thirdPerson;
                    cur.cameraDistance = def.cameraDistance;
                    cur.cameraFov = def.cameraFov;
                    cur.animeOutlineEnabled = def.animeOutlineEnabled;
                    cur.shadowsEnabled = def.shadowsEnabled;
                    cur.showMinimap = def.showMinimap;
                    cur.showFps = def.showFps;
                    cur.masterVolume = def.masterVolume;
                    cur.muted = def.muted;
                    gm.SaveSettings();
                    ApplyAnimeOutlineSetting(cur.animeOutlineEnabled);
                    ApplyShadowsSetting(cur.shadowsEnabled);
                    SyncSettingsUI();
                    ShowToast("已恢復預設設定");
                });

            SwitchSettingsCategory(SettingsCategory.Controls);
        }

        private void BuildGuideTab(RectTransform parent)
        {
            GameObject go = CreateFullStretch("Tab_Guide", parent);
            _tabContents[TerminalTab.Guide] = go;
            RectTransform rect = go.GetComponent<RectTransform>();

            string[][] bindings =
            {
                new[] { "W / A / S / D", "角色平面移動（含屋頂與 BORDER 14 層總部）" },
                new[] { "Shift / Space / C", "高速衝刺 / 跳躍 / 蹲伏切換" },
                new[] { "E / 右鍵 / 左鍵", "展開／收起 · 分割 1／8／27／64 · 雙側射擊觸發器同步發射" },
                new[] { "左鍵 / G / H / Alt", "輕斬 / 蓄力重擊 / 旋空 22 m / 方向閃避" },
                new[] { "滑鼠右鍵 / X", "單盾可同步射擊 · 雙盾按 X 或單盾按 Shift + X 展開全周盾" },
                new[] { "] / [ / 滾輪", "毒蛇／獵犬右側專屬發射選單（] 進層、[ 退層、滾輪即時套用）" },
                new[] { "滑鼠中鍵 / T", "精準瞄準縮放 / T 鍵循環鎖定附近三離子兵目標" },
                new[] { "數字鍵 1–4 / 5–8 / Z", "切換主槽（Main）與副槽（Sub） / Z 鍵切換主副射擊側" },
                new[] { "Q 點按／長按", "點按即跳、空中貼牆蹬踏，地面長按放開精準放置" },
                new[] { "F", "進出 BORDER 總部、電梯 14 層選層、終端互動與就座" },
                new[] { "V / R / B", "切換第一／第三人稱 / 返回起點重整 / 作戰中緊急脫離" },
                new[] { "Tab / Esc / F2", "釋放或鎖定滑鼠游標 / 開啟個人終端 / 開啟系統設定" }
            };

            for (int i = 0; i < bindings.Length; i++)
            {
                float y = -4f - i * 44f;
                RectTransform row = CreatePanel($"GuideRow_{i}", rect,
                    new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                    new Vector2(0f, y), new Vector2(730f, 38f),
                    i % 2 == 0 ? GameConfig.PanelBg : new Color(0.08f, 0.13f, 0.20f, 0.72f));

                CreateLabel(row, bindings[i][0], 13, FontStyle.Bold, GameConfig.TacticalCyan,
                    TextAnchor.MiddleLeft, new Vector2(14f, -2f), new Vector2(194f, 34f));
                CreateLabel(row, bindings[i][1], 13, FontStyle.Normal, GameConfig.ColdWhite,
                    TextAnchor.MiddleLeft, new Vector2(214f, -2f), new Vector2(506f, 34f));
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
                kvp.Value.color = active ? GameConfig.TacticalCyan : GameConfig.PanelBgDark;
                if (_tabButtonTexts.TryGetValue(kvp.Key, out Text label) && label != null)
                {
                    label.color = active ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
                }
            }

            if (tab == TerminalTab.Settings) SyncSettingsUI();
            if (tab == TerminalTab.Trajectory && _trajectoryLabUI != null) _trajectoryLabUI.RefreshAll();
            RefreshTerminalDynamicTexts(GameManager.Instance);
        }

        private void SwitchSettingsCategory(SettingsCategory cat)
        {
            _activeSettingsCat = cat;
            foreach (var kvp in _settingsCatPanels)
            {
                if (kvp.Value != null) kvp.Value.SetActive(kvp.Key == cat);
            }
            foreach (var kvp in _settingsCatBtnBgs)
            {
                bool active = kvp.Key == cat;
                kvp.Value.color = active ? GameConfig.TacticalCyan : GameConfig.PanelBg;
                Text t = kvp.Value.GetComponentInChildren<Text>();
                if (t != null) t.color = active ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
            }
            SyncSettingsUI();
        }

        private RectTransform CreateSettingsSubPanel(RectTransform parent, SettingsCategory cat)
        {
            GameObject go = CreateFullStretch($"SetSub_{cat}", parent);
            _settingsCatPanels[cat] = go;
            return go.GetComponent<RectTransform>();
        }

        private (Slider, Text) CreateSettingSliderRow(RectTransform parent, string label, float y, float min, float max, float defVal, Action<float> onChanged)
        {
            CreateLabel(parent, label, 14, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(20f, y), new Vector2(220f, 32f));
            Slider sl = CreateTacticalSlider(parent, $"Sl_{label}", new Vector2(250f, y - 6f), new Vector2(346f, 20f), min, max, defVal);
            Text valTxt = CreateLabel(parent, $"{defVal:0.00}", 14, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleRight, new Vector2(604f, y), new Vector2(96f, 32f));
            sl.onValueChanged.AddListener(v =>
            {
                if (_suppressSettingCallbacks) return;
                onChanged?.Invoke(v);
            });
            return (sl, valTxt);
        }

        private (Slider, Text) CreateTuneSliderRow(RectTransform parent, string label, float x, float y, float min, float max, float defVal, Action<float> onChanged)
        {
            CreateLabel(parent, label, 12, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(x, y), new Vector2(180f, 18f));
            Text valTxt = CreateLabel(parent, $"{defVal:0}", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperRight, new Vector2(x + 216f, y), new Vector2(130f, 18f));
            Slider sl = CreateTacticalSlider(parent, $"TuneSl_{label}", new Vector2(x, y - 22f), new Vector2(346f, 18f), min, max, defVal);
            sl.onValueChanged.AddListener(v =>
            {
                if (_suppressLoadoutCallbacks) return;
                onChanged?.Invoke(v);
                RefreshTerminalDynamicTexts(GameManager.Instance);
            });
            return (sl, valTxt);
        }

        private InputField CreateTacticalInputField(Transform parent, string name, Vector2 pos, Vector2 size)
        {
            RectTransform rt = CreatePanel(name, parent,
                new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f), pos, size, GameConfig.PanelBgDark);
            InputField field = rt.gameObject.AddComponent<InputField>();
            var textGo = new GameObject("Text");
            RectTransform tRt = textGo.AddComponent<RectTransform>();
            tRt.SetParent(rt, false);
            tRt.anchorMin = Vector2.zero;
            tRt.anchorMax = Vector2.one;
            tRt.offsetMin = new Vector2(8f, 2f);
            tRt.offsetMax = new Vector2(-8f, -2f);
            Text t = textGo.AddComponent<Text>();
            t.font = _uiFont;
            t.fontSize = 13;
            t.color = GameConfig.ColdWhite;
            t.alignment = TextAnchor.MiddleLeft;
            t.supportRichText = false;
            field.textComponent = t;
            return field;
        }

        private void CycleSlotTrigger(TriggerSide side, int slotIdx)
        {
            TriggerArmory arm = GameManager.Instance?.TriggerArmory;
            if (arm == null) return;
            TriggerType[] cycle =
            {
                TriggerType.Asteroid,
                TriggerType.Viper,
                TriggerType.Hound,
                TriggerType.Meteor,
                TriggerType.Blade,
                TriggerType.Shield,
                TriggerType.Grasshopper,
                TriggerType.None
            };
            LoadoutProfile p = arm.CurrentProfile;
            TriggerType cur = side == TriggerSide.Main ? p.mainSlots[slotIdx] : p.subSlots[slotIdx];
            int idx = Array.IndexOf(cycle, cur);
            TriggerType next = cycle[(idx + 1 + cycle.Length) % cycle.Length];
            arm.EquipSlot(side, slotIdx, next);
            RefreshTerminalDynamicTexts(GameManager.Instance);
        }

        private void ModifyTunedWeapon(Action<WeaponTuneConfig> mutator)
        {
            TriggerArmory arm = GameManager.Instance?.TriggerArmory;
            if (arm == null || mutator == null) return;
            WeaponTuneConfig cfg = arm.GetWeaponConfig(_tunedWeapon).Clone();
            mutator(cfg);
            arm.SetWeaponConfig(_tunedWeapon, cfg);
            RefreshTerminalDynamicTexts(GameManager.Instance);
        }

        private void CycleTunedWeaponRoute()
        {
            if (_tunedWeapon == TriggerType.Viper)
            {
                ModifyTunedWeapon(c =>
                {
                    if (c.routeSource == "preset")
                    {
                        int cur = 0;
                        for (int i = 0; i < TrajectoryPlan.Templates.Length; i++)
                            if (TrajectoryPlan.Templates[i].Id == c.routePreset) { cur = i; break; }
                        if (cur + 1 < TrajectoryPlan.Templates.Length)
                        {
                            c.routePreset = TrajectoryPlan.Templates[cur + 1].Id;
                        }
                        else if (TrajectoryPlan.CustomPaths.Count > 0)
                        {
                            c.routeSource = "custom";
                            c.pathId = TrajectoryPlan.CustomPaths[0].id;
                        }
                        else
                        {
                            c.routePreset = TrajectoryPlan.Templates[0].Id;
                        }
                    }
                    else
                    {
                        List<CustomTrajectoryPath> list = TrajectoryPlan.CustomPaths;
                        int cur = list.FindIndex(p => p.id == c.pathId);
                        if (cur >= 0 && cur + 1 < list.Count)
                        {
                            c.pathId = list[cur + 1].id;
                        }
                        else
                        {
                            c.routeSource = "preset";
                            c.routePreset = TrajectoryPlan.Templates[0].Id;
                        }
                    }
                });
            }
            else if (_tunedWeapon == TriggerType.Hound)
            {
                ModifyTunedWeapon(c =>
                {
                    int cur = 0;
                    for (int i = 0; i < TrajectoryPlan.HoundRouteOptions.Length; i++)
                        if (TrajectoryPlan.HoundRouteOptions[i].id == c.houndRoute) { cur = i; break; }
                    c.houndRoute = TrajectoryPlan.HoundRouteOptions[(cur + 1) % TrajectoryPlan.HoundRouteOptions.Length].id;
                });
            }
            else
            {
                ShowToast($"{GameConfig.TriggerDisplayName(_tunedWeapon)} 維持直線彈道");
            }
        }

        private void HandleTunedExtraAction()
        {
            if (_tunedWeapon == TriggerType.Hound)
            {
                ModifyTunedWeapon(c =>
                {
                    int cur = 0;
                    for (int i = 0; i < TrajectoryPlan.TrackingModeOptions.Length; i++)
                        if (TrajectoryPlan.TrackingModeOptions[i].id == c.tracking) { cur = i; break; }
                    c.tracking = TrajectoryPlan.TrackingModeOptions[(cur + 1) % TrajectoryPlan.TrackingModeOptions.Length].id;
                });
            }
            else
            {
                SwitchTerminalTab(TerminalTab.Trajectory);
            }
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
                    _opsStatusText.text =
                        $"目前任務：{_selectedMission} / 難度：{_selectedDifficulty}\n{bestInfo}\n\n" +
                        "• 防衛波次：清除三波近戰、遠程、裝甲與高速型三離子兵。\n" +
                        "• 巡邏清剿：前往三個青色巡邏區觸發並擊破敵軍。\n" +
                        "• 核心討伐：擊破重裝指揮核心（拉比特）與護衛；注意橘色攻擊預兆！";
                }
            }

            TriggerArmory armory = gm.TriggerArmory;
            if (armory != null && _loadoutProfileTitleText != null)
            {
                _suppressLoadoutCallbacks = true;
                LoadoutProfile profile = armory.CurrentProfile;
                _loadoutProfileTitleText.text = $"{armory.ActiveProfileIndex + 1}/{armory.Profiles.Count}  {profile.name}";
                if (_loadoutProfileNameInput != null && !_loadoutProfileNameInput.isFocused)
                {
                    _loadoutProfileNameInput.text = profile.name;
                }

                for (int i = 0; i < 4; i++)
                {
                    TriggerType mType = profile.mainSlots != null && i < profile.mainSlots.Length ? profile.mainSlots[i] : TriggerType.None;
                    TriggerType sType = profile.subSlots != null && i < profile.subSlots.Length ? profile.subSlots[i] : TriggerType.None;
                    UpdateSlotVisual(_termMainSlotBgs[i], _termMainSlotTexts[i], $"{i + 1}", profile.activeMain == i, profile.activeMain == i && profile.fireSide == TriggerSide.Main);
                    UpdateSlotVisual(_termSubSlotBgs[i], _termSubSlotTexts[i], $"{i + 5}", profile.activeSub == i, profile.activeSub == i && profile.fireSide == TriggerSide.Sub);
                    if (_termMainEquipTexts[i] != null) _termMainEquipTexts[i].text = $"{GameConfig.TriggerDisplayName(mType)}  ▾";
                    if (_termSubEquipTexts[i] != null) _termSubEquipTexts[i].text = $"{GameConfig.TriggerDisplayName(sType)}  ▾";
                }

                bool mainFire = profile.fireSide == TriggerSide.Main;
                if (_termMainSideBg != null) _termMainSideBg.color = mainFire ? GameConfig.TacticalCyan : GameConfig.PanelBgDark;
                if (_termMainSideText != null)
                {
                    _termMainSideText.text = mainFire ? "● 目前射擊側 (MAIN)" : "設為射擊側";
                    _termMainSideText.color = mainFire ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
                }
                if (_termSubSideBg != null) _termSubSideBg.color = !mainFire ? GameConfig.TacticalCyan : GameConfig.PanelBgDark;
                if (_termSubSideText != null)
                {
                    _termSubSideText.text = !mainFire ? "● 目前射擊側 (SUB)" : "設為射擊側";
                    _termSubSideText.color = !mainFire ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
                }

                foreach (var kv in _tuneWeaponTabBgs)
                {
                    bool act = kv.Key == _tunedWeapon;
                    kv.Value.color = act ? GameConfig.TacticalCyan : GameConfig.PanelBgDark;
                    Text t = kv.Value.GetComponentInChildren<Text>();
                    if (t != null) t.color = act ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
                }

                WeaponTuneConfig cfg = armory.GetWeaponConfig(_tunedWeapon);
                if (cfg != null)
                {
                    if (_tuneCountBtnText != null) _tuneCountBtnText.text = $"分割：{cfg.count} 發";
                    if (_tuneModeBtnText != null) _tuneModeBtnText.text = cfg.mode == FireMode.Volley ? "方式：齊射" : "方式：依序分批";
                    if (_tuneAssistBtnText != null) _tuneAssistBtnText.text = cfg.assistAim ? "瞄準：輔助" : "瞄準：手動";

                    if (_tuneRouteBtnText != null)
                    {
                        if (_tunedWeapon == TriggerType.Viper)
                            _tuneRouteBtnText.text = $"路線：{TrajectoryPlan.GetViperRouteDisplayName(cfg)} ▾";
                        else if (_tunedWeapon == TriggerType.Hound)
                            _tuneRouteBtnText.text = $"路線：{TrajectoryPlan.GetHoundRouteDisplayName(cfg.houndRoute)} ▾";
                        else
                            _tuneRouteBtnText.text = "路線：直線";
                    }
                    if (_tuneExtraBtnText != null)
                    {
                        _tuneExtraBtnText.text = _tunedWeapon == TriggerType.Hound
                            ? $"追蹤：{TrajectoryPlan.GetTrackingDisplayName(cfg.tracking)}"
                            : "» 彈道規劃";
                    }

                    if (_tuneDmgSlider != null) _tuneDmgSlider.value = cfg.damage;
                    if (_tuneDmgVal != null) _tuneDmgVal.text = $"{cfg.damage:0}";
                    if (_tuneSpdSlider != null) _tuneSpdSlider.value = cfg.speed;
                    if (_tuneSpdVal != null) _tuneSpdVal.text = $"{cfg.speed:0} m/s";
                    if (_tuneRngSlider != null) _tuneRngSlider.value = cfg.range;
                    if (_tuneRngVal != null) _tuneRngVal.text = $"{cfg.range:0} m";
                    _radiusSlider.SetValueWithoutNotify(cfg.spreadRadius);
                    _radiusValue.text = $"{cfg.spreadRadius:0.00} m";
                    if (_tuneSpreadSlider != null) _tuneSpreadSlider.value = cfg.spreadDeg;
                    if (_tuneSpreadVal != null) _tuneSpreadVal.text = $"{cfg.spreadDeg:0.0}°";
                    if (_tuneDelaySlider != null) _tuneDelaySlider.value = cfg.delay;
                    if (_tuneDelayVal != null) _tuneDelayVal.text = $"{cfg.delay:0.00} s";
                    if (_tuneBurstSlider != null) _tuneBurstSlider.value = cfg.burstInterval;
                    if (_tuneBurstVal != null) _tuneBurstVal.text = $"{cfg.burstInterval:0.00} s";
                }
                _suppressLoadoutCallbacks = false;
            }
        }

        private void SyncSettingsUI()
        {
            UserSettingsData s = GameManager.Instance?.Settings;
            if (s == null) return;

            _suppressSettingCallbacks = true;
            if (_sensSlider != null) _sensSlider.value = s.mouseSensitivity;
            if (_sensValueText != null) _sensValueText.text = $"{s.mouseSensitivity:0.00}×";
            if (_aimSensSlider != null) _aimSensSlider.value = s.aimSensitivity;
            if (_aimSensValueText != null) _aimSensValueText.text = $"{s.aimSensitivity:0.00}×";
            if (_invertYBtnText != null) _invertYBtnText.text = s.invertY ? "反轉垂直視角：開啟 (ON)" : "反轉垂直視角：關閉 (OFF)";

            if (_walkSlider != null) _walkSlider.value = s.walkSpeed;
            if (_walkValText != null) _walkValText.text = $"{s.walkSpeed:0.1} m/s";
            if (_sprintSlider != null) _sprintSlider.value = s.sprintSpeed;
            if (_sprintValText != null) _sprintValText.text = $"{s.sprintSpeed:0.1} m/s";
            if (_jumpSlider != null) _jumpSlider.value = s.jumpSpeed;
            if (_jumpValText != null) _jumpValText.text = $"{s.jumpSpeed:0.1} m/s";
            if (_boostSlider != null) _boostSlider.value = s.boostSpeed;
            if (_boostValText != null) _boostValText.text = $"{s.boostSpeed:0.1} m/s";

            if (_perspectiveBtnText != null)
            {
                bool tp = GameManager.Instance?.CameraRig != null ? GameManager.Instance.CameraRig.ThirdPerson : s.thirdPerson;
                _perspectiveBtnText.text = tp ? "第三人稱 (Third Person)" : "第一人稱 (First Person)";
            }
            if (_fovSlider != null) _fovSlider.value = s.cameraFov;
            if (_fovValText != null) _fovValText.text = $"{Mathf.RoundToInt(s.cameraFov)}°";
            if (_camDistSlider != null) _camDistSlider.value = s.cameraDistance;
            if (_camDistValText != null) _camDistValText.text = $"{s.cameraDistance:0.1} m";

            if (_outlineBtnText != null) _outlineBtnText.text = s.animeOutlineEnabled ? "動漫描邊：開啟 (ON)" : "動漫描邊：關閉 (OFF)";
            if (_outlineBtnBg != null)
            {
                _outlineBtnBg.color = s.animeOutlineEnabled ? GameConfig.TacticalCyan : GameConfig.PanelBgDark;
                if (_outlineBtnText != null)
                    _outlineBtnText.color = s.animeOutlineEnabled ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
            }
            if (_shadowsBtnText != null) _shadowsBtnText.text = s.shadowsEnabled ? "場景陰影：開啟 (ON)" : "場景陰影：關閉 (OFF)";
            if (_shadowsBtnBg != null)
            {
                _shadowsBtnBg.color = s.shadowsEnabled ? GameConfig.TacticalCyan : GameConfig.PanelBgDark;
                if (_shadowsBtnText != null)
                    _shadowsBtnText.color = s.shadowsEnabled ? new Color(0.05f, 0.09f, 0.14f, 1f) : GameConfig.ColdWhite;
            }

            if (_volSlider != null) _volSlider.value = s.masterVolume;
            if (_volValueText != null) _volValueText.text = $"{Mathf.RoundToInt(s.masterVolume * 100f)}%";
            if (_muteBtnText != null) _muteBtnText.text = s.muted ? "已靜音 (MUTED)" : "音效開啟 (ACTIVE)";
            if (_minimapBtnText != null) _minimapBtnText.text = s.showMinimap ? "區域雷達：開啟 (ON)" : "區域雷達：隱藏 (OFF)";
            if (_fpsBtnText != null) _fpsBtnText.text = s.showFps ? "FPS 顯示：開啟 (ON)" : "FPS 顯示：關閉 (OFF)";
            _suppressSettingCallbacks = false;
        }

        private static void ApplyShadowsSetting(bool enabled)
        {
            Light[] lights = FindObjectsByType<Light>(FindObjectsSortMode.None);
            for (int i = 0; i < lights.Length; i++)
            {
                if (lights[i] != null && lights[i].type == LightType.Directional)
                {
                    if (!enabled) lights[i].shadows = LightShadows.None;
                    else if (GameManager.Instance == null || !GameManager.Instance.IsInHQ || string.Equals(GameManager.Instance.ActiveFloorId, "RF", StringComparison.OrdinalIgnoreCase))
                        lights[i].shadows = LightShadows.Soft;
                }
            }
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

        private void AddSlotIcon(Button button, int index)
        {
            var frame = button.gameObject.AddComponent<Outline>();
            frame.effectColor = GameConfig.TacticalCyan;
            frame.effectDistance = new Vector2(2f, -2f);
            _slotFrames[index] = frame;
            RectTransform rt = CreateRect("Trigger icon", button.transform, Vector2.up, Vector2.up, Vector2.up,
                new Vector2(12f, -2f), new Vector2(23f, 23f));
            _slotIcons[index] = rt.gameObject.AddComponent<RawImage>();
            _slotIcons[index].raycastTarget = false;
        }

        private void UpdateSlotIcon(int index, TriggerType type, bool active)
        {
            _slotFrames[index].enabled = active;
            RawImage icon = _slotIcons[index];
            icon.texture = _icons.Get(type.ToString());
            icon.color = active ? GameConfig.ColdWhite : GameConfig.MutedSteel;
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
