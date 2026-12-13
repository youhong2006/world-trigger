using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    [Serializable]
    public class CustomTrajectoryPath
    {
        public string id = "route-1";
        public string name = "繞側路線";
        // 4 control points in local trajectory-lab coordinates:
        // x in [-25, 25] (lateral), y in [0, 20] (height), z in [-30, 5] (depth: 0 = origin, -20 = target)
        public Vector3[] points = new[]
        {
            new Vector3(0f, 1f, 0f),
            new Vector3(-6f, 1f, -5f),
            new Vector3(-6f, 1f, -14f),
            new Vector3(0f, 1f, -20f)
        };

        public CustomTrajectoryPath Clone()
        {
            var copy = new CustomTrajectoryPath
            {
                id = id,
                name = name,
                points = new Vector3[4]
            };
            for (int i = 0; i < 4; i++)
            {
                copy.points[i] = (points != null && i < points.Length) ? points[i] : Vector3.zero;
            }
            return copy;
        }
    }

    public sealed class BulletGuidanceData
    {
        public TriggerType Type;
        public List<Vector3> Waypoints = new List<Vector3>();
        public int WaypointIndex;
        public float TotalLength = 1f;
        public Vector3 TrackedPoint;
        public WeaponTuneConfig Params;
    }

    /// <summary>
    /// Full 1:1 Unity port of src/trajectory-plan.js and src/bullet-guidance.js:
    /// - 5 named polyline templates (direct, left, right, above, flank)
    /// - Up to 8 persistent user-editable 4-point 3D custom routes saved to PlayerPrefs
    /// - Exact Viper preset/custom waypoint projection and Hound 8-route + 3-stage tracking guidance
    /// </summary>
    public static class TrajectoryPlan
    {
        private const string DraftsPrefsKey = "mikado_tactical_drafts_v1";
        public const int MaxCustomPaths = 8;

        public readonly struct TrajectoryPreset
        {
            public readonly string Id;
            public readonly string DisplayName;
            public readonly Vector3[] LocalPoints;

            public TrajectoryPreset(string id, string displayName, Vector3[] localPoints)
            {
                Id = id;
                DisplayName = displayName;
                LocalPoints = localPoints;
            }
        }

        [Serializable]
        private class DraftSaveBlob
        {
            public List<CustomTrajectoryPath> paths = new List<CustomTrajectoryPath>();
        }

        public static readonly TrajectoryPreset[] Templates =
        {
            new TrajectoryPreset(
                "direct",
                "直線",
                new[]
                {
                    new Vector3(0f, 1f, 0f),
                    new Vector3(0f, 1f, -6f),
                    new Vector3(0f, 1f, -12f),
                    new Vector3(0f, 1f, -20f)
                }),
            new TrajectoryPreset(
                "left",
                "繞左",
                new[]
                {
                    new Vector3(0f, 1f, 0f),
                    new Vector3(-6f, 1f, -5f),
                    new Vector3(-6f, 1f, -14f),
                    new Vector3(0f, 1f, -20f)
                }),
            new TrajectoryPreset(
                "right",
                "繞右",
                new[]
                {
                    new Vector3(0f, 1f, 0f),
                    new Vector3(6f, 1f, -5f),
                    new Vector3(6f, 1f, -14f),
                    new Vector3(0f, 1f, -20f)
                }),
            new TrajectoryPreset(
                "above",
                "上方落下",
                new[]
                {
                    new Vector3(0f, 1f, 0f),
                    new Vector3(0f, 10f, -5f),
                    new Vector3(0f, 10f, -16f),
                    new Vector3(0f, 1f, -20f)
                }),
            new TrajectoryPreset(
                "flank",
                "外側包圍",
                new[]
                {
                    new Vector3(0f, 1f, 0f),
                    new Vector3(-9f, 3f, -6f),
                    new Vector3(-9f, 3f, -24f),
                    new Vector3(0f, 1f, -20f)
                })
        };

        public static readonly (string id, string label)[] HoundRouteOptions =
        {
            ("direct", "直線"),
            ("left", "左繞"),
            ("right", "右繞"),
            ("above", "上拋"),
            ("cross", "交叉"),
            ("fan", "扇形"),
            ("pincer", "夾擊"),
            ("surround", "包圍")
        };

        public static readonly (string id, string label)[] TrackingModeOptions =
        {
            ("high", "高"),
            ("medium", "中"),
            ("low", "低"),
            ("high-low-low", "高低低"),
            ("low-high-low", "低高低"),
            ("low-low-high", "低低高"),
            ("custom", "自訂")
        };

        public static readonly (string id, string label, float speed)[] SpeedPresetOptions =
        {
            ("high", "高", 155f),
            ("medium", "中", 110f),
            ("low", "低", 65f)
        };

        private static List<CustomTrajectoryPath> _customPaths;

        public static event Action OnCustomPathsChanged;

        public static IReadOnlyList<TrajectoryPreset> Presets => Templates;

        public static List<CustomTrajectoryPath> CustomPaths
        {
            get
            {
                if (_customPaths == null) LoadCustomPaths();
                return _customPaths;
            }
        }

        public static void LoadCustomPaths()
        {
            _customPaths = new List<CustomTrajectoryPath>();
            try
            {
                if (PlayerPrefs.HasKey(DraftsPrefsKey))
                {
                    string json = PlayerPrefs.GetString(DraftsPrefsKey, string.Empty);
                    if (!string.IsNullOrEmpty(json))
                    {
                        DraftSaveBlob blob = JsonUtility.FromJson<DraftSaveBlob>(json);
                        if (blob != null && blob.paths != null)
                        {
                            for (int i = 0; i < blob.paths.Count && _customPaths.Count < MaxCustomPaths; i++)
                            {
                                CustomTrajectoryPath p = SanitizeCustomPath(blob.paths[i], i);
                                if (p != null) _customPaths.Add(p);
                            }
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[BORDER] Failed to load trajectory drafts: {ex.Message}");
            }

            if (_customPaths.Count == 0)
            {
                _customPaths.Add(new CustomTrajectoryPath
                {
                    id = "route-1",
                    name = "繞側路線",
                    points = (Vector3[])GetPreset("left").LocalPoints.Clone()
                });
            }
        }

        public static void SaveCustomPaths()
        {
            if (_customPaths == null) LoadCustomPaths();
            try
            {
                var blob = new DraftSaveBlob { paths = _customPaths };
                PlayerPrefs.SetString(DraftsPrefsKey, JsonUtility.ToJson(blob));
                PlayerPrefs.Save();
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[BORDER] Failed to save trajectory drafts: {ex.Message}");
            }
            OnCustomPathsChanged?.Invoke();
        }

        public static CustomTrajectoryPath FindCustomPath(string id)
        {
            if (string.IsNullOrEmpty(id)) return null;
            List<CustomTrajectoryPath> list = CustomPaths;
            for (int i = 0; i < list.Count; i++)
            {
                if (string.Equals(list[i].id, id, StringComparison.Ordinal)) return list[i];
            }
            return null;
        }

        public static CustomTrajectoryPath AddCustomPath()
        {
            List<CustomTrajectoryPath> list = CustomPaths;
            if (list.Count >= MaxCustomPaths) return null;

            string uid = "route-" + (DateTime.UtcNow.Ticks % 1000000).ToString("x");
            var created = new CustomTrajectoryPath
            {
                id = uid,
                name = $"新路線 {list.Count + 1}",
                points = (Vector3[])GetPreset("direct").LocalPoints.Clone()
            };
            list.Add(created);
            SaveCustomPaths();
            return created;
        }

        public static bool DeleteCustomPath(int index)
        {
            List<CustomTrajectoryPath> list = CustomPaths;
            if (list.Count <= 1 || index < 0 || index >= list.Count) return false;
            list.RemoveAt(index);
            SaveCustomPaths();
            return true;
        }

        public static void ApplyTemplate(int pathIndex, string templateId)
        {
            List<CustomTrajectoryPath> list = CustomPaths;
            if (pathIndex < 0 || pathIndex >= list.Count) return;
            TrajectoryPreset tpl = GetPreset(templateId);
            list[pathIndex].points = (Vector3[])tpl.LocalPoints.Clone();
            SaveCustomPaths();
        }

        public static void RenameCustomPath(int pathIndex, string newName)
        {
            List<CustomTrajectoryPath> list = CustomPaths;
            if (pathIndex < 0 || pathIndex >= list.Count) return;
            string clean = string.IsNullOrWhiteSpace(newName) ? "未命名路線" : newName.Trim();
            if (clean.Length > 30) clean = clean.Substring(0, 30);
            list[pathIndex].name = clean;
            SaveCustomPaths();
        }

        public static void SetCustomPathPoint(int pathIndex, int pointIndex, Vector3 pt, bool save = true)
        {
            List<CustomTrajectoryPath> list = CustomPaths;
            if (pathIndex < 0 || pathIndex >= list.Count) return;
            if (pointIndex < 0 || pointIndex >= 4) return;
            pt.x = Mathf.Clamp(pt.x, -25f, 25f);
            pt.y = Mathf.Clamp(pt.y, 0f, 20f);
            pt.z = Mathf.Clamp(pt.z, -30f, 5f);
            list[pathIndex].points[pointIndex] = pt;
            if (save) SaveCustomPaths();
        }

        public static string NormalizePresetId(string id)
        {
            if (string.IsNullOrWhiteSpace(id)) return "direct";
            string lower = id.Trim().ToLowerInvariant();
            return lower switch
            {
                "direct" or "straight" => "direct",
                "left" or "arc-left" => "left",
                "right" or "arc-right" => "right",
                "above" or "overhead-dive" => "above",
                "flank" or "pincer-envelope" or "surround" => "flank",
                _ => "direct"
            };
        }

        public static string NormalizePathId(string pathId)
        {
            if (string.IsNullOrWhiteSpace(pathId)) return "direct";
            if (FindCustomPath(pathId) != null) return pathId;
            return NormalizePresetId(pathId);
        }

        public static TrajectoryPreset GetPreset(string presetId)
        {
            string norm = NormalizePresetId(presetId);
            for (int i = 0; i < Templates.Length; i++)
            {
                if (Templates[i].Id == norm) return Templates[i];
            }
            return Templates[0];
        }

        public static string GetDisplayName(string pathId)
        {
            CustomTrajectoryPath custom = FindCustomPath(pathId);
            if (custom != null) return custom.name;
            return GetPreset(pathId).DisplayName;
        }

        public static string GetViperRouteDisplayName(WeaponTuneConfig cfg)
        {
            if (cfg == null) return "直線";
            if (string.Equals(cfg.routeSource, "custom", StringComparison.OrdinalIgnoreCase))
            {
                CustomTrajectoryPath custom = FindCustomPath(cfg.pathId);
                return custom != null ? custom.name : "路線已刪除";
            }
            return GetPreset(cfg.routePreset).DisplayName;
        }

        public static string GetHoundRouteDisplayName(string houndRoute)
        {
            for (int i = 0; i < HoundRouteOptions.Length; i++)
            {
                if (HoundRouteOptions[i].id == houndRoute) return HoundRouteOptions[i].label;
            }
            return "子彈從上方攻擊";
        }

        public static string GetTrackingDisplayName(string tracking)
        {
            for (int i = 0; i < TrackingModeOptions.Length; i++)
            {
                if (TrackingModeOptions[i].id == tracking) return TrackingModeOptions[i].label;
            }
            return "中";
        }

        public static Vector3 SamplePolyline(Vector3[] points, float t)
        {
            if (points == null || points.Length == 0) return Vector3.zero;
            if (points.Length == 1) return points[0];

            int segCount = points.Length - 1;
            float[] lengths = new float[segCount];
            float total = 0f;
            for (int i = 0; i < segCount; i++)
            {
                lengths[i] = Vector3.Distance(points[i], points[i + 1]);
                total += lengths[i];
            }
            if (total <= 0.0001f) return points[0];

            float dist = Mathf.Clamp01(t) * total;
            for (int i = 0; i < segCount; i++)
            {
                if (dist <= lengths[i] || i == segCount - 1)
                {
                    float r = lengths[i] > 0.00001f ? dist / lengths[i] : 0f;
                    return Vector3.Lerp(points[i], points[i + 1], r);
                }
                dist -= lengths[i];
            }
            return points[0];
        }

        public static float GetTrackingStrength(WeaponTuneConfig cfg, float progress)
        {
            if (cfg == null) return 0.5f;
            int stage = Mathf.Clamp(Mathf.FloorToInt(Mathf.Clamp01(progress) * 3f), 0, 2);

            if (string.Equals(cfg.tracking, "custom", StringComparison.OrdinalIgnoreCase))
            {
                if (cfg.trackingCustom != null && cfg.trackingCustom.Length == 3)
                    return Mathf.Clamp01(cfg.trackingCustom[stage]);
                return 0.5f;
            }

            return cfg.tracking switch
            {
                "high" => 1.0f,
                "low" => 0.08f,
                "high-low-low" => stage == 0 ? 1.0f : 0.08f,
                "low-high-low" => stage == 1 ? 1.0f : 0.08f,
                "low-low-high" => stage == 2 ? 1.0f : 0.08f,
                _ => 0.5f
            };
        }

        /// <summary>
        /// Exact Unity left-handed port of createGuidance() in src/bullet-guidance.js.
        /// Builds world-space waypoints for Viper (preset or custom 4-point route) and Hound (8 routes).
        /// </summary>
        public static BulletGuidanceData CreateGuidance(
            TriggerType type,
            WeaponTuneConfig cfg,
            Vector3 origin,
            Vector3 targetPoint,
            int bulletIndex = 0)
        {
            if (type != TriggerType.Viper && type != TriggerType.Hound) return null;

            Vector3 delta = targetPoint - origin;
            float distance = delta.magnitude;
            if (distance < 0.01f)
            {
                delta = Vector3.forward * 20f;
                distance = 20f;
            }
            Vector3 forward = delta / distance;
            float horiz = Mathf.Sqrt(delta.x * delta.x + delta.z * delta.z);
            // Right vector in Unity Left-Handed coordinate space: Cross(Up, Forward) = (forward.z, 0, -forward.x)
            Vector3 right = horiz > 0.0001f
                ? new Vector3(delta.z / horiz, 0f, -delta.x / horiz)
                : Vector3.right;

            var waypoints = new List<Vector3>(4);

            if (type == TriggerType.Viper)
            {
                Vector3[] source = null;
                if (cfg != null && string.Equals(cfg.routeSource, "custom", StringComparison.OrdinalIgnoreCase))
                {
                    CustomTrajectoryPath custom = FindCustomPath(cfg.pathId);
                    if (custom != null && custom.points != null && custom.points.Length == 4)
                        source = custom.points;
                }
                if (source == null)
                {
                    string presetKey = cfg != null ? cfg.routePreset : "direct";
                    source = GetPreset(presetKey).LocalPoints;
                }

                Vector3 first = source[0];
                Vector3 last = source[source.Length - 1];
                float span = last.z - first.z;

                for (int i = 1; i < source.Length; i++)
                {
                    Vector3 p = source[i];
                    float t = Mathf.Abs(span) > 0.0001f
                        ? (p.z - first.z) / span
                        : (float)i / (source.Length - 1);
                    Vector3 basePt = Vector3.LerpUnclamped(origin, targetPoint, t);
                    float side = p.x - (first.x + (last.x - first.x) * t);
                    float height = p.y - (first.y + (last.y - first.y) * t);
                    waypoints.Add(new Vector3(
                        basePt.x + right.x * side,
                        basePt.y + height,
                        basePt.z + right.z * side));
                }
            }
            else // Hound
            {
                string route = cfg != null ? cfg.houndRoute : "above";
                float angle = bulletIndex * 2.3999632297f;
                float offset = Mathf.Clamp(distance * 0.17f, 5f, 14f);
                float side = (bulletIndex & 1) == 0 ? 1f : -1f;
                Vector3 shift = route switch
                {
                    "direct" => Vector3.zero,
                    "above" => Vector3.up * offset,
                    "left" => -right * offset + Vector3.up * 1.5f,
                    "right" => right * offset + Vector3.up * 1.5f,
                    "cross" => right * (side * offset * 0.66f),
                    "fan" => right * (Mathf.Cos(angle) * offset) + Vector3.up * 1.2f,
                    "pincer" => right * (side * offset) + Vector3.up * 2f,
                    _ => right * (Mathf.Cos(angle) * offset) + forward * (Mathf.Sin(angle) * offset * 0.6f)
                        + Vector3.up * (4f + Mathf.Abs(Mathf.Sin(angle)) * 5f)
                };
                if (route != "direct")
                {
                    waypoints.Add(Vector3.Lerp(origin, targetPoint, 0.35f) + shift);
                    if (route == "cross") waypoints.Add(Vector3.Lerp(origin, targetPoint, 0.72f) - shift);
                    else if (route != "fan") waypoints.Add(targetPoint + shift);
                }
            }

            Vector3 prev = origin;
            float total = 0f;
            for (int i = 0; i < waypoints.Count; i++)
            {
                total += Vector3.Distance(prev, waypoints[i]);
                prev = waypoints[i];
            }
            if (type == TriggerType.Hound)
            {
                total += Vector3.Distance(prev, targetPoint);
            }

            return new BulletGuidanceData
            {
                Type = type,
                Waypoints = waypoints,
                WaypointIndex = 0,
                TotalLength = Mathf.Max(1f, total),
                TrackedPoint = targetPoint,
                Params = cfg != null ? cfg.Clone() : new WeaponTuneConfig { type = type }
            };
        }

        private static CustomTrajectoryPath SanitizeCustomPath(CustomTrajectoryPath raw, int index)
        {
            if (raw == null) return null;
            string id = string.IsNullOrWhiteSpace(raw.id) ? $"route-{index + 1}" : raw.id.Trim();
            if (id.Length > 50) id = id.Substring(0, 50);
            string name = string.IsNullOrWhiteSpace(raw.name) ? $"路線 {index + 1}" : raw.name.Trim();
            if (name.Length > 30) name = name.Substring(0, 30);

            Vector3[] pts = new Vector3[4];
            Vector3[] fallback = GetPreset("left").LocalPoints;
            for (int i = 0; i < 4; i++)
            {
                Vector3 v = (raw.points != null && i < raw.points.Length) ? raw.points[i] : fallback[i];
                pts[i] = new Vector3(
                    Mathf.Clamp(float.IsNaN(v.x) ? 0f : v.x, -25f, 25f),
                    Mathf.Clamp(float.IsNaN(v.y) ? 1f : v.y, 0f, 20f),
                    Mathf.Clamp(float.IsNaN(v.z) ? -i * 6f : v.z, -30f, 5f));
            }
            return new CustomTrajectoryPath { id = id, name = name, points = pts };
        }
    }
}
