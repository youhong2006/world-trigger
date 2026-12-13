using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace BorderFieldSystem
{
    /// <summary>
    /// Full 1:1 Unity uGUI port of:
    /// 1) src/firing-menu.js + src/firing-panel.js: Right-side Viper / Hound hierarchical firing parameter menu
    ///    (controlled via ] / Mouse4 enter, [ / Mouse3 back, Mouse Wheel scroll to instantly apply route/tracking/speed, or direct click)
    /// 2) index.html <aside class="map">: Live tactical Minimap Radar (Mikado City streets, river, BORDER HQ, player arrow & enemy blips;
    ///    and HQ floor bounds when inside BORDER HQ)
    /// </summary>
    public class BorderFiringMenuUI : MonoBehaviour
    {
        public static bool IsConsumingScroll { get; private set; }

        private sealed class MenuNode
        {
            public string Id;
            public string Label;
            public string Icon;
            public string Value;
            public bool Disabled;
            public bool IsNumber;
            public string NumberKey;     // "speed" or "trackingCustom"
            public int NumberIndex;      // 0..2 for trackingCustom
            public float Min, Max, Step;
            public Action<WeaponTuneConfig> ApplyPatch;
            public Func<WeaponTuneConfig, bool> IsApplied;
            public List<MenuNode> Children;
        }

        private sealed class RememberedState
        {
            public List<string> Trail = new List<string>();
            public Dictionary<string, string> Selection = new Dictionary<string, string>();
        }

        private const int RadarW = 216;
        private const int RadarH = 140;
        private const int MaxMenuRows = 9;

        private Font _font;
        private readonly CombatIcons _icons = new CombatIcons();
        private readonly Image[] _tiles = new Image[11];
        private static readonly string[] Curves = { "high-low-low", "low-high-low", "low-low-high" };

        // Firing Menu UI
        private GameObject _firingRoot;
        private Text _firingTitleText;
        private Text _firingDepthText;
        private Text _firingBreadcrumbText;
        private Text _firingHintText;
        private readonly GameObject[] _rowGos = new GameObject[MaxMenuRows];
        private readonly Image[] _rowBgs = new Image[MaxMenuRows];
        private readonly Text[] _rowIconTexts = new Text[MaxMenuRows];
        private readonly Text[] _rowLabelTexts = new Text[MaxMenuRows];
        private readonly Text[] _rowValueTexts = new Text[MaxMenuRows];
        private readonly Text[] _rowBadgeTexts = new Text[MaxMenuRows];
        private readonly Button[] _rowBtns = new Button[MaxMenuRows];
        private readonly string[] _rowNodeIds = new string[MaxMenuRows];

        private TriggerType _activeWeapon = TriggerType.None;
        private bool _menuOpen;
        private bool _menuDirty = true;
        private WeaponTuneConfig _lastRenderedConfig;
        private bool _editingNumber;
        private readonly List<string> _trail = new List<string>();
        private readonly Dictionary<string, string> _selection = new Dictionary<string, string>();
        private readonly Dictionary<TriggerType, RememberedState> _remembered = new Dictionary<TriggerType, RememberedState>();

        // Minimap Radar UI
        private GameObject _radarRoot;
        private RawImage _radarImage;
        private Text _radarLocText;
        private Text _radarCoordText;
        private Texture2D _radarTex;
        private Color32[] _radarPixels;
        private float _radarTimer;
        private readonly List<ITargetable> _targetBuf = new List<ITargetable>();

        private static readonly Color32 RadarBg = new Color32(14, 24, 37, 255);
        private static readonly Color32 RadarGrid = new Color32(34, 54, 72, 255);
        private static readonly Color32 RadarRiver = new Color32(32, 96, 138, 255);
        private static readonly Color32 RadarRoad = new Color32(58, 78, 96, 255);
        private static readonly Color32 RadarHQ = new Color32(56, 232, 198, 255);
        private static readonly Color32 RadarPlayer = new Color32(234, 246, 255, 255);
        private static readonly Color32 RadarEnemy = new Color32(232, 74, 74, 255);
        private static readonly Color32 RadarTarget = new Color32(255, 200, 74, 255);

        public void Build(RectTransform hudRoot, Font font)
        {
            _font = font;
            TrajectoryPlan.OnCustomPathsChanged += InvalidateMenu;
            BuildRadarPanel(hudRoot);
            BuildFiringMenuPanel(hudRoot);
        }

        private void OnDestroy()
        {
            IsConsumingScroll = false;
            TrajectoryPlan.OnCustomPathsChanged -= InvalidateMenu;
            _icons.Dispose();
            if (_radarTex != null) Destroy(_radarTex);
        }

        public void Tick(GameManager gm, bool hudVisible)
        {
            if (gm == null || !hudVisible)
            {
                IsConsumingScroll = false;
                if (_firingRoot != null) _firingRoot.SetActive(false);
                if (_radarRoot != null) _radarRoot.SetActive(false);
                return;
            }

            UpdateRadar(gm);
            UpdateFiringMenu(gm);
        }

        #region Firing Parameter Menu (Viper / Hound)

        private void BuildFiringMenuPanel(RectTransform hudRoot)
        {
            RectTransform panel = MakePanel("FiringMenuPanel", hudRoot,
                new Vector2(1f, 0.5f), new Vector2(1f, 0.5f), new Vector2(1f, 0.5f),
                new Vector2(-24f, 10f), new Vector2(268f, 368f), GameConfig.PanelBgDark);
            AddLeftAccent(panel, GameConfig.TacticalCyan, 3f);
            _firingRoot = panel.gameObject;

            _firingTitleText = MakeLabel(panel, "VIPER / 毒蛇", 13, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(12f, -8f), new Vector2(160f, 18f));
            _firingDepthText = MakeLabel(panel, "發射設定", 11, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.UpperRight, new Vector2(168f, -8f), new Vector2(88f, 18f));
            _firingBreadcrumbText = MakeLabel(panel, "發射參數", 11, FontStyle.Normal, GameConfig.ColdWhite,
                TextAnchor.UpperLeft, new Vector2(12f, -27f), new Vector2(244f, 16f));

            for (int i = 0; i < MaxMenuRows; i++)
            {
                int rowIdx = i;
                RectTransform row = MakePanel($"FiringRow_{i}", panel,
                    new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f),
                    new Vector2(10f, -48f - i * 30f), new Vector2(248f, 27f), GameConfig.PanelBg);

                _rowGos[i] = row.gameObject;
                _rowBgs[i] = row.GetComponent<Image>();
                Button btn = row.gameObject.AddComponent<Button>();
                btn.targetGraphic = _rowBgs[i];
                btn.onClick.AddListener(() => OnRowClicked(rowIdx));
                _rowBtns[i] = btn;

                _rowIconTexts[i] = MakeLabel(row, "»", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                    TextAnchor.MiddleCenter, new Vector2(4f, 0f), new Vector2(20f, 27f));
                _rowLabelTexts[i] = MakeLabel(row, "發射路線", 12, FontStyle.Bold, GameConfig.ColdWhite,
                    TextAnchor.MiddleLeft, new Vector2(26f, 0f), new Vector2(118f, 27f));
                _rowValueTexts[i] = MakeLabel(row, "繞右", 11, FontStyle.Normal, GameConfig.MutedSteel,
                    TextAnchor.MiddleRight, new Vector2(142f, 0f), new Vector2(82f, 27f));
                _rowBadgeTexts[i] = MakeLabel(row, "›", 13, FontStyle.Bold, GameConfig.TacticalCyan,
                    TextAnchor.MiddleCenter, new Vector2(226f, 0f), new Vector2(18f, 27f));
            }

            _firingHintText = MakeLabel(panel, "] / 側鍵前進開啟 · [ / 側鍵返回\n展開後滾輪即時套用路線與彈速", 10, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.LowerLeft, new Vector2(12f, -328f), new Vector2(244f, 32f));

            for (int i = 0; i < _tiles.Length; i++)
            {
                int index = i;
                bool curve = i >= 8;
                string id = curve ? Curves[i - 8] : TrajectoryPlan.HoundRouteOptions[i].id;
                string label = curve ? new[] { "前段高", "中段高", "後段高" }[i - 8] : TrajectoryPlan.HoundRouteOptions[i].label;
                float width = curve ? 80f : 59f;
                Vector2 pos = curve ? new Vector2(10f + (i - 8) * 84f, -261f)
                    : new Vector2(10f + (i % 4) * 63f, -144f - (i / 4) * 58f);
                RectTransform tile = MakePanel(id, panel, Vector2.up, Vector2.up, Vector2.up, pos, new Vector2(width, 54f), GameConfig.PanelBg);
                Image bg = tile.GetComponent<Image>();
                _tiles[i] = bg;
                Button button = tile.gameObject.AddComponent<Button>();
                button.targetGraphic = bg;
                button.onClick.AddListener(() => SelectTile(index));
                var icon = new GameObject("Plot", typeof(RectTransform), typeof(RawImage)).GetComponent<RawImage>();
                icon.rectTransform.SetParent(tile, false);
                icon.rectTransform.sizeDelta = new Vector2(curve ? 65f : 36f, 35f);
                icon.rectTransform.anchoredPosition = new Vector2(0f, 7f);
                icon.texture = _icons.Get(id);
                icon.color = GameConfig.TacticalCyan;
                icon.raycastTarget = false;
                MakeLabel(tile, label, 11, FontStyle.Bold, GameConfig.ColdWhite, TextAnchor.MiddleCenter,
                    new Vector2(0f, -36f), new Vector2(width, 17f));
            }
            _firingRoot.SetActive(false);
        }

        private void SelectTile(int index)
        {
            InvalidateMenu();
            TriggerArmory armory = GameManager.Instance?.TriggerArmory;
            if (armory == null || _activeWeapon != TriggerType.Hound) return;
            string key = index < 8 ? "route" : "tracking";
            string id = index < 8 ? TrajectoryPlan.HoundRouteOptions[index].id : Curves[index - 8];
            _menuOpen = true;
            _editingNumber = false;
            _trail.Clear();
            _trail.Add(key);
            _selection[""] = key;
            _selection[key] = id;
            ApplyNode(armory, GetSelectedNode(GetCurrentList(armory, out _)));
            RememberCurrent();
        }

        private void InvalidateMenu() => _menuDirty = true;

        private void UpdateFiringMenu(GameManager gm)
        {
            TriggerArmory armory = gm.TriggerArmory;
            TriggerType active = armory != null ? armory.SelectedFireTrigger : TriggerType.None;
            bool isSupported = active == TriggerType.Viper || active == TriggerType.Hound;

            if (!isSupported || !gm.IsGameplayActive)
            {
                if (_activeWeapon != TriggerType.None && !isSupported)
                {
                    _activeWeapon = TriggerType.None;
                    _menuOpen = false;
                    _editingNumber = false;
                }
                IsConsumingScroll = false;
                if (_firingRoot != null) _firingRoot.SetActive(false);
                return;
            }

            if (_activeWeapon != active)
            {
                ActivateWeapon(active);
                InvalidateMenu();
            }

            // Input: ] or Mouse4 enters; [ or Mouse3 goes back; MouseWheel scrolls when open
            if (!BorderTacticalHUD.Instance || !BorderTacticalHUD.Instance.HasOpenModal)
            {
                if (Input.GetKeyDown(KeyCode.RightBracket) || Input.GetKeyDown(KeyCode.Mouse4))
                {
                    MenuEnter(armory);
                }
                else if (Input.GetKeyDown(KeyCode.LeftBracket) || Input.GetKeyDown(KeyCode.Mouse3))
                {
                    MenuBack();
                }

                if (_menuOpen)
                {
                    float scroll = Input.mouseScrollDelta.y;
                    if (Mathf.Abs(scroll) > 0.05f)
                    {
                        MenuScroll(armory, scroll > 0f ? -1 : 1);
                    }
                }
            }

            IsConsumingScroll = _menuOpen;
            if (_firingRoot != null) _firingRoot.SetActive(true);
            WeaponTuneConfig config = armory.GetWeaponConfig(active);
            if (_menuDirty || _lastRenderedConfig != config)
            {
                RenderFiringMenu(armory);
                _lastRenderedConfig = config;
                _menuDirty = false;
            }
        }

        private void ActivateWeapon(TriggerType next)
        {
            _activeWeapon = next;
            _menuOpen = false;
            _editingNumber = false;
            _trail.Clear();
            _selection.Clear();
            if (_remembered.TryGetValue(next, out RememberedState saved))
            {
                _trail.AddRange(saved.Trail);
                foreach (var kv in saved.Selection) _selection[kv.Key] = kv.Value;
            }
        }

        private void RememberCurrent()
        {
            if (_activeWeapon == TriggerType.None) return;
            _remembered[_activeWeapon] = new RememberedState
            {
                Trail = new List<string>(_trail),
                Selection = new Dictionary<string, string>(_selection)
            };
        }

        private List<MenuNode> BuildTree(TriggerType type, WeaponTuneConfig cfg)
        {
            var speedChildren = new List<MenuNode>();
            for (int i = 0; i < TrajectoryPlan.SpeedPresetOptions.Length; i++)
            {
                var opt = TrajectoryPlan.SpeedPresetOptions[i];
                speedChildren.Add(new MenuNode
                {
                    Id = opt.id,
                    Label = opt.label,
                    Icon = "≫",
                    Value = $"{opt.speed:0} m/s",
                    ApplyPatch = c => { c.speed = opt.speed; c.speedPreset = opt.id; },
                    IsApplied = c => c.speedPreset == opt.id && Mathf.Abs(c.speed - opt.speed) < 0.5f
                });
            }
            speedChildren.Add(new MenuNode
            {
                Id = "custom",
                Label = "自訂",
                Icon = "±",
                Value = $"{cfg.customSpeed:0} m/s",
                ApplyPatch = c => { c.speed = c.customSpeed; c.speedPreset = "custom"; },
                IsApplied = c => c.speedPreset == "custom",
                Children = new List<MenuNode>
                {
                    new MenuNode
                    {
                        Id = "value",
                        Label = "自訂速度",
                        Icon = "±",
                        Value = $"{cfg.speed:0} m/s",
                        IsNumber = true,
                        NumberKey = "speed",
                        Min = 15f, Max = 180f, Step = 5f
                    }
                }
            });

            var speedRoot = new MenuNode
            {
                Id = "speed",
                Label = "子彈速度",
                Icon = "≫",
                Value = $"{cfg.speed:0} m/s",
                Children = speedChildren
            };

            if (type == TriggerType.Viper)
            {
                var presetKids = new List<MenuNode>();
                for (int i = 0; i < TrajectoryPlan.Templates.Length; i++)
                {
                    var tpl = TrajectoryPlan.Templates[i];
                    presetKids.Add(new MenuNode
                    {
                        Id = tpl.Id,
                        Label = tpl.DisplayName,
                        Icon = "»",
                        ApplyPatch = c => { c.routeSource = "preset"; c.routePreset = tpl.Id; },
                        IsApplied = c => c.routeSource == "preset" && c.routePreset == tpl.Id
                    });
                }

                var customKids = new List<MenuNode>();
                List<CustomTrajectoryPath> paths = TrajectoryPlan.CustomPaths;
                if (paths.Count > 0)
                {
                    for (int i = 0; i < paths.Count; i++)
                    {
                        string pid = paths[i].id;
                        string pname = paths[i].name;
                        customKids.Add(new MenuNode
                        {
                            Id = pid,
                            Label = pname,
                            Icon = "◇",
                            ApplyPatch = c => { c.routeSource = "custom"; c.pathId = pid; },
                            IsApplied = c => c.routeSource == "custom" && c.pathId == pid
                        });
                    }
                }
                else
                {
                    customKids.Add(new MenuNode { Id = "empty", Label = "請先到彈道規劃建立路線", Icon = "!", Disabled = true });
                }

                return new List<MenuNode>
                {
                    new MenuNode
                    {
                        Id = "route",
                        Label = "發射路線",
                        Icon = "»",
                        Value = TrajectoryPlan.GetViperRouteDisplayName(cfg),
                        Children = new List<MenuNode>
                        {
                            new MenuNode
                            {
                                Id = "preset",
                                Label = "預設路線",
                                Icon = "»",
                                Value = TrajectoryPlan.GetPreset(cfg.routePreset).DisplayName,
                                ApplyPatch = c => { c.routeSource = "preset"; },
                                IsApplied = c => c.routeSource == "preset",
                                Children = presetKids
                            },
                            new MenuNode
                            {
                                Id = "custom",
                                Label = "自訂路線",
                                Icon = "◇",
                                Value = paths.Count > 0 ? $"{paths.Count} 組" : "空",
                                ApplyPatch = c =>
                                {
                                    c.routeSource = "custom";
                                    if (TrajectoryPlan.FindCustomPath(c.pathId) == null && paths.Count > 0)
                                        c.pathId = paths[0].id;
                                },
                                IsApplied = c => c.routeSource == "custom",
                                Children = customKids
                            }
                        }
                    },
                    speedRoot
                };
            }

            // Hound
            var houndRouteKids = new List<MenuNode>();
            for (int i = 0; i < TrajectoryPlan.HoundRouteOptions.Length; i++)
            {
                var r = TrajectoryPlan.HoundRouteOptions[i];
                houndRouteKids.Add(new MenuNode
                {
                    Id = r.id,
                    Label = r.label,
                    Icon = "»",
                    ApplyPatch = c => { c.houndRoute = r.id; },
                    IsApplied = c => c.houndRoute == r.id
                });
            }

            var trackingKids = new List<MenuNode>();
            for (int i = 0; i < TrajectoryPlan.TrackingModeOptions.Length; i++)
            {
                var tr = TrajectoryPlan.TrackingModeOptions[i];
                if (tr.id == "custom")
                {
                    var stageKids = new List<MenuNode>();
                    string[] stageNames = { "前段", "中段", "後段" };
                    for (int s = 0; s < 3; s++)
                    {
                        float sv = (cfg.trackingCustom != null && s < cfg.trackingCustom.Length) ? cfg.trackingCustom[s] : 0.5f;
                        stageKids.Add(new MenuNode
                        {
                            Id = "stage" + s,
                            Label = stageNames[s],
                            Icon = "±",
                            Value = $"{Mathf.RoundToInt(sv * 100f)}%",
                            IsNumber = true,
                            NumberKey = "trackingCustom",
                            NumberIndex = s,
                            Min = 0f, Max = 1f, Step = 0.05f
                        });
                    }
                    trackingKids.Add(new MenuNode
                    {
                        Id = "custom",
                        Label = "自訂",
                        Icon = "±",
                        ApplyPatch = c => { c.tracking = "custom"; },
                        IsApplied = c => c.tracking == "custom",
                        Children = stageKids
                    });
                }
                else
                {
                    trackingKids.Add(new MenuNode
                    {
                        Id = tr.id,
                        Label = tr.label,
                        Icon = "◎",
                        ApplyPatch = c => { c.tracking = tr.id; },
                        IsApplied = c => c.tracking == tr.id
                    });
                }
            }

            return new List<MenuNode>
            {
                new MenuNode
                {
                    Id = "route",
                    Label = "發射路線",
                    Icon = "»",
                    Value = TrajectoryPlan.GetHoundRouteDisplayName(cfg.houndRoute),
                    Children = houndRouteKids
                },
                new MenuNode
                {
                    Id = "tracking",
                    Label = "子彈追蹤性能",
                    Icon = "◎",
                    Value = TrajectoryPlan.GetTrackingDisplayName(cfg.tracking),
                    Children = trackingKids
                },
                speedRoot
            };
        }

        private List<MenuNode> GetCurrentList(TriggerArmory armory, out List<string> breadcrumb)
        {
            breadcrumb = new List<string> { "發射參數" };
            WeaponTuneConfig cfg = armory.GetWeaponConfig(_activeWeapon);
            List<MenuNode> list = BuildTree(_activeWeapon, cfg);
            var validTrail = new List<string>();
            for (int i = 0; i < _trail.Count; i++)
            {
                MenuNode found = list.Find(n => n.Id == _trail[i]);
                if (found == null || found.Children == null) break;
                validTrail.Add(found.Id);
                breadcrumb.Add(found.Label);
                list = found.Children;
            }
            _trail.Clear();
            _trail.AddRange(validTrail);
            return list;
        }

        private string TrailKey() => string.Join("/", _trail);

        private MenuNode GetSelectedNode(List<MenuNode> list)
        {
            if (list == null || list.Count == 0) return null;
            if (_selection.TryGetValue(TrailKey(), out string id))
            {
                MenuNode match = list.Find(n => n.Id == id);
                if (match != null) return match;
            }
            return list[0];
        }

        private void ApplyNode(TriggerArmory armory, MenuNode node)
        {
            if (node == null || node.ApplyPatch == null || armory == null) return;
            WeaponTuneConfig cfg = armory.GetWeaponConfig(_activeWeapon).Clone();
            node.ApplyPatch(cfg);
            armory.SetWeaponConfig(_activeWeapon, cfg);
        }

        private void MenuEnter(TriggerArmory armory)
        {
            InvalidateMenu();
            if (armory == null || _activeWeapon == TriggerType.None) return;
            List<MenuNode> list = GetCurrentList(armory, out _);
            MenuNode sel = GetSelectedNode(list);
            if (!_menuOpen)
            {
                _menuOpen = true;
                _editingNumber = sel != null && sel.IsNumber;
                ApplyNode(armory, sel);
                return;
            }
            if (sel == null || sel.Disabled) return;
            if (sel.Children != null && sel.Children.Count > 0)
            {
                ApplyNode(armory, sel);
                _trail.Add(sel.Id);
                List<MenuNode> nextList = GetCurrentList(armory, out _);
                MenuNode nextSel = GetSelectedNode(nextList);
                _editingNumber = nextSel != null && nextSel.IsNumber;
                ApplyNode(armory, nextSel);
                RememberCurrent();
                return;
            }
            if (sel.IsNumber && list.Count > 1)
            {
                int idx = list.FindIndex(n => n.Id == sel.Id);
                _selection[TrailKey()] = list[(idx + 1) % list.Count].Id;
                _editingNumber = true;
                RememberCurrent();
            }
        }

        private void MenuBack()
        {
            InvalidateMenu();
            if (!_menuOpen) return;
            _editingNumber = false;
            if (_trail.Count > 0) _trail.RemoveAt(_trail.Count - 1);
            else _menuOpen = false;
            RememberCurrent();
        }

        private void MenuScroll(TriggerArmory armory, int dir)
        {
            InvalidateMenu();
            if (!_menuOpen || armory == null || dir == 0) return;
            List<MenuNode> list = GetCurrentList(armory, out _);
            if (list.Count == 0) return;
            MenuNode sel = GetSelectedNode(list);

            if (_editingNumber && sel != null && sel.IsNumber)
            {
                WeaponTuneConfig cfg = armory.GetWeaponConfig(_activeWeapon).Clone();
                if (sel.NumberKey == "speed")
                {
                    float nextVal = Mathf.Clamp(Mathf.Round((cfg.speed + dir * sel.Step) / sel.Step) * sel.Step, sel.Min, sel.Max);
                    cfg.speed = nextVal;
                    cfg.customSpeed = nextVal;
                    cfg.speedPreset = "custom";
                }
                else if (sel.NumberKey == "trackingCustom")
                {
                    if (cfg.trackingCustom == null || cfg.trackingCustom.Length != 3)
                        cfg.trackingCustom = new[] { 0.5f, 0.5f, 0.5f };
                    float cur = cfg.trackingCustom[sel.NumberIndex];
                    cfg.trackingCustom[sel.NumberIndex] = Mathf.Clamp(Mathf.Round((cur + dir * sel.Step) * 20f) / 20f, sel.Min, sel.Max);
                    cfg.tracking = "custom";
                }
                armory.SetWeaponConfig(_activeWeapon, cfg);
                RememberCurrent();
                return;
            }

            int idx = sel != null ? list.FindIndex(n => n.Id == sel.Id) : 0;
            int nextIdx = (idx + dir + list.Count) % list.Count;
            MenuNode next = list[nextIdx];
            _selection[TrailKey()] = next.Id;
            ApplyNode(armory, next);
            RememberCurrent();
        }

        private void OnRowClicked(int rowIdx)
        {
            InvalidateMenu();
            TriggerArmory armory = GameManager.Instance?.TriggerArmory;
            if (armory == null || rowIdx < 0 || rowIdx >= MaxMenuRows) return;
            string nodeId = _rowNodeIds[rowIdx];
            if (string.IsNullOrEmpty(nodeId)) return;

            if (!_menuOpen)
            {
                _menuOpen = true;
                _editingNumber = false;
                _trail.Clear();
                _selection[""] = nodeId;
                MenuEnter(armory);
                return;
            }

            List<MenuNode> list = GetCurrentList(armory, out _);
            MenuNode node = list.Find(n => n.Id == nodeId);
            if (node == null || node.Disabled) return;

            _selection[TrailKey()] = node.Id;
            if (node.Children != null && node.Children.Count > 0)
            {
                MenuEnter(armory);
            }
            else if (node.IsNumber)
            {
                _editingNumber = true;
                MenuScroll(armory, 1);
            }
            else
            {
                ApplyNode(armory, node);
                RememberCurrent();
            }
        }

        private void RenderFiringMenu(TriggerArmory armory)
        {
            WeaponTuneConfig cfg = armory.GetWeaponConfig(_activeWeapon);
            List<string> crumb = null;
            List<MenuNode> list = _menuOpen ? GetCurrentList(armory, out crumb) : BuildTree(_activeWeapon, cfg);
            MenuNode sel = _menuOpen ? GetSelectedNode(list) : null;

            _firingTitleText.text = _activeWeapon == TriggerType.Viper ? "VIPER / 毒蛇" : "HOUND / 獵犬";
            _firingDepthText.text = _menuOpen ? $"第 {_trail.Count + 1} 層" : "發射設定";
            _firingBreadcrumbText.text = _menuOpen && crumb != null ? string.Join(" › ", crumb) : "右側專屬發射選單";

            bool hound = _activeWeapon == TriggerType.Hound;
            bool root = !_menuOpen || _trail.Count == 0;
            bool routes = hound && !root && _trail[0] == "route";
            bool tracking = hound && !root && _trail.Count == 1 && _trail[0] == "tracking";
            for (int i = 0; i < _tiles.Length; i++)
            {
                bool curve = i >= 8;
                bool visible = hound && (root || routes || (curve && tracking));
                _tiles[i].gameObject.SetActive(visible);
                if (!visible) continue;
                bool selected = curve ? cfg.tracking == Curves[i - 8] : cfg.houndRoute == TrajectoryPlan.HoundRouteOptions[i].id;
                _tiles[i].color = selected ? new Color(0.10f, 0.39f, 0.39f, 1f) : GameConfig.PanelBg;
            }

            for (int i = 0; i < MaxMenuRows; i++)
            {
                if (i < list.Count && (!routes || i == 0))
                {
                    MenuNode n = routes ? sel : list[i];
                    _rowGos[i].SetActive(true);
                    _rowNodeIds[i] = n.Id;
                    bool highlighted = _menuOpen && sel != null && sel.Id == n.Id;
                    bool applied = n.IsApplied != null && n.IsApplied(cfg);

                    _rowBgs[i].color = highlighted
                        ? new Color(0.14f, 0.36f, 0.38f, 0.96f)
                        : (applied ? new Color(0.10f, 0.22f, 0.30f, 0.92f) : GameConfig.PanelBg);
                    _rowIconTexts[i].text = n.Icon ?? "◇";
                    _rowLabelTexts[i].text = n.Label;
                    _rowLabelTexts[i].color = n.Disabled ? GameConfig.MutedSteel : GameConfig.ColdWhite;
                    _rowValueTexts[i].text = n.Value ?? string.Empty;
                    _rowBadgeTexts[i].text = applied ? "✓" : (n.Children != null ? "›" : (n.IsNumber ? "±" : ""));
                    _rowBtns[i].interactable = !n.Disabled;
                }
                else
                {
                    _rowGos[i].SetActive(false);
                    _rowNodeIds[i] = null;
                }
            }

            _firingHintText.text = _menuOpen
                ? (_editingNumber ? "滾輪即時調值 · ] 切換欄位 · [ 退一層" : "滾輪即時選用 · ] 進下一層 · [ 退一層")
                : "] 進入 · 滾輪切換 · Tab 釋放游標點選";
        }

        #endregion

        #region Tactical Minimap Radar

        private void BuildRadarPanel(RectTransform hudRoot)
        {
            _radarTex = new Texture2D(RadarW, RadarH, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point };
            _radarPixels = new Color32[RadarW * RadarH];

            RectTransform box = MakePanel("MinimapRadar", hudRoot,
                new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(1f, 1f),
                new Vector2(-24f, -70f), new Vector2(RadarW + 16f, RadarH + 46f), GameConfig.PanelBgDark);
            AddAccentBar(box, GameConfig.TacticalCyan, 2f);
            _radarRoot = box.gameObject;

            MakeLabel(box, "區域雷達 // RADAR", 11, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(8f, -5f), new Vector2(150f, 16f));
            MakeLabel(box, "↑ -Z", 10, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.UpperRight, new Vector2(160f, -5f), new Vector2(64f, 16f));

            var rawGo = new GameObject("RadarTex");
            RectTransform rt = rawGo.AddComponent<RectTransform>();
            rt.SetParent(box, false);
            rt.anchorMin = new Vector2(0f, 1f);
            rt.anchorMax = new Vector2(0f, 1f);
            rt.pivot = new Vector2(0f, 1f);
            rt.anchoredPosition = new Vector2(8f, -22f);
            rt.sizeDelta = new Vector2(RadarW, RadarH);
            _radarImage = rawGo.AddComponent<RawImage>();
            _radarImage.texture = _radarTex;
            _radarImage.raycastTarget = false;

            _radarLocText = MakeLabel(box, "三門市", 11, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(8f, -(RadarH + 25f)), new Vector2(118f, 18f));
            _radarCoordText = MakeLabel(box, "0, 0", 10, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.MiddleRight, new Vector2(128f, -(RadarH + 25f)), new Vector2(96f, 18f));
        }

        private void UpdateRadar(GameManager gm)
        {
            bool show = gm.Settings == null || gm.Settings.showMinimap;
            if (_radarRoot != null) _radarRoot.SetActive(show);
            if (!show || _radarTex == null || gm.PlayerMotor == null) return;

            _radarTimer -= Time.unscaledDeltaTime;
            if (_radarTimer > 0f) return;
            _radarTimer = 0.08f; // ~12 Hz crisp radar update

            Vector3 pPos = gm.PlayerMotor.transform.position;
            float yaw = gm.CameraRig != null ? gm.CameraRig.YawDeg : gm.PlayerMotor.YawDeg;

            for (int i = 0; i < _radarPixels.Length; i++) _radarPixels[i] = RadarBg;

            // Grid
            for (int x = 0; x < RadarW; x += 24)
                for (int y = 0; y < RadarH; y++) _radarPixels[y * RadarW + x] = RadarGrid;
            for (int y = 0; y < RadarH; y += 24)
                for (int x = 0; x < RadarW; x++) _radarPixels[y * RadarW + x] = RadarGrid;

            if (gm.IsInHQ)
            {
                HQFloorMetaData floor = gm.Manifest?.FindFloor(gm.ActiveFloorId);
                float minX = floor != null ? floor.mapXMin : -40f;
                float maxX = floor != null ? floor.mapXMax : 40f;
                float minZ = floor != null ? floor.mapZMin : -40f;
                float maxZ = floor != null ? floor.mapZMax : 40f;

                Vector2 ToPx(float wx, float wz)
                {
                    float u = Mathf.InverseLerp(minX - 6f, maxX + 6f, wx);
                    float v = Mathf.InverseLerp(maxZ + 6f, minZ - 6f, wz); // -Z is up (high y in Texture2D)
                    return new Vector2(u * (RadarW - 1), v * (RadarH - 1));
                }

                // Floor perimeter outline
                Vector2 bl = ToPx(minX, maxZ);
                Vector2 tr = ToPx(maxX, minZ);
                DrawRectOutline(Mathf.RoundToInt(bl.x), Mathf.RoundToInt(bl.y), Mathf.RoundToInt(tr.x), Mathf.RoundToInt(tr.y), RadarHQ);

                if (floor != null)
                {
                    Vector2 elev = ToPx(floor.elevatorSpawn.x, floor.elevatorSpawn.z);
                    DrawDot(Mathf.RoundToInt(elev.x), Mathf.RoundToInt(elev.y), 3, RadarTarget);
                }

                Vector2 pp = ToPx(pPos.x, pPos.z);
                DrawPlayerArrow(pp, yaw);
                _radarLocText.text = $"HQ {gm.ActiveFloorId}";
            }
            else
            {
                // City radar centered around player (view span ~ 460m x 300m)
                const float spanX = 460f;
                const float spanZ = 300f;

                Vector2 ToPx(float wx, float wz)
                {
                    float u = 0.5f + (wx - pPos.x) / spanX;
                    float v = 0.5f - (wz - pPos.z) / spanZ; // -Z is North / Up
                    return new Vector2(u * RadarW, v * RadarH);
                }

                // Mikado River curve (approx z = 540 + sin(x * 0.0022) * 85)
                for (int px = 0; px < RadarW; px++)
                {
                    float wx = pPos.x + ((px / (float)RadarW) - 0.5f) * spanX;
                    float riverZ = 540f + Mathf.Sin(wx * 0.0022f) * 85f;
                    int py = Mathf.RoundToInt((0.5f - (riverZ - pPos.z) / spanZ) * RadarH);
                    for (int dy = -3; dy <= 3; dy++)
                    {
                        int yy = py + dy;
                        if (yy >= 0 && yy < RadarH) _radarPixels[yy * RadarW + px] = RadarRiver;
                    }
                }

                // Major arterial roads (x = 0, z = 260, z = 420)
                DrawWorldLine(ToPx(0f, -600f), ToPx(0f, 1200f), RadarRoad);
                DrawWorldLine(ToPx(-800f, 260f), ToPx(800f, 260f), RadarRoad);

                // BORDER HQ Diamond at (0, 140)
                Vector2 hq = ToPx(0f, 140f);
                DrawDot(Mathf.RoundToInt(hq.x), Mathf.RoundToInt(hq.y), 5, RadarHQ);

                // Targets / Trion Soldiers
                TargetRegistry.GetAliveTargets(_targetBuf);
                for (int i = 0; i < _targetBuf.Count; i++)
                {
                    ITargetable t = _targetBuf[i];
                    if (t == null || !t.IsAlive) continue;
                    Vector2 tp = ToPx(t.AimPoint.x, t.AimPoint.z);
                    DrawDot(Mathf.RoundToInt(tp.x), Mathf.RoundToInt(tp.y), 3, t is TrionSoldierAI ? RadarEnemy : RadarTarget);
                }

                // Player always at center
                DrawPlayerArrow(new Vector2(RadarW * 0.5f, RadarH * 0.5f), yaw);
                _radarLocText.text = pPos.z < 280f ? "BORDER 本部周邊" : (pPos.z > 470f ? "三門川河川敷" : "三門市住宅街");
            }

            _radarCoordText.text = $"{pPos.x:0}, {pPos.z:0}";
            _radarTex.SetPixels32(_radarPixels);
            _radarTex.Apply(false);
        }

        private void DrawPlayerArrow(Vector2 center, float yawDeg)
        {
            // Unity +Z is down on -Z-up radar, +X is right
            float rad = yawDeg * Mathf.Deg2Rad;
            Vector2 fwd = new Vector2(Mathf.Sin(rad), -Mathf.Cos(rad));
            DrawWorldLine(center, center + fwd * 10f, RadarHQ);
            DrawDot(Mathf.RoundToInt(center.x), Mathf.RoundToInt(center.y), 3, RadarPlayer);
        }

        private void DrawDot(int cx, int cy, int r, Color32 col)
        {
            int r2 = r * r;
            for (int dy = -r; dy <= r; dy++)
                for (int dx = -r; dx <= r; dx++)
                {
                    if (dx * dx + dy * dy > r2) continue;
                    int x = cx + dx, y = cy + dy;
                    if (x >= 0 && x < RadarW && y >= 0 && y < RadarH) _radarPixels[y * RadarW + x] = col;
                }
        }

        private void DrawWorldLine(Vector2 a, Vector2 b, Color32 col)
        {
            int steps = Mathf.Clamp(Mathf.CeilToInt(Vector2.Distance(a, b)), 1, 300);
            for (int i = 0; i <= steps; i++)
            {
                float t = (float)i / steps;
                int x = Mathf.RoundToInt(Mathf.Lerp(a.x, b.x, t));
                int y = Mathf.RoundToInt(Mathf.Lerp(a.y, b.y, t));
                if (x >= 0 && x < RadarW && y >= 0 && y < RadarH) _radarPixels[y * RadarW + x] = col;
            }
        }

        private void DrawRectOutline(int x0, int y0, int x1, int y1, Color32 col)
        {
            int minX = Mathf.Clamp(Mathf.Min(x0, x1), 0, RadarW - 1);
            int maxX = Mathf.Clamp(Mathf.Max(x0, x1), 0, RadarW - 1);
            int minY = Mathf.Clamp(Mathf.Min(y0, y1), 0, RadarH - 1);
            int maxY = Mathf.Clamp(Mathf.Max(y0, y1), 0, RadarH - 1);
            for (int x = minX; x <= maxX; x++)
            {
                _radarPixels[minY * RadarW + x] = col;
                _radarPixels[maxY * RadarW + x] = col;
            }
            for (int y = minY; y <= maxY; y++)
            {
                _radarPixels[y * RadarW + minX] = col;
                _radarPixels[y * RadarW + maxX] = col;
            }
        }

        #endregion

        #region Local uGUI Helpers

        private RectTransform MakePanel(string name, Transform parent, Vector2 aMin, Vector2 aMax, Vector2 pivot, Vector2 pos, Vector2 size, Color bg)
        {
            var go = new GameObject(name);
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = aMin;
            rt.anchorMax = aMax;
            rt.pivot = pivot;
            rt.anchoredPosition = pos;
            rt.sizeDelta = size;
            Image img = go.AddComponent<Image>();
            img.color = bg;
            Outline o = go.AddComponent<Outline>();
            o.effectColor = GameConfig.SteelBorder;
            o.effectDistance = new Vector2(1f, -1f);
            return rt;
        }

        private void AddAccentBar(RectTransform parent, Color col, float h)
        {
            var go = new GameObject("TopAccent");
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = new Vector2(0f, 1f);
            rt.anchorMax = new Vector2(1f, 1f);
            rt.pivot = new Vector2(0.5f, 1f);
            rt.anchoredPosition = Vector2.zero;
            rt.sizeDelta = new Vector2(0f, h);
            Image img = go.AddComponent<Image>();
            img.color = col;
            img.raycastTarget = false;
        }

        private void AddLeftAccent(RectTransform parent, Color col, float w)
        {
            var go = new GameObject("LeftAccent");
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = new Vector2(0f, 0f);
            rt.anchorMax = new Vector2(0f, 1f);
            rt.pivot = new Vector2(0f, 0.5f);
            rt.anchoredPosition = Vector2.zero;
            rt.sizeDelta = new Vector2(w, 0f);
            Image img = go.AddComponent<Image>();
            img.color = col;
            img.raycastTarget = false;
        }

        private Text MakeLabel(Transform parent, string txt, int size, FontStyle style, Color col, TextAnchor anchor, Vector2 pos, Vector2 sz)
        {
            var go = new GameObject("Lbl");
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = new Vector2(0f, 1f);
            rt.anchorMax = new Vector2(0f, 1f);
            rt.pivot = new Vector2(0f, 1f);
            rt.anchoredPosition = pos;
            rt.sizeDelta = sz;
            Text t = go.AddComponent<Text>();
            t.font = _font;
            t.text = txt;
            t.fontSize = size;
            t.fontStyle = style;
            t.color = col;
            t.alignment = anchor;
            t.raycastTarget = false;
            return t;
        }

        #endregion
    }
}
