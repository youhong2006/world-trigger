using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    [Serializable]
    public class BattleResult
    {
        public bool Victory;
        public bool IsRangeChallenge;
        public MissionMode Mission;
        public DifficultyLevel Difficulty;
        public string Reason;
        public int Score;
        public float ElapsedTime;
        public int EnemiesDefeated;
        public int TotalTargets;
        public float Accuracy;
        public bool IsNewBest;
    }

    [Serializable]
    public class BattleBestRecord
    {
        public string key;
        public int bestScore;
        public float bestTime;
        public float bestAccuracy;
    }

    public class RangeChallengeTarget : MonoBehaviour, ITargetable
    {
        private string _targetId = "TARGET-1";
        private float _maxHealth = 35f;
        private float _health = 35f;
        private Vector3 _anchorPos;
        private float _strafeAmp;
        private float _strafeFreq;
        private float _phase;
        private Material _panelMat;
        private Material _coreMat;
        private float _flashTimer;

        public string TargetId => _targetId;
        public Vector3 AimPoint => transform.position + Vector3.up * 1.35f;
        public float Health => _health;
        public float MaxHealth => _maxHealth;
        public bool IsAlive => _health > 0f;

        public event Action<RangeChallengeTarget> OnDestroyed;

        public void Initialize(string id, Vector3 pos, float hp, float strafeAmp, float strafeFreq)
        {
            _targetId = id;
            _anchorPos = pos;
            _maxHealth = hp;
            _health = hp;
            _strafeAmp = strafeAmp;
            _strafeFreq = strafeFreq;
            _phase = UnityEngine.Random.Range(0f, Mathf.PI * 2f);
            transform.position = pos;

            BuildTargetMesh();
            TargetRegistry.Register(this);
        }

        private void OnDestroy()
        {
            TargetRegistry.Unregister(this);
            if (_panelMat != null) Destroy(_panelMat);
            if (_coreMat != null) Destroy(_coreMat);
        }

        private void BuildTargetMesh()
        {
            _panelMat = GameManager.CreateTrionMaterial(
                new Color(0.14f, 0.22f, 0.30f, 1f),
                new Color(0.06f, 0.14f, 0.20f, 1f),
                false);
            _coreMat = GameManager.CreateTrionMaterial(
                GameConfig.TacticalCyan,
                GameConfig.TacticalCyan * 2.6f,
                false);

            GameObject stand = GameObject.CreatePrimitive(PrimitiveType.Cube);
            stand.name = "Stand";
            stand.transform.SetParent(transform, false);
            stand.transform.localPosition = new Vector3(0f, 0.65f, 0f);
            stand.transform.localScale = new Vector3(0.24f, 1.3f, 0.24f);
            Destroy(stand.GetComponent<Collider>());
            stand.GetComponent<MeshRenderer>().sharedMaterial = _panelMat;

            GameObject board = GameObject.CreatePrimitive(PrimitiveType.Cube);
            board.name = "Board";
            board.transform.SetParent(transform, false);
            board.transform.localPosition = new Vector3(0f, 1.45f, 0f);
            board.transform.localScale = new Vector3(1.35f, 1.35f, 0.18f);
            Destroy(board.GetComponent<Collider>());
            board.GetComponent<MeshRenderer>().sharedMaterial = _panelMat;

            GameObject bullseye = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            bullseye.name = "Bullseye";
            bullseye.transform.SetParent(transform, false);
            bullseye.transform.localPosition = new Vector3(0f, 1.45f, 0f);
            bullseye.transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
            bullseye.transform.localScale = new Vector3(0.68f, 0.14f, 0.68f);
            Destroy(bullseye.GetComponent<Collider>());
            bullseye.GetComponent<MeshRenderer>().sharedMaterial = _coreMat;

            BoxCollider col = gameObject.AddComponent<BoxCollider>();
            col.center = new Vector3(0f, 1.4f, 0f);
            col.size = new Vector3(1.45f, 1.55f, 0.45f);
        }

        private void Update()
        {
            if (!IsAlive) return;

            if (_strafeAmp > 0.01f)
            {
                float offset = Mathf.Sin(Time.time * _strafeFreq + _phase) * _strafeAmp;
                transform.position = _anchorPos + Vector3.right * offset;
            }

            if (_flashTimer > 0f && _coreMat != null)
            {
                _flashTimer = Mathf.Max(0f, _flashTimer - Time.deltaTime);
                Color col = _flashTimer > 0f ? Color.white : GameConfig.TacticalCyan;
                if (_coreMat.HasProperty("_BaseColor")) _coreMat.SetColor("_BaseColor", col);
                if (_coreMat.HasProperty("_EmissionColor")) _coreMat.SetColor("_EmissionColor", col * 2.8f);
            }
        }

        public void TakeDamage(float amount, bool armorBreak = false)
        {
            if (!IsAlive || amount <= 0f) return;
            _health = Mathf.Max(0f, _health - amount);
            _flashTimer = 0.12f;

            if (_health <= 0f)
            {
                TargetRegistry.Unregister(this);
                OnDestroyed?.Invoke(this);
                Destroy(gameObject);
            }
        }
    }

    public class BattleSessionManager : MonoBehaviour
    {
        private const string RecordsPrefsKey = "border_battle_records_v1";
        private const float RangeChallengeTimeLimit = 90f;
        private const int RangeChallengeTargetCount = 6;

        [Serializable]
        private class RecordListBlob
        {
            public List<BattleBestRecord> records = new List<BattleBestRecord>();
        }

        private readonly List<TrionSoldierAI> _activeEnemies = new List<TrionSoldierAI>();
        private readonly List<RangeChallengeTarget> _activeRangeTargets = new List<RangeChallengeTarget>();
        private readonly Dictionary<string, BattleBestRecord> _bestRecords = new Dictionary<string, BattleBestRecord>();

        private float _timeLimit = 300f;
        private float _waveTransitionTimer;
        private bool _pendingNextWave;
        private int _totalTargetsSpawned;
        private int _serialCounter;
        private bool _combatEventsBound;

        public bool IsActive { get; private set; }
        public bool IsRangeChallenge { get; private set; }
        public MissionMode CurrentMission { get; private set; } = MissionMode.DefenseWaves;
        public DifficultyLevel CurrentDifficulty { get; private set; } = DifficultyLevel.Standard;
        public int CurrentWave { get; private set; }
        public int TotalWaves { get; private set; }
        public int EnemiesDefeated { get; private set; }
        public float ElapsedTime { get; private set; }
        public float RemainingTime => Mathf.Max(0f, _timeLimit - ElapsedTime);
        public int CurrentScore { get; private set; }

        public int AliveEnemyCount
        {
            get
            {
                if (IsRangeChallenge)
                {
                    int c = 0;
                    for (int i = 0; i < _activeRangeTargets.Count; i++)
                    {
                        if (_activeRangeTargets[i] != null && _activeRangeTargets[i].IsAlive) c++;
                    }
                    return c;
                }

                int count = 0;
                for (int i = 0; i < _activeEnemies.Count; i++)
                {
                    if (_activeEnemies[i] != null && _activeEnemies[i].IsAlive) count++;
                }
                return count;
            }
        }

        public string ObjectiveSummary
        {
            get
            {
                if (!IsActive) return "待機中";
                if (IsRangeChallenge)
                {
                    return $"靶場單人挑戰：剩餘標靶 {AliveEnemyCount}/{RangeChallengeTargetCount} | 剩餘 {RemainingTime:0.0}s";
                }

                string modeLabel = CurrentMission switch
                {
                    MissionMode.DefenseWaves => $"防衛波次 ({CurrentWave}/{TotalWaves})",
                    MissionMode.PatrolClear => "巡邏清剿",
                    MissionMode.CoreHunt => "核心討伐（擊破拉比特）",
                    _ => "戰鬥任務"
                };
                return $"{modeLabel} | 剩餘三離子兵 {AliveEnemyCount} | 擊破 {EnemiesDefeated} | 剩餘 {RemainingTime:0}s";
            }
        }

        public event Action<BattleResult> OnSessionFinished;
        public event Action<int, int> OnWaveChanged;

        private void Awake()
        {
            LoadRecords();
        }

        private void Start()
        {
            BindPlayerFailureEvents();
        }

        private void OnDestroy()
        {
            UnbindPlayerFailureEvents();
            ClearAllSpawned();
        }

        private void BindPlayerFailureEvents()
        {
            if (_combatEventsBound) return;
            GameManager gm = GameManager.Instance;
            if (gm == null) return;
            _combatEventsBound = true;

            if (gm.BattleBody != null) gm.BattleBody.OnCriticalBailout += HandlePlayerBailout;
            if (gm.TrionCore != null) gm.TrionCore.OnExhausted += HandlePlayerExhausted;
        }

        private void UnbindPlayerFailureEvents()
        {
            if (!_combatEventsBound) return;
            _combatEventsBound = false;
            GameManager gm = GameManager.Instance;
            if (gm == null) return;

            if (gm.BattleBody != null) gm.BattleBody.OnCriticalBailout -= HandlePlayerBailout;
            if (gm.TrionCore != null) gm.TrionCore.OnExhausted -= HandlePlayerExhausted;
        }

        private void HandlePlayerBailout(BodyPartId part)
        {
            if (!IsActive) return;
            FinishSession(false, $"{GameConfig.BodyPartDisplayName(part)}損毀 — 緊急脫離 (Bail Out)");
        }

        private void HandlePlayerExhausted()
        {
            if (!IsActive) return;
            FinishSession(false, "三離子耗盡 — 緊急脫離 (Bail Out)");
        }

        public void StartBattle(MissionMode mission, DifficultyLevel difficulty)
        {
            BindPlayerFailureEvents();
            ClearAllSpawned();

            CurrentMission = mission;
            CurrentDifficulty = difficulty;
            IsRangeChallenge = false;
            IsActive = true;
            ElapsedTime = 0f;
            EnemiesDefeated = 0;
            CurrentScore = 0;
            _totalTargetsSpawned = 0;
            _pendingNextWave = false;
            _waveTransitionTimer = 0f;

            GetDifficultyScales(difficulty, out _, out _, out _, out _timeLimit);

            TotalWaves = mission switch
            {
                MissionMode.DefenseWaves => 3,
                MissionMode.PatrolClear => 3,
                MissionMode.CoreHunt => 1,
                _ => 3
            };
            CurrentWave = 1;

            GameManager gm = GameManager.Instance;
            if (gm != null)
            {
                gm.DiscoverReferences();
                gm.ResetCombatSystems();
                gm.SetHQState(false, string.Empty);

                Vector3 spawn = gm.Manifest != null ? gm.Manifest.battleSpawn.ToVector3() : new Vector3(0f, 0f, 420f);
                gm.SafeSpawnPoint = spawn;
                gm.SafeSpawnYaw = 0f;

                if (gm.PlayerMotor != null) gm.PlayerMotor.Teleport(spawn, 0f);
                if (gm.CameraRig != null) gm.CameraRig.ResetBehind(0f, 6f);
                gm.SetMode(GameMode.Battle);
            }

            SpawnCurrentWave();
            OnWaveChanged?.Invoke(CurrentWave, TotalWaves);

            if (gm != null)
            {
                gm.Notify($"作戰開始：{ObjectiveSummary}");
            }
        }

        public void StartRangeChallenge()
        {
            BindPlayerFailureEvents();
            ClearAllSpawned();

            IsRangeChallenge = true;
            IsActive = true;
            ElapsedTime = 0f;
            _timeLimit = RangeChallengeTimeLimit;
            CurrentWave = 1;
            TotalWaves = 1;
            EnemiesDefeated = 0;
            CurrentScore = 0;
            _totalTargetsSpawned = RangeChallengeTargetCount;

            GameManager gm = GameManager.Instance;
            Vector3 spawn = new Vector3(0f, 0f, 340f);
            if (gm != null)
            {
                gm.DiscoverReferences();
                gm.ResetCombatSystems();
                gm.SetHQState(false, string.Empty);

                if (gm.Manifest != null)
                {
                    spawn = gm.Manifest.rangeSpawn.ToVector3();
                }

                gm.SafeSpawnPoint = spawn;
                gm.SafeSpawnYaw = 0f;

                if (gm.PlayerMotor != null) gm.PlayerMotor.Teleport(spawn, 0f);
                if (gm.CameraRig != null) gm.CameraRig.ResetBehind(0f, 4f);
                gm.SetMode(GameMode.RangeChallenge);
            }

            SpawnSixRangeTargets(spawn);
            if (gm != null)
            {
                gm.Notify("單人 6 標靶射擊挑戰開始！（限時 90 秒）");
            }
        }

        public void AbortSession(string reason = "任務中止")
        {
            if (!IsActive) return;
            ClearAllSpawned();
            IsActive = false;
            _pendingNextWave = false;

            if (GameManager.Instance != null)
            {
                GameManager.Instance.Notify(reason);
            }
        }

        private void Update()
        {
            if (!IsActive) return;

            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsPaused) return;

            float dt = Time.deltaTime;
            if (dt <= 0f) return;

            ElapsedTime += dt;
            if (ElapsedTime >= _timeLimit)
            {
                FinishSession(false, "任務時間耗盡");
                return;
            }

            if (_pendingNextWave)
            {
                _waveTransitionTimer -= dt;
                if (_waveTransitionTimer <= 0f)
                {
                    _pendingNextWave = false;
                    CurrentWave++;
                    SpawnCurrentWave();
                    OnWaveChanged?.Invoke(CurrentWave, TotalWaves);
                    if (gm != null)
                    {
                        gm.Notify($"第 {CurrentWave}/{TotalWaves} 波三離子兵逼近！");
                    }
                }
            }
        }

        private void SpawnCurrentWave()
        {
            GetDifficultyScales(CurrentDifficulty, out float hpScale, out float dmgScale, out float spdScale, out _);

            Vector3 arenaCenter = GameManager.Instance != null && GameManager.Instance.Manifest != null
                ? GameManager.Instance.Manifest.battleArenaCenter.ToVector3()
                : new Vector3(0f, 0f, 460f);

            TrionArchetype[] roster = GetWaveRoster(CurrentMission, CurrentWave);
            float ringRadius = CurrentMission == MissionMode.PatrolClear ? 34f : 26f;

            for (int i = 0; i < roster.Length; i++)
            {
                float angle = (i / (float)Mathf.Max(1, roster.Length)) * Mathf.PI * 2f + CurrentWave * 0.7f;
                float dist = roster[i] == TrionArchetype.RabitsBoss ? 22f : ringRadius + (i % 2) * 8f;
                Vector3 candidate = arenaCenter + new Vector3(Mathf.Cos(angle) * dist, 0f, Mathf.Sin(angle) * dist);
                candidate.y = SampleGroundHeight(candidate, arenaCenter.y);

                SpawnSoldier(roster[i], candidate, hpScale, dmgScale, spdScale);
            }
        }

        private static TrionArchetype[] GetWaveRoster(MissionMode mission, int wave)
        {
            if (mission == MissionMode.CoreHunt)
            {
                return new[]
                {
                    TrionArchetype.RabitsBoss,
                    TrionArchetype.IlgaShooter,
                    TrionArchetype.MarmodRusher,
                    TrionArchetype.BamsterScout,
                    TrionArchetype.IlgaShooter
                };
            }

            if (mission == MissionMode.PatrolClear)
            {
                return wave switch
                {
                    1 => new[] { TrionArchetype.BamsterScout, TrionArchetype.MarmodRusher, TrionArchetype.BamsterScout },
                    2 => new[] { TrionArchetype.IlgaShooter, TrionArchetype.MarmodRusher, TrionArchetype.IlgaShooter },
                    _ => new[] { TrionArchetype.BamsterScout, TrionArchetype.MarmodRusher, TrionArchetype.IlgaShooter, TrionArchetype.RabitsBoss }
                };
            }

            // DefenseWaves
            return wave switch
            {
                1 => new[] { TrionArchetype.BamsterScout, TrionArchetype.MarmodRusher, TrionArchetype.IlgaShooter },
                2 => new[] { TrionArchetype.MarmodRusher, TrionArchetype.MarmodRusher, TrionArchetype.IlgaShooter, TrionArchetype.BamsterScout },
                _ => new[] { TrionArchetype.RabitsBoss, TrionArchetype.IlgaShooter, TrionArchetype.MarmodRusher, TrionArchetype.BamsterScout }
            };
        }

        private void SpawnSoldier(
            TrionArchetype archetype,
            Vector3 position,
            float hpScale,
            float dmgScale,
            float spdScale)
        {
            _serialCounter++;
            var go = new GameObject($"TrionSoldier_{archetype}_{_serialCounter}");
            TrionSoldierAI ai = go.AddComponent<TrionSoldierAI>();
            ai.Initialize($"TS-{_serialCounter:00}", archetype, position, hpScale, dmgScale, spdScale);
            ai.OnDefeated += HandleEnemyDefeated;

            _activeEnemies.Add(ai);
            _totalTargetsSpawned++;
        }

        private void HandleEnemyDefeated(TrionSoldierAI soldier)
        {
            if (!IsActive || IsRangeChallenge) return;

            EnemiesDefeated++;
            int killPts = soldier.Archetype switch
            {
                TrionArchetype.RabitsBoss => 600,
                TrionArchetype.IlgaShooter => 220,
                TrionArchetype.MarmodRusher => 200,
                _ => 180
            };
            CurrentScore += killPts;

            if (AliveEnemyCount <= 0)
            {
                if (CurrentWave < TotalWaves)
                {
                    _pendingNextWave = true;
                    _waveTransitionTimer = 2.0f;
                    if (GameManager.Instance != null)
                    {
                        GameManager.Instance.Notify($"第 {CurrentWave} 波肅清完成，準備下一波敵軍...");
                    }
                }
                else
                {
                    FinishSession(true, "所有三離子兵威脅已清除");
                }
            }
        }

        private void SpawnSixRangeTargets(Vector3 playerSpawn)
        {
            Vector3[] offsets =
            {
                new Vector3(-7f, 0f, 18f),
                new Vector3(7f, 0f, 22f),
                new Vector3(0f, 0f, 30f),
                new Vector3(-11f, 0.5f, 38f),
                new Vector3(11f, 0.5f, 44f),
                new Vector3(0f, 1.0f, 54f)
            };

            float[] strafeAmps = { 0f, 0f, 3.2f, 4.5f, 4.5f, 6.0f };
            float[] strafeFreqs = { 0f, 0f, 1.4f, 1.7f, 1.9f, 2.2f };

            for (int i = 0; i < RangeChallengeTargetCount; i++)
            {
                Vector3 pos = playerSpawn + offsets[i];
                pos.y = SampleGroundHeight(pos, playerSpawn.y) + offsets[i].y;

                var go = new GameObject($"RangeTarget_{i + 1}");
                RangeChallengeTarget target = go.AddComponent<RangeChallengeTarget>();
                target.Initialize($"TGT-0{i + 1}", pos, 32f, strafeAmps[i], strafeFreqs[i]);
                target.OnDestroyed += HandleRangeTargetDestroyed;
                _activeRangeTargets.Add(target);
            }
        }

        private void HandleRangeTargetDestroyed(RangeChallengeTarget target)
        {
            if (!IsActive || !IsRangeChallenge) return;

            EnemiesDefeated++;
            CurrentScore += 250;

            if (AliveEnemyCount <= 0)
            {
                FinishSession(true, "全數 6 座靶場目標擊破完成！");
            }
        }

        private void FinishSession(bool victory, string reason)
        {
            if (!IsActive) return;
            IsActive = false;
            _pendingNextWave = false;

            GameManager gm = GameManager.Instance;
            float accuracy = gm != null && gm.ShootingSystem != null ? gm.ShootingSystem.Accuracy : 0f;
            float bodyIntegrity = gm != null && gm.BattleBody != null ? gm.BattleBody.TotalHealthRatio : 1f;

            float diffMult = CurrentDifficulty switch
            {
                DifficultyLevel.Elite => 1.35f,
                DifficultyLevel.Invasion => 1.75f,
                _ => 1.0f
            };

            int timeBonus = victory ? Mathf.RoundToInt(RemainingTime * (IsRangeChallenge ? 18f : 6f)) : 0;
            int accBonus = Mathf.RoundToInt(accuracy * 500f);
            int integrityBonus = victory ? Mathf.RoundToInt(bodyIntegrity * 300f) : 0;
            int finalScore = Mathf.RoundToInt((CurrentScore + timeBonus + accBonus + integrityBonus) * (IsRangeChallenge ? 1f : diffMult));
            CurrentScore = finalScore;

            string recordKey = IsRangeChallenge
                ? "range:solo6"
                : $"{CurrentMission}:{CurrentDifficulty}";

            bool isNewBest = UpdateBestRecord(recordKey, finalScore, ElapsedTime, accuracy, victory);

            BattleResult result = new BattleResult
            {
                Victory = victory,
                IsRangeChallenge = IsRangeChallenge,
                Mission = CurrentMission,
                Difficulty = CurrentDifficulty,
                Reason = reason,
                Score = finalScore,
                ElapsedTime = ElapsedTime,
                EnemiesDefeated = EnemiesDefeated,
                TotalTargets = _totalTargetsSpawned,
                Accuracy = accuracy,
                IsNewBest = isNewBest
            };

            ClearAllSpawned();

            if (gm != null)
            {
                gm.Notify(victory ? $"作戰勝利！分數 {finalScore}（{reason}）" : $"作戰結束：{reason}");
            }

            OnSessionFinished?.Invoke(result);
        }

        public BattleBestRecord GetBestRecord(MissionMode mission, DifficultyLevel difficulty)
        {
            string key = $"{mission}:{difficulty}";
            return _bestRecords.TryGetValue(key, out BattleBestRecord rec) ? rec : null;
        }

        public BattleBestRecord GetRangeBestRecord()
        {
            return _bestRecords.TryGetValue("range:solo6", out BattleBestRecord rec) ? rec : null;
        }

        private bool UpdateBestRecord(string key, int score, float time, float accuracy, bool victory)
        {
            if (!victory && score <= 0) return false;

            bool improved = false;
            if (!_bestRecords.TryGetValue(key, out BattleBestRecord existing))
            {
                _bestRecords[key] = new BattleBestRecord
                {
                    key = key,
                    bestScore = score,
                    bestTime = time,
                    bestAccuracy = accuracy
                };
                improved = true;
            }
            else if (score > existing.bestScore)
            {
                existing.bestScore = score;
                existing.bestTime = time;
                existing.bestAccuracy = Mathf.Max(existing.bestAccuracy, accuracy);
                improved = true;
            }

            if (improved)
            {
                SaveRecords();
            }

            return improved;
        }

        private void SaveRecords()
        {
            var blob = new RecordListBlob
            {
                records = new List<BattleBestRecord>(_bestRecords.Values)
            };
            try
            {
                PlayerPrefs.SetString(RecordsPrefsKey, JsonUtility.ToJson(blob));
                PlayerPrefs.Save();
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[BORDER] Failed to save battle records: {ex.Message}");
            }
        }

        private void LoadRecords()
        {
            _bestRecords.Clear();
            try
            {
                if (!PlayerPrefs.HasKey(RecordsPrefsKey)) return;
                string json = PlayerPrefs.GetString(RecordsPrefsKey, string.Empty);
                if (string.IsNullOrEmpty(json)) return;

                RecordListBlob blob = JsonUtility.FromJson<RecordListBlob>(json);
                if (blob?.records == null) return;

                for (int i = 0; i < blob.records.Count; i++)
                {
                    BattleBestRecord rec = blob.records[i];
                    if (rec != null && !string.IsNullOrEmpty(rec.key))
                    {
                        _bestRecords[rec.key] = rec;
                    }
                }
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[BORDER] Failed to load battle records: {ex.Message}");
            }
        }

        private void ClearAllSpawned()
        {
            for (int i = _activeEnemies.Count - 1; i >= 0; i--)
            {
                if (_activeEnemies[i] != null)
                {
                    _activeEnemies[i].OnDefeated -= HandleEnemyDefeated;
                    Destroy(_activeEnemies[i].gameObject);
                }
            }
            _activeEnemies.Clear();

            for (int i = _activeRangeTargets.Count - 1; i >= 0; i--)
            {
                if (_activeRangeTargets[i] != null)
                {
                    _activeRangeTargets[i].OnDestroyed -= HandleRangeTargetDestroyed;
                    Destroy(_activeRangeTargets[i].gameObject);
                }
            }
            _activeRangeTargets.Clear();
        }

        private static void GetDifficultyScales(
            DifficultyLevel difficulty,
            out float hpScale,
            out float dmgScale,
            out float spdScale,
            out float timeLimit)
        {
            switch (difficulty)
            {
                case DifficultyLevel.Elite:
                    hpScale = 1.3f;
                    dmgScale = 1.25f;
                    spdScale = 1.12f;
                    timeLimit = 270f;
                    break;
                case DifficultyLevel.Invasion:
                    hpScale = 1.65f;
                    dmgScale = 1.5f;
                    spdScale = 1.22f;
                    timeLimit = 240f;
                    break;
                default:
                    hpScale = 1.0f;
                    dmgScale = 1.0f;
                    spdScale = 1.0f;
                    timeLimit = 300f;
                    break;
            }
        }

        private static float SampleGroundHeight(Vector3 pos, float fallbackY)
        {
            if (Physics.Raycast(pos + Vector3.up * 40f, Vector3.down, out RaycastHit hit, 120f, ~0, QueryTriggerInteraction.Ignore))
            {
                return hit.point.y;
            }
            return fallbackY;
        }
    }
}
