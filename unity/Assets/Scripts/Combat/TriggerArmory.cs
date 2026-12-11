using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    public class TriggerArmory : MonoBehaviour
    {
        private const string ArmoryPrefsKey = "border_armory_profiles_v1";
        public const int MaxProfiles = 6;

        [Serializable]
        private class ArmorySaveBlob
        {
            public int activeProfileIndex;
            public List<LoadoutProfile> profiles = new List<LoadoutProfile>();
            public List<WeaponTuneConfig> weaponConfigs = new List<WeaponTuneConfig>();
        }

        [SerializeField] private BattleBody battleBody;

        private readonly List<LoadoutProfile> _profiles = new List<LoadoutProfile>();
        private readonly Dictionary<TriggerType, WeaponTuneConfig> _weaponConfigs =
            new Dictionary<TriggerType, WeaponTuneConfig>();

        public IReadOnlyList<LoadoutProfile> Profiles => _profiles;
        public int ActiveProfileIndex { get; private set; } = 0;

        public LoadoutProfile CurrentProfile
        {
            get
            {
                EnsureDefaults();
                return _profiles[Mathf.Clamp(ActiveProfileIndex, 0, _profiles.Count - 1)];
            }
        }

        public TriggerSide FireSide => CurrentProfile.fireSide;
        public TriggerType SelectedFireTrigger => GetActiveTrigger(CurrentProfile.fireSide);

        public event Action OnArmoryChanged;

        private void Awake()
        {
            if (battleBody == null) battleBody = GetComponent<BattleBody>();
            if (battleBody == null) battleBody = FindFirstObjectByType<BattleBody>();
            LoadFromPrefs();
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            if (gm != null && !gm.IsGameplayActive) return;

            if (Input.GetKeyDown(KeyCode.Alpha1)) SelectSlot(TriggerSide.Main, 0);
            else if (Input.GetKeyDown(KeyCode.Alpha2)) SelectSlot(TriggerSide.Main, 1);
            else if (Input.GetKeyDown(KeyCode.Alpha3)) SelectSlot(TriggerSide.Main, 2);
            else if (Input.GetKeyDown(KeyCode.Alpha4)) SelectSlot(TriggerSide.Main, 3);
            else if (Input.GetKeyDown(KeyCode.Alpha5)) SelectSlot(TriggerSide.Sub, 0);
            else if (Input.GetKeyDown(KeyCode.Alpha6)) SelectSlot(TriggerSide.Sub, 1);
            else if (Input.GetKeyDown(KeyCode.Alpha7)) SelectSlot(TriggerSide.Sub, 2);
            else if (Input.GetKeyDown(KeyCode.Alpha8)) SelectSlot(TriggerSide.Sub, 3);
            else if (Input.GetKeyDown(KeyCode.Z)) SwapFireSide();
        }

        public TriggerType GetActiveTrigger(TriggerSide side)
        {
            LoadoutProfile profile = CurrentProfile;
            TriggerType[] slots = side == TriggerSide.Main ? profile.mainSlots : profile.subSlots;
            int idx = side == TriggerSide.Main ? profile.activeMain : profile.activeSub;
            if (slots == null || slots.Length == 0) return TriggerType.None;
            return slots[Mathf.Clamp(idx, 0, slots.Length - 1)];
        }

        public TriggerType GetUsableTrigger(TriggerSide side)
        {
            if (battleBody == null && GameManager.Instance != null)
            {
                battleBody = GameManager.Instance.BattleBody;
            }
            if (battleBody != null && !battleBody.IsSideUsable(side))
            {
                return TriggerType.None;
            }
            return GetActiveTrigger(side);
        }

        public WeaponTuneConfig GetWeaponConfig(TriggerType type)
        {
            EnsureWeaponDefaults();
            if (_weaponConfigs.TryGetValue(type, out WeaponTuneConfig cfg))
            {
                return cfg;
            }
            return _weaponConfigs[TriggerType.Asteroid];
        }

        public void SetWeaponConfig(TriggerType type, WeaponTuneConfig config)
        {
            if (!IsShootingTrigger(type) || config == null) return;
            EnsureWeaponDefaults();
            config.type = type;
            config.count = NormalizeSplitCount(config.count);
            config.damage = Mathf.Clamp(config.damage, 2f, 60f);
            config.speed = Mathf.Clamp(config.speed, 35f, 180f);
            config.range = Mathf.Clamp(config.range, 40f, 400f);
            config.spreadDeg = Mathf.Clamp(config.spreadDeg, 0f, 12f);
            config.delay = Mathf.Clamp(config.delay, 0f, 2f);
            config.burstInterval = Mathf.Clamp(config.burstInterval, 0.03f, 0.35f);
            config.pathId = TrajectoryPlan.NormalizePathId(config.pathId);

            _weaponConfigs[type] = config.Clone();
            SaveToPrefs();
            OnArmoryChanged?.Invoke();
        }

        public bool HasActive(TriggerType type)
        {
            if (type == TriggerType.None) return false;
            return GetUsableTrigger(TriggerSide.Main) == type || GetUsableTrigger(TriggerSide.Sub) == type;
        }

        public static bool IsShootingTrigger(TriggerType type)
        {
            return type == TriggerType.Asteroid
                || type == TriggerType.Viper
                || type == TriggerType.Hound
                || type == TriggerType.Meteor;
        }

        public void SelectSlot(TriggerSide side, int index)
        {
            LoadoutProfile profile = CurrentProfile;
            int clamped = Mathf.Clamp(index, 0, 3);
            if (side == TriggerSide.Main)
                profile.activeMain = clamped;
            else
                profile.activeSub = clamped;

            TriggerType selected = GetActiveTrigger(side);
            if (IsShootingTrigger(selected) || selected == TriggerType.Blade)
            {
                profile.fireSide = side;
            }

            SaveToPrefs();
            OnArmoryChanged?.Invoke();

            if (GameManager.Instance != null)
            {
                string sideLabel = side == TriggerSide.Main ? "主觸發" : "副觸發";
                GameManager.Instance.Notify($"{sideLabel} 槽位 {clamped + 1}：{GameConfig.TriggerDisplayName(selected)}");
            }
        }

        public void EquipSlot(TriggerSide side, int index, TriggerType trigger)
        {
            LoadoutProfile profile = CurrentProfile;
            int clamped = Mathf.Clamp(index, 0, 3);
            if (side == TriggerSide.Main)
                profile.mainSlots[clamped] = trigger;
            else
                profile.subSlots[clamped] = trigger;

            SaveToPrefs();
            OnArmoryChanged?.Invoke();
        }

        public void SwapFireSide()
        {
            LoadoutProfile profile = CurrentProfile;
            profile.fireSide = profile.fireSide == TriggerSide.Main ? TriggerSide.Sub : TriggerSide.Main;
            SaveToPrefs();
            OnArmoryChanged?.Invoke();

            if (GameManager.Instance != null)
            {
                string sideLabel = profile.fireSide == TriggerSide.Main ? "主側 (Main)" : "副側 (Sub)";
                GameManager.Instance.Notify($"射擊側切換至 {sideLabel}：{GameConfig.TriggerDisplayName(SelectedFireTrigger)}");
            }
        }

        public void SetFireSide(TriggerSide side)
        {
            LoadoutProfile profile = CurrentProfile;
            if (profile.fireSide == side) return;
            profile.fireSide = side;
            SaveToPrefs();
            OnArmoryChanged?.Invoke();
        }

        public void CycleSplitCount()
        {
            TriggerType target = SelectedFireTrigger;
            if (!IsShootingTrigger(target))
            {
                TriggerSide other = FireSide == TriggerSide.Main ? TriggerSide.Sub : TriggerSide.Main;
                TriggerType otherTrigger = GetActiveTrigger(other);
                target = IsShootingTrigger(otherTrigger) ? otherTrigger : TriggerType.Asteroid;
            }

            WeaponTuneConfig cfg = GetWeaponConfig(target);
            cfg.count = cfg.count switch
            {
                1 => 8,
                8 => 27,
                _ => 1
            };

            SaveToPrefs();
            OnArmoryChanged?.Invoke();

            if (GameManager.Instance != null)
            {
                GameManager.Instance.Notify($"{GameConfig.TriggerDisplayName(target)} 分割數：{cfg.count} 彈");
            }
        }

        public bool SelectProfile(int index)
        {
            EnsureDefaults();
            if (index < 0 || index >= _profiles.Count) return false;
            ActiveProfileIndex = index;
            SaveToPrefs();
            OnArmoryChanged?.Invoke();
            if (GameManager.Instance != null)
            {
                GameManager.Instance.Notify($"套用配裝：{CurrentProfile.name}");
            }
            return true;
        }

        public bool AddProfile(string profileName)
        {
            EnsureDefaults();
            if (_profiles.Count >= MaxProfiles) return false;

            string safeName = string.IsNullOrWhiteSpace(profileName) ? $"自訂配置 {_profiles.Count + 1}" : profileName.Trim();
            LoadoutProfile src = CurrentProfile;
            var created = new LoadoutProfile
            {
                id = $"preset-{_profiles.Count + 1}-{DateTime.UtcNow.Ticks % 10000}",
                name = safeName,
                mainSlots = (TriggerType[])src.mainSlots.Clone(),
                subSlots = (TriggerType[])src.subSlots.Clone(),
                activeMain = src.activeMain,
                activeSub = src.activeSub,
                fireSide = src.fireSide
            };
            _profiles.Add(created);
            ActiveProfileIndex = _profiles.Count - 1;
            SaveToPrefs();
            OnArmoryChanged?.Invoke();
            return true;
        }

        public bool DeleteProfile(int index)
        {
            EnsureDefaults();
            if (_profiles.Count <= 1 || index < 0 || index >= _profiles.Count) return false;
            _profiles.RemoveAt(index);
            ActiveProfileIndex = Mathf.Clamp(ActiveProfileIndex, 0, _profiles.Count - 1);
            SaveToPrefs();
            OnArmoryChanged?.Invoke();
            return true;
        }

        public string GetInventorySummary()
        {
            LoadoutProfile p = CurrentProfile;
            TriggerType main = GetActiveTrigger(TriggerSide.Main);
            TriggerType sub = GetActiveTrigger(TriggerSide.Sub);
            TriggerType activeFire = SelectedFireTrigger;
            string fireSideTag = p.fireSide == TriggerSide.Main ? "主側" : "副側";

            string detail = string.Empty;
            if (IsShootingTrigger(activeFire))
            {
                WeaponTuneConfig cfg = GetWeaponConfig(activeFire);
                detail = $" | 分割 {cfg.count} | 彈道 {TrajectoryPlan.GetDisplayName(cfg.pathId)}";
            }

            return $"[{p.name}] 主：{GameConfig.TriggerDisplayName(main)} / 副：{GameConfig.TriggerDisplayName(sub)}（鎖定：{fireSideTag}{detail}）";
        }

        public void SaveToPrefs()
        {
            EnsureDefaults();
            EnsureWeaponDefaults();

            var blob = new ArmorySaveBlob
            {
                activeProfileIndex = ActiveProfileIndex,
                profiles = new List<LoadoutProfile>(_profiles),
                weaponConfigs = new List<WeaponTuneConfig>(_weaponConfigs.Values)
            };

            try
            {
                PlayerPrefs.SetString(ArmoryPrefsKey, JsonUtility.ToJson(blob));
                PlayerPrefs.Save();
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[BORDER] Failed to save armory: {ex.Message}");
            }
        }

        public void LoadFromPrefs()
        {
            _profiles.Clear();
            _weaponConfigs.Clear();
            ActiveProfileIndex = 0;

            try
            {
                if (PlayerPrefs.HasKey(ArmoryPrefsKey))
                {
                    string json = PlayerPrefs.GetString(ArmoryPrefsKey, string.Empty);
                    if (!string.IsNullOrEmpty(json))
                    {
                        ArmorySaveBlob blob = JsonUtility.FromJson<ArmorySaveBlob>(json);
                        if (blob != null)
                        {
                            if (blob.profiles != null)
                            {
                                for (int i = 0; i < blob.profiles.Count && _profiles.Count < MaxProfiles; i++)
                                {
                                    LoadoutProfile p = SanitizeProfile(blob.profiles[i], i);
                                    if (p != null) _profiles.Add(p);
                                }
                            }

                            if (blob.weaponConfigs != null)
                            {
                                for (int i = 0; i < blob.weaponConfigs.Count; i++)
                                {
                                    WeaponTuneConfig cfg = blob.weaponConfigs[i];
                                    if (cfg != null && IsShootingTrigger(cfg.type))
                                    {
                                        cfg.count = NormalizeSplitCount(cfg.count);
                                        cfg.pathId = TrajectoryPlan.NormalizePathId(cfg.pathId);
                                        _weaponConfigs[cfg.type] = cfg;
                                    }
                                }
                            }

                            ActiveProfileIndex = blob.activeProfileIndex;
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[BORDER] Failed to load armory: {ex.Message}");
            }

            EnsureDefaults();
            EnsureWeaponDefaults();
            ActiveProfileIndex = Mathf.Clamp(ActiveProfileIndex, 0, _profiles.Count - 1);
        }

        private void EnsureDefaults()
        {
            if (_profiles.Count > 0) return;

            _profiles.Add(new LoadoutProfile
            {
                id = "default",
                name = "近戰混合標準",
                mainSlots = new[] { TriggerType.Asteroid, TriggerType.Viper, TriggerType.Blade, TriggerType.Meteor },
                subSlots = new[] { TriggerType.Grasshopper, TriggerType.Shield, TriggerType.Hound, TriggerType.None },
                activeMain = 0,
                activeSub = 0,
                fireSide = TriggerSide.Main
            });

            _profiles.Add(new LoadoutProfile
            {
                id = "all-shooter",
                name = "全火力射手",
                mainSlots = new[] { TriggerType.Asteroid, TriggerType.Viper, TriggerType.Hound, TriggerType.Meteor },
                subSlots = new[] { TriggerType.Grasshopper, TriggerType.Shield, TriggerType.Asteroid, TriggerType.Viper },
                activeMain = 0,
                activeSub = 0,
                fireSide = TriggerSide.Main
            });

            _profiles.Add(new LoadoutProfile
            {
                id = "attacker-rush",
                name = "機動攻擊手",
                mainSlots = new[] { TriggerType.Blade, TriggerType.Grasshopper, TriggerType.Asteroid, TriggerType.Meteor },
                subSlots = new[] { TriggerType.Shield, TriggerType.Grasshopper, TriggerType.Hound, TriggerType.Blade },
                activeMain = 0,
                activeSub = 0,
                fireSide = TriggerSide.Main
            });
        }

        private void EnsureWeaponDefaults()
        {
            if (!_weaponConfigs.ContainsKey(TriggerType.Asteroid))
            {
                _weaponConfigs[TriggerType.Asteroid] = new WeaponTuneConfig
                {
                    type = TriggerType.Asteroid,
                    count = 8,
                    mode = FireMode.Volley,
                    damage = 14f,
                    speed = 96f,
                    range = 240f,
                    spreadDeg = 2.2f,
                    delay = 0f,
                    burstInterval = 0.06f,
                    assistAim = false,
                    pathId = "straight"
                };
            }

            if (!_weaponConfigs.ContainsKey(TriggerType.Viper))
            {
                _weaponConfigs[TriggerType.Viper] = new WeaponTuneConfig
                {
                    type = TriggerType.Viper,
                    count = 8,
                    mode = FireMode.Volley,
                    damage = 12f,
                    speed = 82f,
                    range = 220f,
                    spreadDeg = 1.8f,
                    delay = 0f,
                    burstInterval = 0.07f,
                    assistAim = false,
                    pathId = "arc-right"
                };
            }

            if (!_weaponConfigs.ContainsKey(TriggerType.Hound))
            {
                _weaponConfigs[TriggerType.Hound] = new WeaponTuneConfig
                {
                    type = TriggerType.Hound,
                    count = 8,
                    mode = FireMode.Burst,
                    damage = 11f,
                    speed = 76f,
                    range = 250f,
                    spreadDeg = 3.5f,
                    delay = 0f,
                    burstInterval = 0.075f,
                    assistAim = true,
                    pathId = "overhead-dive"
                };
            }

            if (!_weaponConfigs.ContainsKey(TriggerType.Meteor))
            {
                _weaponConfigs[TriggerType.Meteor] = new WeaponTuneConfig
                {
                    type = TriggerType.Meteor,
                    count = 1,
                    mode = FireMode.Volley,
                    damage = 38f,
                    speed = 64f,
                    range = 200f,
                    spreadDeg = 0.8f,
                    delay = 0f,
                    burstInterval = 0.12f,
                    assistAim = false,
                    pathId = "straight"
                };
            }
        }

        private static LoadoutProfile SanitizeProfile(LoadoutProfile p, int index)
        {
            if (p == null) return null;
            if (string.IsNullOrWhiteSpace(p.id)) p.id = $"preset-{index + 1}";
            if (string.IsNullOrWhiteSpace(p.name)) p.name = $"配裝 {index + 1}";

            if (p.mainSlots == null || p.mainSlots.Length != 4)
                p.mainSlots = new[] { TriggerType.Asteroid, TriggerType.Viper, TriggerType.Blade, TriggerType.Meteor };
            if (p.subSlots == null || p.subSlots.Length != 4)
                p.subSlots = new[] { TriggerType.Grasshopper, TriggerType.Shield, TriggerType.Hound, TriggerType.None };

            p.activeMain = Mathf.Clamp(p.activeMain, 0, 3);
            p.activeSub = Mathf.Clamp(p.activeSub, 0, 3);
            return p;
        }

        private static int NormalizeSplitCount(int count)
        {
            if (count <= 1) return 1;
            if (count <= 8) return 8;
            return 27;
        }
    }
}
