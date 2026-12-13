using System;
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace BorderFieldSystem
{
    public class BattleBody : MonoBehaviour
    {
        private const float LeakagePerDamagedPart = 0.45f;
        private const float LeakagePerSeveredPart = 1.2f;

        private readonly Dictionary<BodyPartId, float> _maxHealth = new Dictionary<BodyPartId, float>
        {
            { BodyPartId.Head, 40f },
            { BodyPartId.Core, 75f },
            { BodyPartId.LeftArm, 45f },
            { BodyPartId.RightArm, 45f },
            { BodyPartId.LeftLeg, 50f },
            { BodyPartId.RightLeg, 50f }
        };

        private readonly Dictionary<BodyPartId, float> _health = new Dictionary<BodyPartId, float>();
        private readonly HashSet<BodyPartId> _severed = new HashSet<BodyPartId>();

        [SerializeField] private TrionCore trionCore;

        public float SpeedScale { get; private set; } = 1f;
        public float JumpScale { get; private set; } = 1f;
        public float TotalLeakagePerSec { get; private set; } = 0f;
        public bool IsBailoutTriggered { get; private set; } = false;

        public float TotalHealthRatio
        {
            get
            {
                float current = 0f;
                float max = 0f;
                foreach (var kvp in _maxHealth)
                {
                    max += kvp.Value;
                    current += _health.TryGetValue(kvp.Key, out float hp) ? hp : kvp.Value;
                }
                return max > 0f ? Mathf.Clamp01(current / max) : 1f;
            }
        }

        public event Action<BodyPartId, float> OnPartDamaged;
        public event Action<BodyPartId> OnPartSevered;
        public event Action<BodyPartId> OnCriticalBailout;

        private void Awake()
        {
            if (trionCore == null) trionCore = GetComponent<TrionCore>();
            if (trionCore == null) trionCore = FindFirstObjectByType<TrionCore>();
            ResetBody();
        }

        public float GetPartHealth(BodyPartId part)
        {
            return _health.TryGetValue(part, out float hp) ? hp : GetPartMaxHealth(part);
        }

        public float GetPartMaxHealth(BodyPartId part)
        {
            return _maxHealth.TryGetValue(part, out float max) ? max : 50f;
        }

        public float GetPartRatio(BodyPartId part)
        {
            float max = GetPartMaxHealth(part);
            return max > 0f ? Mathf.Clamp01(GetPartHealth(part) / max) : 0f;
        }

        public bool IsPartSevered(BodyPartId part)
        {
            return _severed.Contains(part);
        }

        public bool IsSideUsable(TriggerSide side)
        {
            if (IsBailoutTriggered) return false;
            return side == TriggerSide.Main
                ? !IsPartSevered(BodyPartId.RightArm)
                : !IsPartSevered(BodyPartId.LeftArm);
        }

        public void ApplyDamage(BodyPartId part, float dmg)
        {
            if (dmg <= 0f || IsBailoutTriggered) return;

            if (!_health.ContainsKey(part))
            {
                _health[part] = GetPartMaxHealth(part);
            }

            float prev = _health[part];
            float next = Mathf.Max(0f, prev - dmg);
            _health[part] = next;

            OnPartDamaged?.Invoke(part, dmg);
            BorderAudioSystem.Instance?.PlayHurt();

            bool newlySevered = prev > 0f && next <= 0f;
            if (newlySevered)
            {
                _severed.Add(part);
                OnPartSevered?.Invoke(part);

                if (GameManager.Instance != null)
                {
                    if (part == BodyPartId.RightArm)
                        GameManager.Instance.Notify("右臂斷裂 — 主觸發側暫時失效");
                    else if (part == BodyPartId.LeftArm)
                        GameManager.Instance.Notify("左臂斷裂 — 副觸發側暫時失效");
                    else if (part == BodyPartId.LeftLeg || part == BodyPartId.RightLeg)
                        GameManager.Instance.Notify($"{GameConfig.BodyPartDisplayName(part)}受損斷裂 — 機動力下降");
                }
            }

            RecalculateDerivedStats();

            if ((part == BodyPartId.Head || part == BodyPartId.Core) && next <= 0f)
            {
                IsBailoutTriggered = true;
                OnCriticalBailout?.Invoke(part);
            }
        }

        public BodyPartId PickHitPart(Vector3 hitWorldPoint, Transform playerRoot)
        {
            if (playerRoot == null) return BodyPartId.Core;

            Vector3 local = playerRoot.InverseTransformPoint(hitWorldPoint);
            if (local.y >= 1.42f) return BodyPartId.Head;
            if (local.y <= 0.78f) return local.x >= 0f ? BodyPartId.RightLeg : BodyPartId.LeftLeg;
            if (Mathf.Abs(local.x) >= 0.24f) return local.x > 0f ? BodyPartId.RightArm : BodyPartId.LeftArm;
            return BodyPartId.Core;
        }

        public void ResetBody()
        {
            _severed.Clear();
            foreach (var kvp in _maxHealth)
            {
                _health[kvp.Key] = kvp.Value;
            }

            IsBailoutTriggered = false;
            RecalculateDerivedStats();
        }

        public string GetMedicalReport()
        {
            var sb = new StringBuilder(160);
            BodyPartId[] order =
            {
                BodyPartId.Head,
                BodyPartId.Core,
                BodyPartId.RightArm,
                BodyPartId.LeftArm,
                BodyPartId.RightLeg,
                BodyPartId.LeftLeg
            };

            for (int i = 0; i < order.Length; i++)
            {
                BodyPartId id = order[i];
                float hp = GetPartHealth(id);
                float max = GetPartMaxHealth(id);
                string status = IsPartSevered(id) ? "斷裂" : (hp < max ? "受損" : "正常");
                sb.Append($"{GameConfig.BodyPartDisplayName(id)} {hp:0}/{max:0} ({status})");
                if (i < order.Length - 1) sb.Append(" | ");
            }

            sb.Append($"\n三離子洩漏：{TotalLeakagePerSec:0.00}/s | 移動倍率：{SpeedScale * 100f:0}% | 跳躍倍率：{JumpScale * 100f:0}%");
            return sb.ToString();
        }

        private void RecalculateDerivedStats()
        {
            int severedLegs = 0;
            if (_severed.Contains(BodyPartId.LeftLeg)) severedLegs++;
            if (_severed.Contains(BodyPartId.RightLeg)) severedLegs++;

            if (severedLegs == 0)
            {
                SpeedScale = 1.0f;
                JumpScale = 1.0f;
            }
            else if (severedLegs == 1)
            {
                SpeedScale = 0.65f;
                JumpScale = 0.55f;
            }
            else
            {
                SpeedScale = 0.35f;
                JumpScale = 0.0f;
            }

            float leakage = 0f;
            foreach (var kvp in _maxHealth)
            {
                BodyPartId part = kvp.Key;
                float hp = _health.TryGetValue(part, out float val) ? val : kvp.Value;
                if (_severed.Contains(part) || hp <= 0f)
                {
                    leakage += LeakagePerSeveredPart;
                }
                else if (hp < kvp.Value - 0.01f)
                {
                    leakage += LeakagePerDamagedPart;
                }
            }

            TotalLeakagePerSec = leakage;

            if (trionCore == null && GameManager.Instance != null)
            {
                trionCore = GameManager.Instance.TrionCore;
            }

            if (trionCore != null)
            {
                trionCore.SetLeakage(TotalLeakagePerSec);
            }
        }
    }
}
