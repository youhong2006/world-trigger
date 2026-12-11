using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    public static class TrajectoryPlan
    {
        public readonly struct TrajectoryPreset
        {
            public readonly string Id;
            public readonly string DisplayName;
            // Control points in normalized basis: x = lateral fraction, y = vertical fraction, z = forward fraction [0..1]
            public readonly Vector3[] LocalPoints;

            public TrajectoryPreset(string id, string displayName, Vector3[] localPoints)
            {
                Id = id;
                DisplayName = displayName;
                LocalPoints = localPoints;
            }
        }

        private const int ArcSamples = 24;

        private static readonly TrajectoryPreset[] _presets =
        {
            new TrajectoryPreset(
                "straight",
                "直線突刺",
                new[]
                {
                    new Vector3(0f, 0f, 0f),
                    new Vector3(0f, 0f, 0.33f),
                    new Vector3(0f, 0f, 0.67f),
                    new Vector3(0f, 0f, 1f)
                }),
            new TrajectoryPreset(
                "arc-right",
                "右翼繞射",
                new[]
                {
                    new Vector3(0f, 0f, 0f),
                    new Vector3(0.32f, 0.04f, 0.28f),
                    new Vector3(0.34f, 0.05f, 0.72f),
                    new Vector3(0f, 0f, 1f)
                }),
            new TrajectoryPreset(
                "arc-left",
                "左翼繞射",
                new[]
                {
                    new Vector3(0f, 0f, 0f),
                    new Vector3(-0.32f, 0.04f, 0.28f),
                    new Vector3(-0.34f, 0.05f, 0.72f),
                    new Vector3(0f, 0f, 1f)
                }),
            new TrajectoryPreset(
                "overhead-dive",
                "高空俯衝",
                new[]
                {
                    new Vector3(0f, 0f, 0f),
                    new Vector3(0f, 0.44f, 0.24f),
                    new Vector3(0f, 0.42f, 0.76f),
                    new Vector3(0f, 0f, 1f)
                }),
            new TrajectoryPreset(
                "pincer-envelope",
                "雙翼包夾",
                new[]
                {
                    new Vector3(0f, 0f, 0f),
                    new Vector3(0.45f, 0.14f, 0.30f),
                    new Vector3(0.46f, 0.12f, 1.12f),
                    new Vector3(0f, 0f, 1f)
                })
        };

        public static IReadOnlyList<TrajectoryPreset> Presets => _presets;

        public static string NormalizePathId(string pathId)
        {
            if (string.IsNullOrWhiteSpace(pathId)) return "straight";
            string lower = pathId.Trim().ToLowerInvariant();
            return lower switch
            {
                "straight" or "direct" => "straight",
                "arc-right" or "right" => "arc-right",
                "arc-left" or "left" => "arc-left",
                "overhead-dive" or "above" => "overhead-dive",
                "pincer-envelope" or "flank" or "surround" => "pincer-envelope",
                _ => "straight"
            };
        }

        public static TrajectoryPreset GetPreset(string pathId)
        {
            string normalized = NormalizePathId(pathId);
            for (int i = 0; i < _presets.Length; i++)
            {
                if (_presets[i].Id == normalized) return _presets[i];
            }
            return _presets[0];
        }

        public static string GetDisplayName(string pathId)
        {
            return GetPreset(pathId).DisplayName;
        }

        public static string GetNextPresetId(string currentPathId)
        {
            string normalized = NormalizePathId(currentPathId);
            for (int i = 0; i < _presets.Length; i++)
            {
                if (_presets[i].Id == normalized)
                {
                    return _presets[(i + 1) % _presets.Length].Id;
                }
            }
            return _presets[0].Id;
        }

        public static Vector3 SampleWorldPoint(
            Vector3 start,
            Vector3 target,
            string pathId,
            float t,
            float lateralSign = 1f)
        {
            float clampedT = Mathf.Clamp01(t);
            Vector3 delta = target - start;
            float distance = delta.magnitude;
            if (distance < 0.001f) return start;

            TrajectoryPreset preset = GetPreset(pathId);
            if (preset.Id == "straight")
            {
                return Vector3.Lerp(start, target, clampedT);
            }

            Vector3[] worldCtrl = BuildWorldControlPoints(start, target, preset.LocalPoints, lateralSign);
            return SampleArcLengthNormalizedCatmullRom(worldCtrl, clampedT);
        }

        public static float EstimateWorldLength(
            Vector3 start,
            Vector3 target,
            string pathId,
            float lateralSign = 1f)
        {
            Vector3 delta = target - start;
            float distance = delta.magnitude;
            if (distance < 0.001f) return 0f;

            TrajectoryPreset preset = GetPreset(pathId);
            if (preset.Id == "straight") return distance;

            Vector3[] worldCtrl = BuildWorldControlPoints(start, target, preset.LocalPoints, lateralSign);
            float total = 0f;
            Vector3 prev = EvaluateCatmullRomChain(worldCtrl, 0f);
            for (int i = 1; i <= ArcSamples; i++)
            {
                Vector3 next = EvaluateCatmullRomChain(worldCtrl, (float)i / ArcSamples);
                total += Vector3.Distance(prev, next);
                prev = next;
            }
            return Mathf.Max(distance, total);
        }

        private static Vector3[] BuildWorldControlPoints(
            Vector3 start,
            Vector3 target,
            Vector3[] localPoints,
            float lateralSign)
        {
            Vector3 delta = target - start;
            float distance = delta.magnitude;
            Vector3 forward = delta / distance;

            Vector3 baseRight = Vector3.Cross(Vector3.up, forward);
            if (baseRight.sqrMagnitude < 0.0001f)
            {
                baseRight = Vector3.right;
            }
            else
            {
                baseRight.Normalize();
            }

            Vector3 baseUp = Vector3.Cross(forward, baseRight).normalized;
            float sign = Mathf.Approximately(lateralSign, 0f) ? 1f : Mathf.Sign(lateralSign);
            float curveScale = Mathf.Clamp(distance, 8f, 52f);

            Vector3[] result = new Vector3[localPoints.Length];
            for (int i = 0; i < localPoints.Length; i++)
            {
                Vector3 lp = localPoints[i];
                result[i] = start
                    + forward * (lp.z * distance)
                    + baseRight * (lp.x * curveScale * sign)
                    + baseUp * (lp.y * curveScale);
            }

            result[0] = start;
            result[result.Length - 1] = target;
            return result;
        }

        private static Vector3 SampleArcLengthNormalizedCatmullRom(Vector3[] points, float t)
        {
            if (t <= 0f) return points[0];
            if (t >= 1f) return points[points.Length - 1];

            Vector3[] sampled = new Vector3[ArcSamples + 1];
            float[] cumulative = new float[ArcSamples + 1];
            sampled[0] = EvaluateCatmullRomChain(points, 0f);
            cumulative[0] = 0f;

            float totalLen = 0f;
            for (int i = 1; i <= ArcSamples; i++)
            {
                sampled[i] = EvaluateCatmullRomChain(points, (float)i / ArcSamples);
                totalLen += Vector3.Distance(sampled[i - 1], sampled[i]);
                cumulative[i] = totalLen;
            }

            if (totalLen <= 0.0001f) return points[0];

            float targetDist = t * totalLen;
            for (int i = 1; i <= ArcSamples; i++)
            {
                if (cumulative[i] >= targetDist || i == ArcSamples)
                {
                    float segLen = cumulative[i] - cumulative[i - 1];
                    float localRatio = segLen > 0.00001f ? (targetDist - cumulative[i - 1]) / segLen : 0f;
                    return Vector3.Lerp(sampled[i - 1], sampled[i], localRatio);
                }
            }

            return points[points.Length - 1];
        }

        private static Vector3 EvaluateCatmullRomChain(Vector3[] pts, float u)
        {
            int segmentCount = pts.Length - 1;
            if (segmentCount <= 0) return pts[0];

            float scaled = Mathf.Clamp01(u) * segmentCount;
            int idx = Mathf.Min(Mathf.FloorToInt(scaled), segmentCount - 1);
            float localT = scaled - idx;

            Vector3 p0 = pts[Mathf.Max(0, idx - 1)];
            Vector3 p1 = pts[idx];
            Vector3 p2 = pts[Mathf.Min(pts.Length - 1, idx + 1)];
            Vector3 p3 = pts[Mathf.Min(pts.Length - 1, idx + 2)];

            float t2 = localT * localT;
            float t3 = t2 * localT;

            return 0.5f * (
                (2f * p1) +
                (-p0 + p2) * localT +
                (2f * p0 - 5f * p1 + 4f * p2 - p3) * t2 +
                (-p0 + 3f * p1 - 3f * p2 + p3) * t3
            );
        }
    }
}
