using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace BorderFieldSystem
{
    /// <summary>
    /// Full 1:1 Unity uGUI implementation of the web version's "⌁ 彈道規劃 (TRAJECTORY LAB)" tab:
    /// - Up to 8 persistent custom 4-point 3D Viper routes
    /// - 5 instant template buttons (直線 / 繞左 / 繞右 / 上方落下 / 外側包圍)
    /// - Live 3D rotating isometric preview canvas with animated projectile simulation
    /// - Live 2D top-down interactive pointer-drag node editor (drag 起點 / 轉折1 / 轉折2 / 目標)
    /// - Node height slider (0-20m), route rename InputField & one-click bind to Viper
    /// </summary>
    public class BorderTrajectoryLabUI : MonoBehaviour
    {
        private sealed class TopDownDragSurface : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
        {
            public Action<PointerEventData> OnDown;
            public Action<PointerEventData> OnMove;
            public Action<PointerEventData> OnUp;
            public void OnPointerDown(PointerEventData eventData) => OnDown?.Invoke(eventData);
            public void OnDrag(PointerEventData eventData) => OnMove?.Invoke(eventData);
            public void OnPointerUp(PointerEventData eventData) => OnUp?.Invoke(eventData);
        }

        private const int PreviewW = 432;
        private const int PreviewH = 248;
        private const int TopW = 280;
        private const int TopH = 216;

        private Font _font;
        private Sprite _whiteSprite;
        private Action<string> _notify;

        private int _activePathIndex;
        private int _selectedPointIndex = 1;
        private int _draggingPoint = -1;
        private float _rotationRad = 0.45f;
        private bool _simulating;
        private float _simElapsed;
        private const float SimDuration = 1.8f;

        private Texture2D _previewTex;
        private Texture2D _topTex;
        private Color32[] _previewPixels;
        private Color32[] _topPixels;
        private RawImage _previewImg;
        private RawImage _topImg;
        private RectTransform _topRect;

        private Text _routeTitleText;
        private InputField _nameInput;
        private Slider _rotSlider;
        private Slider _heightSlider;
        private Text _heightValueText;
        private Text _pointCoordText;
        private readonly Image[] _pointBtnBgs = new Image[4];
        private readonly Text[] _pointBtnTexts = new Text[4];
        private bool _suppressCallbacks;

        private static readonly Color32 BgCol = new Color32(16, 27, 41, 255);
        private static readonly Color32 GridCol = new Color32(44, 65, 84, 255);
        private static readonly Color32 AxisCol = new Color32(72, 102, 126, 255);
        private static readonly Color32 CyanCol = new Color32(56, 232, 198, 255);
        private static readonly Color32 DropCol = new Color32(56, 150, 150, 255);
        private static readonly Color32 WhiteCol = new Color32(234, 246, 255, 255);
        private static readonly Color32 SteelCol = new Color32(107, 139, 164, 255);
        private static readonly Color32 SimOrbCol = new Color32(255, 220, 110, 255);

        public void Build(RectTransform parent, Font font, Sprite whiteSprite, Action<string> notify)
        {
            _font = font;
            _whiteSprite = whiteSprite;
            _notify = notify;

            _previewTex = new Texture2D(PreviewW, PreviewH, TextureFormat.RGBA32, false) { filterMode = FilterMode.Bilinear };
            _topTex = new Texture2D(TopW, TopH, TextureFormat.RGBA32, false) { filterMode = FilterMode.Bilinear };
            _previewPixels = new Color32[PreviewW * PreviewH];
            _topPixels = new Color32[TopW * TopH];

            // Header
            MakeLabel(parent, "TRAJECTORY LAB // 彈道規劃實驗室（最多 8 組自訂折線，毒蛇實戰即時沿路線飛行）", 12, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(0f, -2f), new Vector2(740f, 18f));

            // Row 1: Route selector + New + Simulate + Delete + Bind Viper
            MakeBtn(parent, "‹", new Vector2(0f, -26f), new Vector2(32f, 32f), false, () =>
            {
                int count = TrajectoryPlan.CustomPaths.Count;
                if (count > 0) _activePathIndex = (_activePathIndex - 1 + count) % count;
                StopSim();
                RefreshAll();
            });

            RectTransform titleBox = MakePanel(parent, new Vector2(36f, -26f), new Vector2(186f, 32f), GameConfig.PanelBg);
            _routeTitleText = MakeLabel(titleBox, "1/1 繞側路線", 13, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleCenter, Vector2.zero, new Vector2(186f, 32f));

            MakeBtn(parent, "›", new Vector2(226f, -26f), new Vector2(32f, 32f), false, () =>
            {
                int count = TrajectoryPlan.CustomPaths.Count;
                if (count > 0) _activePathIndex = (_activePathIndex + 1) % count;
                StopSim();
                RefreshAll();
            });

            MakeBtn(parent, "＋ 新路線", new Vector2(266f, -26f), new Vector2(88f, 32f), false, () =>
            {
                CustomTrajectoryPath added = TrajectoryPlan.AddCustomPath();
                if (added == null)
                {
                    _notify?.Invoke("最多保存 8 組路線");
                    return;
                }
                _activePathIndex = TrajectoryPlan.CustomPaths.Count - 1;
                StopSim();
                RefreshAll();
                _notify?.Invoke($"已建立路線：{added.name}");
            });

            MakeBtn(parent, "▷ 模擬路線", new Vector2(360f, -26f), new Vector2(98f, 32f), true, StartSim);

            MakeBtn(parent, "刪除", new Vector2(464f, -26f), new Vector2(62f, 32f), false, () =>
            {
                if (!TrajectoryPlan.DeleteCustomPath(_activePathIndex))
                {
                    _notify?.Invoke("至少須保留 1 組路線");
                    return;
                }
                _activePathIndex = Mathf.Clamp(_activePathIndex, 0, TrajectoryPlan.CustomPaths.Count - 1);
                StopSim();
                RefreshAll();
                _notify?.Invoke("已刪除路線");
            });

            MakeBtn(parent, "套用至毒蛇 (Viper)", new Vector2(534f, -26f), new Vector2(196f, 32f), true, BindCurrentToViper);

            // Row 2: 5 Preset Templates
            MakeLabel(parent, "套用範本：", 12, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.MiddleLeft, new Vector2(0f, -64f), new Vector2(72f, 28f));

            for (int i = 0; i < TrajectoryPlan.Templates.Length; i++)
            {
                string tplId = TrajectoryPlan.Templates[i].Id;
                string tplName = TrajectoryPlan.Templates[i].DisplayName;
                MakeBtn(parent, tplName, new Vector2(74f + i * 130f, -64f), new Vector2(122f, 28f), false, () =>
                {
                    TrajectoryPlan.ApplyTemplate(_activePathIndex, tplId);
                    StopSim();
                    RefreshAll();
                    _notify?.Invoke($"已套用「{tplName}」範本");
                });
            }

            // Left Visual: 3D Isometric Preview Canvas + Rotation Slider
            RectTransform leftCard = MakePanel(parent, new Vector2(0f, -100f), new Vector2(436f, 294f), GameConfig.PanelBg);
            MakeLabel(leftCard, "3D 立體預覽（起點 → 轉折 1 → 轉折 2 → 目標）", 11, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.UpperLeft, new Vector2(8f, -4f), new Vector2(420f, 16f));

            var prevGo = new GameObject("PreviewCanvas");
            RectTransform prevRect = prevGo.AddComponent<RectTransform>();
            prevRect.SetParent(leftCard, false);
            prevRect.anchorMin = new Vector2(0f, 1f);
            prevRect.anchorMax = new Vector2(0f, 1f);
            prevRect.pivot = new Vector2(0f, 1f);
            prevRect.anchoredPosition = new Vector2(2f, -20f);
            prevRect.sizeDelta = new Vector2(PreviewW, PreviewH);
            _previewImg = prevGo.AddComponent<RawImage>();
            _previewImg.texture = _previewTex;

            MakeLabel(leftCard, "預覽角度", 12, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(8f, -271f), new Vector2(68f, 20f));
            _rotSlider = MakeSlider(leftCard, new Vector2(78f, -274f), new Vector2(348f, 16f), -3.14f, 3.14f, _rotationRad);
            _rotSlider.onValueChanged.AddListener(v =>
            {
                _rotationRad = v;
                RedrawCanvases(_simulating ? Mathf.Clamp01(_simElapsed / SimDuration) : -1f);
            });

            // Right Visual: 2D Top-Down Interactive Drag Editor
            RectTransform rightCard = MakePanel(parent, new Vector2(446f, -100f), new Vector2(284f, 294f), GameConfig.PanelBg);
            MakeLabel(rightCard, "俯視編輯 · 按住拖曳節點調整水平位置", 11, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.UpperLeft, new Vector2(8f, -4f), new Vector2(268f, 16f));

            var topGo = new GameObject("TopDownEditorCanvas");
            _topRect = topGo.AddComponent<RectTransform>();
            _topRect.SetParent(rightCard, false);
            _topRect.anchorMin = new Vector2(0f, 1f);
            _topRect.anchorMax = new Vector2(0f, 1f);
            _topRect.pivot = new Vector2(0f, 1f);
            _topRect.anchoredPosition = new Vector2(2f, -22f);
            _topRect.sizeDelta = new Vector2(TopW, TopH);
            _topImg = topGo.AddComponent<RawImage>();
            _topImg.texture = _topTex;
            _topImg.raycastTarget = true;

            TopDownDragSurface drag = topGo.AddComponent<TopDownDragSurface>();
            drag.OnDown = HandleTopDownPointerDown;
            drag.OnMove = HandleTopDownDrag;
            drag.OnUp = HandleTopDownPointerUp;

            _pointCoordText = MakeLabel(rightCard, "節點：轉折 1   X -6.0  Y 1.0  Z -5.0", 12, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleCenter, new Vector2(4f, -242f), new Vector2(276f, 22f));
            MakeLabel(rightCard, "上方 = 目標 (-Z) · 下方 = 起點 (0)", 11, FontStyle.Normal, GameConfig.MutedSteel,
                TextAnchor.MiddleCenter, new Vector2(4f, -266f), new Vector2(276f, 20f));

            // Bottom Properties Row: Name InputField, Node Selector Buttons, Node Height Slider
            RectTransform propBar = MakePanel(parent, new Vector2(0f, -402f), new Vector2(730f, 96f), GameConfig.PanelBg);

            MakeLabel(propBar, "路線名稱", 12, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.MiddleLeft, new Vector2(12f, -10f), new Vector2(68f, 28f));
            _nameInput = MakeInputField(propBar, new Vector2(82f, -10f), new Vector2(180f, 28f));
            _nameInput.characterLimit = 30;
            _nameInput.onEndEdit.AddListener(txt =>
            {
                if (_suppressCallbacks) return;
                TrajectoryPlan.RenameCustomPath(_activePathIndex, txt);
                RefreshAll();
            });

            MakeLabel(propBar, "選擇節點", 12, FontStyle.Bold, GameConfig.MutedSteel,
                TextAnchor.MiddleLeft, new Vector2(276f, -10f), new Vector2(68f, 28f));
            string[] nodeLabels = { "起點", "轉折 1", "轉折 2", "目標" };
            for (int i = 0; i < 4; i++)
            {
                int idx = i;
                Button b = MakeBtn(propBar, nodeLabels[i], new Vector2(346f + i * 92f, -10f), new Vector2(86f, 28f), false, () =>
                {
                    _selectedPointIndex = idx;
                    RefreshAll();
                });
                _pointBtnBgs[i] = b.GetComponent<Image>();
                _pointBtnTexts[i] = b.GetComponentInChildren<Text>();
            }

            MakeLabel(propBar, "節點高度", 12, FontStyle.Bold, GameConfig.ColdWhite,
                TextAnchor.MiddleLeft, new Vector2(12f, -52f), new Vector2(68f, 28f));
            _heightSlider = MakeSlider(propBar, new Vector2(86f, -58f), new Vector2(540f, 18f), 0f, 20f, 1f);
            _heightValueText = MakeLabel(propBar, "1.0 m", 13, FontStyle.Bold, GameConfig.TacticalCyan,
                TextAnchor.MiddleRight, new Vector2(634f, -52f), new Vector2(82f, 28f));
            _heightSlider.onValueChanged.AddListener(val =>
            {
                if (_suppressCallbacks) return;
                float snapped = Mathf.Round(val * 2f) * 0.5f;
                CustomTrajectoryPath p = ActivePath;
                if (p == null) return;
                Vector3 pt = p.points[_selectedPointIndex];
                pt.y = snapped;
                TrajectoryPlan.SetCustomPathPoint(_activePathIndex, _selectedPointIndex, pt, true);
                _heightValueText.text = $"{snapped:0.0} m";
                UpdatePointReadout();
                RedrawCanvases(-1f);
            });

            RefreshAll();
        }

        private void OnDestroy()
        {
            if (_previewTex != null) Destroy(_previewTex);
            if (_topTex != null) Destroy(_topTex);
        }

        private void Update()
        {
            if (!_simulating) return;
            _simElapsed += Time.unscaledDeltaTime;
            float t = Mathf.Clamp01(_simElapsed / SimDuration);
            RedrawCanvases(t);
            if (t >= 1f)
            {
                _simulating = false;
            }
        }

        public void RefreshAll()
        {
            List<CustomTrajectoryPath> list = TrajectoryPlan.CustomPaths;
            if (list.Count == 0) return;
            _activePathIndex = Mathf.Clamp(_activePathIndex, 0, list.Count - 1);
            CustomTrajectoryPath path = list[_activePathIndex];

            _suppressCallbacks = true;
            if (_routeTitleText != null) _routeTitleText.text = $"{_activePathIndex + 1}/{list.Count}  {path.name}";
            if (_nameInput != null) _nameInput.text = path.name;

            float y = path.points[_selectedPointIndex].y;
            if (_heightSlider != null) _heightSlider.value = y;
            if (_heightValueText != null) _heightValueText.text = $"{y:0.0} m";

            for (int i = 0; i < 4; i++)
            {
                bool active = i == _selectedPointIndex;
                if (_pointBtnBgs[i] != null)
                    _pointBtnBgs[i].color = active ? GameConfig.TacticalCyan : GameConfig.PanelBgDark;
                if (_pointBtnTexts[i] != null)
                    _pointBtnTexts[i].color = active ? new Color(0.04f, 0.08f, 0.12f, 1f) : GameConfig.ColdWhite;
            }
            _suppressCallbacks = false;

            UpdatePointReadout();
            RedrawCanvases(_simulating ? Mathf.Clamp01(_simElapsed / SimDuration) : -1f);
        }

        private CustomTrajectoryPath ActivePath
        {
            get
            {
                List<CustomTrajectoryPath> list = TrajectoryPlan.CustomPaths;
                if (list.Count == 0) return null;
                _activePathIndex = Mathf.Clamp(_activePathIndex, 0, list.Count - 1);
                return list[_activePathIndex];
            }
        }

        private void BindCurrentToViper()
        {
            CustomTrajectoryPath p = ActivePath;
            TriggerArmory armory = GameManager.Instance?.TriggerArmory;
            if (p == null || armory == null) return;
            WeaponTuneConfig cfg = armory.GetWeaponConfig(TriggerType.Viper).Clone();
            cfg.routeSource = "custom";
            cfg.pathId = p.id;
            armory.SetWeaponConfig(TriggerType.Viper, cfg);
            _notify?.Invoke($"毒蛇 (Viper) 已切換自訂路線：{p.name}");
        }

        private void StartSim()
        {
            _simulating = true;
            _simElapsed = 0f;
            RedrawCanvases(0f);
        }

        private void StopSim()
        {
            _simulating = false;
            _simElapsed = 0f;
        }

        private void UpdatePointReadout()
        {
            CustomTrajectoryPath p = ActivePath;
            if (p == null || _pointCoordText == null) return;
            string[] names = { "起點", "轉折 1", "轉折 2", "目標" };
            Vector3 v = p.points[_selectedPointIndex];
            _pointCoordText.text = $"{names[_selectedPointIndex]}   X {v.x:0.0}   Y {v.y:0.0}   Z {v.z:0.0}";
        }

        #region Top-Down Pointer Drag

        private void HandleTopDownPointerDown(PointerEventData ev)
        {
            CustomTrajectoryPath p = ActivePath;
            if (p == null || _topRect == null) return;
            if (!TryPointerToTopPixel(ev, out Vector2 px)) return;

            StopSim();
            int bestIdx = -1;
            float bestDist = 26f;
            for (int i = 0; i < 4; i++)
            {
                Vector2 np = WorldToTopPixel(p.points[i]);
                float d = Vector2.Distance(px, np);
                if (d < bestDist)
                {
                    bestDist = d;
                    bestIdx = i;
                }
            }

            if (bestIdx >= 0)
            {
                _selectedPointIndex = bestIdx;
                _draggingPoint = bestIdx;
                RefreshAll();
            }
        }

        private void HandleTopDownDrag(PointerEventData ev)
        {
            if (_draggingPoint < 0) return;
            CustomTrajectoryPath p = ActivePath;
            if (p == null || !TryPointerToTopPixel(ev, out Vector2 px)) return;

            // Convert top-down pixel back to trajectory local (x in [-25,25], z in [-30,5])
            float wx = (px.x - TopW * 0.5f) / 4.8f;
            // In Texture2D y=0 is bottom (origin z=0 near bottom y=38), y increases upward toward target (z=-20.. -30)
            float wz = -(px.y - 38f) / 5.2f;

            Vector3 pt = p.points[_draggingPoint];
            pt.x = Mathf.Clamp(Mathf.Round(wx * 2f) * 0.5f, -25f, 25f);
            pt.z = Mathf.Clamp(Mathf.Round(wz * 2f) * 0.5f, -30f, 5f);
            TrajectoryPlan.SetCustomPathPoint(_activePathIndex, _draggingPoint, pt, false);
            UpdatePointReadout();
            RedrawCanvases(-1f);
        }

        private void HandleTopDownPointerUp(PointerEventData ev)
        {
            if (_draggingPoint >= 0)
            {
                TrajectoryPlan.SaveCustomPaths();
                _draggingPoint = -1;
            }
        }

        private bool TryPointerToTopPixel(PointerEventData ev, out Vector2 pixelPos)
        {
            pixelPos = Vector2.zero;
            if (!RectTransformUtility.ScreenPointToLocalPointInRectangle(_topRect, ev.position, ev.pressEventCamera, out Vector2 local))
                return false;
            Rect r = _topRect.rect;
            float u = Mathf.Clamp01((local.x - r.xMin) / Mathf.Max(1f, r.width));
            float v = Mathf.Clamp01((local.y - r.yMin) / Mathf.Max(1f, r.height));
            pixelPos = new Vector2(u * TopW, v * TopH);
            return true;
        }

        private static Vector2 WorldToTopPixel(Vector3 pt)
        {
            return new Vector2(TopW * 0.5f + pt.x * 4.8f, 38f - pt.z * 5.2f);
        }

        #endregion

        #region Software Canvas Rasterizer (3D Preview + 2D Top-Down)

        private void RedrawCanvases(float simProgress)
        {
            CustomTrajectoryPath path = ActivePath;
            if (path == null || _previewTex == null || _topTex == null) return;

            Draw3DPreview(path.points, simProgress);
            Draw2DTopDown(path.points, simProgress);
        }

        private void Draw3DPreview(Vector3[] pts, float simProgress)
        {
            FillRect(_previewPixels, BgCol);

            float c = Mathf.Cos(_rotationRad);
            float s = Mathf.Sin(_rotationRad);
            Vector2 Project(Vector3 v)
            {
                float xx = v.x * c - v.z * s;
                float zz = v.x * s + v.z * c;
                // Texture2D y=0 is bottom
                return new Vector2(PreviewW * 0.5f + xx * 6.8f, 88f - zz * 3.4f + v.y * 6.2f);
            }

            // Isometric floor grid
            for (int n = -25; n <= 25; n += 5)
            {
                Color32 col = n == 0 ? AxisCol : GridCol;
                DrawLine(_previewPixels, PreviewW, PreviewH, Project(new Vector3(n, 0f, -25f)), Project(new Vector3(n, 0f, 5f)), col, 1);
                DrawLine(_previewPixels, PreviewW, PreviewH, Project(new Vector3(-25f, 0f, n - 10f)), Project(new Vector3(25f, 0f, n - 10f)), col, 1);
            }

            // Drop-lines from each point to ground y=0 so height is immediately legible
            for (int i = 0; i < pts.Length; i++)
            {
                Vector2 g = Project(new Vector3(pts[i].x, 0f, pts[i].z));
                Vector2 p = Project(pts[i]);
                DrawLine(_previewPixels, PreviewW, PreviewH, g, p, DropCol, 1);
                DrawCircle(_previewPixels, PreviewW, PreviewH, g, 2, DropCol);
            }

            // Polyline path
            for (int i = 0; i < pts.Length - 1; i++)
            {
                DrawLine(_previewPixels, PreviewW, PreviewH, Project(pts[i]), Project(pts[i + 1]), CyanCol, 2);
            }

            // Control nodes
            for (int i = 0; i < pts.Length; i++)
            {
                Vector2 q = Project(pts[i]);
                bool sel = i == _selectedPointIndex;
                if (sel) DrawRing(_previewPixels, PreviewW, PreviewH, q, 10, CyanCol);
                DrawCircle(_previewPixels, PreviewW, PreviewH, q, sel ? 6 : 4, sel ? CyanCol : WhiteCol);
            }

            // Animated simulation projectile
            if (simProgress >= 0f)
            {
                Vector3 simPos = TrajectoryPlan.SamplePolyline(pts, simProgress);
                Vector2 sq = Project(simPos);
                DrawRing(_previewPixels, PreviewW, PreviewH, sq, 8, CyanCol);
                DrawCircle(_previewPixels, PreviewW, PreviewH, sq, 5, SimOrbCol);
            }

            _previewTex.SetPixels32(_previewPixels);
            _previewTex.Apply(false);
        }

        private void Draw2DTopDown(Vector3[] pts, float simProgress)
        {
            FillRect(_topPixels, BgCol);

            // Grid lines
            for (int x = -25; x <= 25; x += 5)
            {
                Vector2 a = WorldToTopPixel(new Vector3(x, 0f, 5f));
                Vector2 b = WorldToTopPixel(new Vector3(x, 0f, -30f));
                DrawLine(_topPixels, TopW, TopH, a, b, x == 0 ? AxisCol : GridCol, 1);
            }
            for (int z = -30; z <= 5; z += 5)
            {
                Vector2 a = WorldToTopPixel(new Vector3(-25f, 0f, z));
                Vector2 b = WorldToTopPixel(new Vector3(25f, 0f, z));
                DrawLine(_topPixels, TopW, TopH, a, b, z == 0 ? AxisCol : GridCol, 1);
            }

            // Polyline
            for (int i = 0; i < pts.Length - 1; i++)
            {
                DrawLine(_topPixels, TopW, TopH, WorldToTopPixel(pts[i]), WorldToTopPixel(pts[i + 1]), CyanCol, 2);
            }

            // Control nodes
            for (int i = 0; i < pts.Length; i++)
            {
                Vector2 q = WorldToTopPixel(pts[i]);
                bool sel = i == _selectedPointIndex;
                DrawCircle(_topPixels, TopW, TopH, q, sel ? 8 : 6, sel ? WhiteCol : SteelCol);
                DrawCircle(_topPixels, TopW, TopH, q, sel ? 6 : 4, sel ? CyanCol : BgCol);
            }

            if (simProgress >= 0f)
            {
                Vector3 simPos = TrajectoryPlan.SamplePolyline(pts, simProgress);
                DrawCircle(_topPixels, TopW, TopH, WorldToTopPixel(simPos), 5, SimOrbCol);
            }

            _topTex.SetPixels32(_topPixels);
            _topTex.Apply(false);
        }

        private static void FillRect(Color32[] buf, Color32 col)
        {
            for (int i = 0; i < buf.Length; i++) buf[i] = col;
        }

        private static void SetPx(Color32[] buf, int w, int h, int x, int y, Color32 col)
        {
            if (x >= 0 && x < w && y >= 0 && y < h) buf[y * w + x] = col;
        }

        private static void DrawLine(Color32[] buf, int w, int h, Vector2 a, Vector2 b, Color32 col, int thickness)
        {
            int steps = Mathf.Max(1, Mathf.CeilToInt(Vector2.Distance(a, b)));
            int r = thickness > 1 ? 1 : 0;
            for (int i = 0; i <= steps; i++)
            {
                float t = (float)i / steps;
                int cx = Mathf.RoundToInt(Mathf.Lerp(a.x, b.x, t));
                int cy = Mathf.RoundToInt(Mathf.Lerp(a.y, b.y, t));
                for (int dy = -r; dy <= r; dy++)
                    for (int dx = -r; dx <= r; dx++)
                        SetPx(buf, w, h, cx + dx, cy + dy, col);
            }
        }

        private static void DrawCircle(Color32[] buf, int w, int h, Vector2 center, int radius, Color32 col)
        {
            int cx = Mathf.RoundToInt(center.x);
            int cy = Mathf.RoundToInt(center.y);
            int r2 = radius * radius;
            for (int dy = -radius; dy <= radius; dy++)
                for (int dx = -radius; dx <= radius; dx++)
                    if (dx * dx + dy * dy <= r2)
                        SetPx(buf, w, h, cx + dx, cy + dy, col);
        }

        private static void DrawRing(Color32[] buf, int w, int h, Vector2 center, int radius, Color32 col)
        {
            int cx = Mathf.RoundToInt(center.x);
            int cy = Mathf.RoundToInt(center.y);
            int rOut = radius * radius;
            int rIn = (radius - 2) * (radius - 2);
            for (int dy = -radius; dy <= radius; dy++)
                for (int dx = -radius; dx <= radius; dx++)
                {
                    int d2 = dx * dx + dy * dy;
                    if (d2 <= rOut && d2 >= rIn)
                        SetPx(buf, w, h, cx + dx, cy + dy, col);
                }
        }

        #endregion

        #region Local uGUI Primitives

        private RectTransform MakePanel(Transform parent, Vector2 pos, Vector2 size, Color bg)
        {
            var go = new GameObject("Panel");
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = new Vector2(0f, 1f);
            rt.anchorMax = new Vector2(0f, 1f);
            rt.pivot = new Vector2(0f, 1f);
            rt.anchoredPosition = pos;
            rt.sizeDelta = size;
            Image img = go.AddComponent<Image>();
            img.color = bg;
            Outline o = go.AddComponent<Outline>();
            o.effectColor = GameConfig.SteelBorder;
            o.effectDistance = new Vector2(1f, -1f);
            return rt;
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

        private Button MakeBtn(Transform parent, string label, Vector2 pos, Vector2 size, bool accent, Action onClick)
        {
            RectTransform rt = MakePanel(parent, pos, size, accent ? GameConfig.TacticalCyan : GameConfig.PanelBgDark);
            Button btn = rt.gameObject.AddComponent<Button>();
            btn.targetGraphic = rt.GetComponent<Image>();
            if (onClick != null) btn.onClick.AddListener(() => onClick());
            MakeLabel(rt, label, 12, FontStyle.Bold, accent ? new Color(0.04f, 0.08f, 0.12f, 1f) : GameConfig.ColdWhite,
                TextAnchor.MiddleCenter, Vector2.zero, size);
            return btn;
        }

        private Slider MakeSlider(Transform parent, Vector2 pos, Vector2 size, float min, float max, float val)
        {
            var go = new GameObject("Slider");
            RectTransform rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            rt.anchorMin = new Vector2(0f, 1f);
            rt.anchorMax = new Vector2(0f, 1f);
            rt.pivot = new Vector2(0f, 1f);
            rt.anchoredPosition = pos;
            rt.sizeDelta = size;

            var bg = new GameObject("Bg");
            RectTransform bgRt = bg.AddComponent<RectTransform>();
            bgRt.SetParent(rt, false);
            bgRt.anchorMin = new Vector2(0f, 0.35f);
            bgRt.anchorMax = new Vector2(1f, 0.65f);
            bgRt.offsetMin = Vector2.zero;
            bgRt.offsetMax = Vector2.zero;
            bg.AddComponent<Image>().color = new Color(0.18f, 0.27f, 0.36f, 1f);

            var fillArea = new GameObject("FillArea");
            RectTransform faRt = fillArea.AddComponent<RectTransform>();
            faRt.SetParent(rt, false);
            faRt.anchorMin = new Vector2(0f, 0.35f);
            faRt.anchorMax = new Vector2(1f, 0.65f);
            faRt.offsetMin = Vector2.zero;
            faRt.offsetMax = Vector2.zero;

            var fill = new GameObject("Fill");
            RectTransform fRt = fill.AddComponent<RectTransform>();
            fRt.SetParent(faRt, false);
            fRt.anchorMin = Vector2.zero;
            fRt.anchorMax = Vector2.one;
            fRt.offsetMin = Vector2.zero;
            fRt.offsetMax = Vector2.zero;
            Image fImg = fill.AddComponent<Image>();
            fImg.sprite = _whiteSprite;
            fImg.color = GameConfig.TacticalCyan;

            var handleArea = new GameObject("HandleArea");
            RectTransform haRt = handleArea.AddComponent<RectTransform>();
            haRt.SetParent(rt, false);
            haRt.anchorMin = Vector2.zero;
            haRt.anchorMax = Vector2.one;
            haRt.offsetMin = new Vector2(6f, 0f);
            haRt.offsetMax = new Vector2(-6f, 0f);

            var handle = new GameObject("Handle");
            RectTransform hRt = handle.AddComponent<RectTransform>();
            hRt.SetParent(haRt, false);
            hRt.sizeDelta = new Vector2(12f, size.y);
            Image hImg = handle.AddComponent<Image>();
            hImg.color = GameConfig.ColdWhite;

            Slider sl = go.AddComponent<Slider>();
            sl.fillRect = fRt;
            sl.handleRect = hRt;
            sl.targetGraphic = hImg;
            sl.minValue = min;
            sl.maxValue = max;
            sl.value = val;
            return sl;
        }

        private InputField MakeInputField(Transform parent, Vector2 pos, Vector2 size)
        {
            RectTransform rt = MakePanel(parent, pos, size, GameConfig.PanelBgDark);
            InputField field = rt.gameObject.AddComponent<InputField>();

            var textGo = new GameObject("Text");
            RectTransform tRt = textGo.AddComponent<RectTransform>();
            tRt.SetParent(rt, false);
            tRt.anchorMin = Vector2.zero;
            tRt.anchorMax = Vector2.one;
            tRt.offsetMin = new Vector2(8f, 2f);
            tRt.offsetMax = new Vector2(-8f, -2f);
            Text t = textGo.AddComponent<Text>();
            t.font = _font;
            t.fontSize = 13;
            t.color = GameConfig.ColdWhite;
            t.alignment = TextAnchor.MiddleLeft;
            t.supportRichText = false;

            field.textComponent = t;
            return field;
        }

        #endregion
    }
}
