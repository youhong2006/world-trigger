using System;
using UnityEngine;

namespace BorderFieldSystem
{
    public class TrionCore : MonoBehaviour
    {
        [Header("Trion Parameters")]
        [SerializeField] private float maximum = GameConfig.TrionMax;
        [SerializeField] private float regenDelay = GameConfig.TrionRegenDelay;
        [SerializeField] private float baseRegenRate = GameConfig.TrionRegenRate;

        private float _regenDelayTimer;

        public float Remaining { get; private set; } = GameConfig.TrionMax;
        public float Maximum => maximum;
        public float Normalized => maximum > 0f ? Mathf.Clamp01(Remaining / maximum) : 0f;
        public float LeakagePerSec { get; private set; } = 0f;
        public float CurrentRecoveryRate { get; private set; } = 0f;
        public bool IsExhausted { get; private set; } = false;
        public bool IsPreparingSkill { get; set; } = false;
        public string StateLabel { get; private set; } = "系統就緒";

        public event Action OnExhausted;
        public event Action<float, float> OnTrionChanged;

        private void Awake()
        {
            maximum = Mathf.Max(1f, maximum);
            Remaining = maximum;
            UpdateStateLabel();
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsPaused)
            {
                CurrentRecoveryRate = 0f;
                StateLabel = "已暫停";
                return;
            }

            if (IsExhausted)
            {
                CurrentRecoveryRate = 0f;
                StateLabel = "緊急脫離";
                return;
            }

            float dt = Time.deltaTime;
            if (dt <= 0f) return;

            float previous = Remaining;

            if (_regenDelayTimer > 0f)
            {
                _regenDelayTimer = Mathf.Max(0f, _regenDelayTimer - dt);
            }

            float grossRecovery = _regenDelayTimer <= 0f ? baseRegenRate : 0f;
            float netRate = grossRecovery - LeakagePerSec;
            CurrentRecoveryRate = netRate;

            if (!Mathf.Approximately(netRate, 0f))
            {
                Remaining = Mathf.Clamp(Remaining + netRate * dt, 0f, maximum);
            }

            if (Remaining <= 0.0001f)
            {
                TriggerExhaustion();
            }
            else if (!Mathf.Approximately(previous, Remaining))
            {
                OnTrionChanged?.Invoke(Remaining, maximum);
            }

            UpdateStateLabel();
        }

        public bool TrySpend(float amount)
        {
            if (amount <= 0f) return !IsExhausted;

            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsPaused) return false;
            if (IsExhausted) return false;
            if (Remaining < amount) return false;

            Remaining = Mathf.Max(0f, Remaining - amount);
            _regenDelayTimer = regenDelay;
            OnTrionChanged?.Invoke(Remaining, maximum);

            if (Remaining <= 0.0001f)
            {
                TriggerExhaustion();
            }
            else
            {
                UpdateStateLabel();
            }

            return true;
        }

        public bool Drain(float amount)
        {
            if (amount <= 0f) return !IsExhausted;
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsPaused) return false;
            if (IsExhausted) return false;

            Remaining = Mathf.Max(0f, Remaining - amount);
            _regenDelayTimer = regenDelay;
            OnTrionChanged?.Invoke(Remaining, maximum);

            if (Remaining <= 0.0001f)
            {
                TriggerExhaustion();
                return false;
            }

            UpdateStateLabel();
            return true;
        }

        public void SetLeakage(float perSec)
        {
            LeakagePerSec = Mathf.Max(0f, perSec);
        }

        public void ResetFull()
        {
            Remaining = maximum;
            LeakagePerSec = 0f;
            CurrentRecoveryRate = 0f;
            _regenDelayTimer = 0f;
            IsExhausted = false;
            IsPreparingSkill = false;
            UpdateStateLabel();
            OnTrionChanged?.Invoke(Remaining, maximum);
        }

        private void TriggerExhaustion()
        {
            Remaining = 0f;
            CurrentRecoveryRate = 0f;
            IsExhausted = true;
            StateLabel = "緊急脫離";
            OnTrionChanged?.Invoke(Remaining, maximum);
            OnExhausted?.Invoke();
        }

        private void UpdateStateLabel()
        {
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsPaused)
            {
                StateLabel = "已暫停";
                return;
            }

            if (IsExhausted)
            {
                StateLabel = "緊急脫離";
                return;
            }

            bool preparing = IsPreparingSkill;
            if (!preparing && gm != null)
            {
                if (gm.GrasshopperTrigger != null && gm.GrasshopperTrigger.IsCharging)
                    preparing = true;
                else if (gm.ShootingSystem != null && gm.ShootingSystem.HasAnyPreparedCube)
                    preparing = true;
                else if (gm.MeleeCombat != null && gm.MeleeCombat.IsChargingHeavy)
                    preparing = true;
            }

            StateLabel = preparing ? "技能準備中" : "系統就緒";
        }
    }
}
