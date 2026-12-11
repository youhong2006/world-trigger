using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.SceneManagement;

namespace BorderFieldSystem
{
    /// <summary>
    /// Manages bidirectional travel between Mikado City (ground main gate & 350 m exterior rooftop)
    /// and all 14 isolated BORDER Headquarters floor scenes (HQ_1F .. HQ_B3).
    /// Supports both multi-scene async loading (LoadSceneMode.Single with persistent player rig)
    /// and instant in-scene fallback interior switching when scenes are not yet in Build Settings.
    /// </summary>
    [DefaultExecutionOrder(-80)]
    public class HQWorldManager : MonoBehaviour
    {
        public const string CitySceneName = "MikadoCity";

        public static HQWorldManager Instance { get; private set; }

        [Header("Transition Settings")]
        [SerializeField] private bool preferMultiSceneLoading = true;

        public HQManifestRoot Manifest { get; private set; }
        public HQFloorMetaData CurrentFloorMeta { get; private set; }
        public bool IsTransitioning { get; private set; }
        public bool IsUsingFallbackInterior { get; private set; }

        public event Action<HQFloorMetaData> OnFloorChanged;

        private Coroutine _transitionRoutine;
        private GameObject _fallbackContainer;
        private readonly Dictionary<string, GameObject> _fallbackFloors = new Dictionary<string, GameObject>(StringComparer.OrdinalIgnoreCase);
        private readonly List<GameObject> _hiddenCityRoots = new List<GameObject>();
        private Color _savedAmbientLight;
        private Color _savedFogColor;
        private float _savedFogDensity;
        private bool _savedEnvironment;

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

            Manifest = HQManifestRoot.Load();
            SceneManager.sceneLoaded += HandleSceneLoaded;
        }

        private void Start()
        {
            SyncFloorStateFromActiveScene();
        }

        private void OnDestroy()
        {
            SceneManager.sceneLoaded -= HandleSceneLoaded;
            if (Instance == this)
            {
                Instance = null;
            }
        }

        /// <summary>
        /// Returns true when the player is standing on the real 350 m exterior BORDER HQ rooftop in Mikado City.
        /// </summary>
        public bool IsOnExteriorRooftop(Vector3 pos)
        {
            bool inHq = GameManager.Instance != null && GameManager.Instance.IsInHQ;
            return !inHq && pos.y >= 340f && Mathf.Abs(pos.x) < 620f && pos.z > -560f && pos.z < 260f;
        }

        /// <summary>
        /// Formats the HUD location breadcrumb matching World Trigger's Mikado City & HQ conventions.
        /// </summary>
        public string GetLocationBreadcrumb(Vector3 playerPos)
        {
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsInHQ)
            {
                HQFloorMetaData meta = CurrentFloorMeta ?? Manifest?.FindFloor(gm.ActiveFloorId);
                if (meta != null)
                {
                    return $"BORDER {meta.id} · {meta.name}";
                }
                return $"BORDER {gm.ActiveFloorId} · 總部內部";
            }

            if (IsOnExteriorRooftop(playerPos))
            {
                return "BORDER 外部真實頂樓 (350m)";
            }

            if (Mathf.Abs(playerPos.x) < 770f && playerPos.z > -680f && playerPos.z < 420f)
            {
                return "三門市 · BORDER 本部周邊";
            }

            if (playerPos.z > 1050f && playerPos.z < 1550f && Mathf.Abs(playerPos.x) < 1400f)
            {
                return "三門市 · 河川敷";
            }

            if (playerPos.x > 1600f && Mathf.Abs(playerPos.z - 120f) < 600f)
            {
                return "三門市 · 山丘公園";
            }

            return "三門市 · 警戒區域";
        }

        /// <summary>
        /// Enters BORDER Headquarters from Mikado City:
        /// - floorId == "1F" (default): ground main gate arrival at HQ1FEntry (0, 0, 2)
        /// - floorId == "RF": 350 m exterior rooftop penthouse arrival at RF elevatorOutside
        /// - any other floorId: arrives at that floor's elevatorOutside
        /// </summary>
        public void EnterHQ(string floorId = "1F")
        {
            if (IsTransitioning) return;
            EnsureManifest();

            string targetId = string.IsNullOrWhiteSpace(floorId) ? "1F" : floorId;
            HQFloorMetaData target = Manifest.FindFloor(targetId);
            if (target == null)
            {
                Debug.LogWarning($"[BORDER] Unable to resolve HQ floor '{targetId}'.");
                return;
            }

            Vector3 arrivalPos;
            float arrivalYaw;

            if (string.Equals(target.id, "1F", StringComparison.OrdinalIgnoreCase))
            {
                arrivalPos = Manifest.hq1FEntry.ToVector3();
                if (arrivalPos == Vector3.zero && target.spawn.ToVector3() != Vector3.zero)
                {
                    arrivalPos = target.spawn.ToVector3();
                }
                if (arrivalPos == Vector3.zero)
                {
                    arrivalPos = GameConfig.HQ1FEntry;
                }
                arrivalYaw = target.spawnYawDeg;
            }
            else
            {
                arrivalPos = ResolveElevatorOutsidePosition(target);
                arrivalYaw = ResolveElevatorExitYaw(target);
            }

            string arrivalNotice = string.Equals(target.id, "RF", StringComparison.OrdinalIgnoreCase)
                ? "已由 350 m 外部頂樓進入 BORDER 基地（RF 迎擊觀景平台）"
                : $"已進入 BORDER 總部基地 · {target.id} {target.name}";

            _transitionRoutine = StartCoroutine(TransitionToFloorRoutine(target, arrivalPos, arrivalYaw, arrivalNotice, true));
        }

        /// <summary>
        /// Rides the main BORDER HQ elevator to any of the 14 floors cleanly.
        /// </summary>
        public void GoToFloor(string floorId)
        {
            if (IsTransitioning) return;
            EnsureManifest();

            HQFloorMetaData target = Manifest.FindFloor(floorId);
            if (target == null)
            {
                Debug.LogWarning($"[BORDER] Floor '{floorId}' not found in HQ manifest.");
                return;
            }

            Vector3 arrivalPos = ResolveElevatorOutsidePosition(target);
            float arrivalYaw = ResolveElevatorExitYaw(target);
            string notice = $"電梯抵達 BORDER {target.id} · {target.name}";

            _transitionRoutine = StartCoroutine(TransitionToFloorRoutine(target, arrivalPos, arrivalYaw, notice, false));
        }

        /// <summary>
        /// Exits BORDER Headquarters back to Mikado City ground level at (0, 0, 282) facing South.
        /// </summary>
        public void ExitToCityGround()
        {
            if (IsTransitioning) return;
            EnsureManifest();

            Vector3 cityReturn = Manifest != null ? Manifest.cityGroundReturn.ToVector3() : GameConfig.CityGroundReturn;
            if (cityReturn == Vector3.zero)
            {
                cityReturn = GameConfig.CityGroundReturn;
            }

            _transitionRoutine = StartCoroutine(TransitionToCityRoutine(
                cityReturn,
                0f,
                "已返回三門市地面（BORDER 本部正面廣場）"
            ));
        }

        /// <summary>
        /// Exits BORDER Headquarters directly onto the real 350 m exterior rooftop at (0, 350, 147)
        /// facing South overlooking the rooftop helipad, anti-air turrets, and Mikado City.
        /// </summary>
        public void ExitToExteriorRoof()
        {
            if (IsTransitioning) return;
            EnsureManifest();

            Vector3 roofReturn = Manifest != null ? Manifest.cityRoofReturn.ToVector3() : GameConfig.CityRoofReturn;
            if (roofReturn.y < 100f)
            {
                roofReturn = GameConfig.CityRoofReturn;
            }

            _transitionRoutine = StartCoroutine(TransitionToCityRoutine(
                roofReturn,
                0f,
                "已直出 BORDER 外部基地真實頂樓（三門市 350 m 全景）"
            ));
        }

        /// <summary>
        /// Launches a solo combat mission cleanly from either Mikado City or any isolated HQ floor scene.
        /// </summary>
        public void LaunchBattleFromAnywhere(MissionMode mission, DifficultyLevel difficulty)
        {
            if (IsTransitioning) return;
            GameManager gm = GameManager.Instance;
            if (gm == null || gm.BattleSessionManager == null) return;

            if (!gm.IsInHQ)
            {
                gm.BattleSessionManager.StartBattle(mission, difficulty);
                return;
            }

            _transitionRoutine = StartCoroutine(ReturnToCityAndExecuteRoutine(() =>
            {
                GameManager.Instance?.BattleSessionManager?.StartBattle(mission, difficulty);
            }));
        }

        /// <summary>
        /// Launches the solo 6-target range challenge cleanly from either Mikado City or any isolated HQ floor scene.
        /// </summary>
        public void LaunchRangeChallengeFromAnywhere()
        {
            if (IsTransitioning) return;
            GameManager gm = GameManager.Instance;
            if (gm == null || gm.BattleSessionManager == null) return;

            if (!gm.IsInHQ)
            {
                gm.BattleSessionManager.StartRangeChallenge();
                return;
            }

            _transitionRoutine = StartCoroutine(ReturnToCityAndExecuteRoutine(() =>
            {
                GameManager.Instance?.BattleSessionManager?.StartRangeChallenge();
            }));
        }

        /// <summary>
        /// Returns cleanly to Mikado City overview mode from either the city or any isolated HQ floor scene.
        /// </summary>
        public void ReturnToCityOverview()
        {
            if (IsTransitioning) return;
            GameManager gm = GameManager.Instance;
            if (gm == null) return;

            if (!gm.IsInHQ)
            {
                gm.ReturnToOverview();
                return;
            }

            _transitionRoutine = StartCoroutine(ReturnToCityAndExecuteRoutine(() =>
            {
                GameManager.Instance?.ReturnToOverview();
            }));
        }

        private IEnumerator ReturnToCityAndExecuteRoutine(Action onReady)
        {
            EnsureManifest();
            Vector3 ground = Manifest != null ? Manifest.cityGroundReturn.ToVector3() : GameConfig.CityGroundReturn;
            yield return TransitionToCityRoutine(ground, 0f, "正在切換至三門市實戰場域...");
            onReady?.Invoke();
        }

        private IEnumerator TransitionToFloorRoutine(
            HQFloorMetaData target,
            Vector3 arrivalPos,
            float arrivalYaw,
            string toastMessage,
            bool enteringFromCity)
        {
            IsTransitioning = true;
            HQPortalTrigger.SetGlobalCooldown(GameConfig.PortalCooldown);

            GameManager gm = GameManager.Instance;
            PreparePlayerForTransition(gm);

            if (gm != null && gm.BattleSessionManager != null && gm.BattleSessionManager.IsActive)
            {
                gm.BattleSessionManager.AbortSession("進入 BORDER 總部，中止外部作戰");
            }

            string sceneName = string.IsNullOrEmpty(target.sceneName) ? $"HQ_{target.id}" : target.sceneName;
            bool canLoadScene = preferMultiSceneLoading && IsSceneInBuildSettings(sceneName);

            if (canLoadScene)
            {
                IsUsingFallbackInterior = false;
                TeardownFallbackInterior();
                EnsurePersistentCoreObjects(gm);

                if (!string.Equals(SceneManager.GetActiveScene().name, sceneName, StringComparison.OrdinalIgnoreCase))
                {
                    AsyncOperation loadOp = SceneManager.LoadSceneAsync(sceneName, LoadSceneMode.Single);
                    if (loadOp != null)
                    {
                        while (!loadOp.isDone)
                        {
                            yield return null;
                        }
                    }
                    // Allow newly loaded colliders, interactables, and portals to initialize
                    yield return null;
                }
            }
            else
            {
                // Instant In-Scene Floor Switching fallback when scenes are not in Build Settings
                IsUsingFallbackInterior = true;
                if (enteringFromCity || _hiddenCityRoots.Count == 0)
                {
                    HideCitySceneRootsForFallback(gm);
                }
                ActivateFallbackFloor(target);
                ApplyFallbackFloorLighting(target.id);
                yield return null;
            }

            CurrentFloorMeta = target;
            if (gm != null)
            {
                gm.DiscoverReferences();
                gm.SetHQState(true, target.id);
                gm.SafeSpawnPoint = arrivalPos;
                gm.SafeSpawnYaw = arrivalYaw;
                gm.SetMode(GameMode.HQInterior);
                gm.SetPaused(false);
                gm.SetCursorLocked(true);
            }

            TeleportPlayerClean(gm, arrivalPos, arrivalYaw);
            OpenNearbyElevatorDoors(arrivalPos);
            HQPortalTrigger.SetGlobalCooldown(GameConfig.PortalCooldown);

            OnFloorChanged?.Invoke(target);
            gm?.Notify(toastMessage);

            IsTransitioning = false;
            _transitionRoutine = null;
        }

        private IEnumerator TransitionToCityRoutine(Vector3 returnPos, float returnYaw, string toastMessage)
        {
            IsTransitioning = true;
            HQPortalTrigger.SetGlobalCooldown(GameConfig.PortalCooldown);

            GameManager gm = GameManager.Instance;
            PreparePlayerForTransition(gm);

            bool needCitySceneLoad = !IsUsingFallbackInterior &&
                                     preferMultiSceneLoading &&
                                     !string.Equals(SceneManager.GetActiveScene().name, CitySceneName, StringComparison.OrdinalIgnoreCase) &&
                                     IsSceneInBuildSettings(CitySceneName);

            if (needCitySceneLoad)
            {
                EnsurePersistentCoreObjects(gm);
                AsyncOperation loadOp = SceneManager.LoadSceneAsync(CitySceneName, LoadSceneMode.Single);
                if (loadOp != null)
                {
                    while (!loadOp.isDone)
                    {
                        yield return null;
                    }
                }
                yield return null;
                CleanupDuplicateSceneSystems(gm);
            }
            else if (IsUsingFallbackInterior)
            {
                RestoreCitySceneRootsFromFallback();
                IsUsingFallbackInterior = false;
                yield return null;
            }

            CurrentFloorMeta = null;

            if (gm != null)
            {
                gm.DiscoverReferences();
                gm.SetHQState(false, string.Empty);
                gm.SafeSpawnPoint = returnPos;
                gm.SafeSpawnYaw = returnYaw;
                gm.SetMode(GameMode.Exploring);
                gm.SetPaused(false);
                gm.SetCursorLocked(true);
                gm.ApplyDayNightLighting(gm.IsDay);
            }

            TeleportPlayerClean(gm, returnPos, returnYaw);
            HQPortalTrigger.SetGlobalCooldown(GameConfig.PortalCooldown);

            OnFloorChanged?.Invoke(null);
            gm?.Notify(toastMessage);

            IsTransitioning = false;
            _transitionRoutine = null;
        }

        private void HandleSceneLoaded(Scene scene, LoadSceneMode mode)
        {
            if (GameManager.Instance != null)
            {
                CleanupDuplicateSceneSystems(GameManager.Instance);
                GameManager.Instance.DiscoverReferences();
            }

            if (!IsTransitioning)
            {
                SyncFloorStateFromActiveScene();
            }
        }

        private void SyncFloorStateFromActiveScene()
        {
            EnsureManifest();
            string activeName = SceneManager.GetActiveScene().name;
            if (Manifest != null && Manifest.floors != null)
            {
                for (int i = 0; i < Manifest.floors.Count; i++)
                {
                    HQFloorMetaData floor = Manifest.floors[i];
                    if (floor != null && string.Equals(floor.sceneName, activeName, StringComparison.OrdinalIgnoreCase))
                    {
                        CurrentFloorMeta = floor;
                        GameManager.Instance?.SetHQState(true, floor.id);
                        OnFloorChanged?.Invoke(floor);
                        return;
                    }
                }
            }
        }

        private void EnsureManifest()
        {
            if (Manifest == null)
            {
                Manifest = GameManager.Instance != null && GameManager.Instance.Manifest != null
                    ? GameManager.Instance.Manifest
                    : HQManifestRoot.Load();
            }
        }

        private static bool IsSceneInBuildSettings(string sceneName)
        {
            return !string.IsNullOrEmpty(sceneName) && Application.CanStreamedLevelBeLoaded(sceneName);
        }

        private static void EnsurePersistentCoreObjects(GameManager gm)
        {
            if (gm != null)
            {
                DontDestroyOnLoad(gm.transform.root.gameObject);
                if (gm.PlayerMotor != null)
                {
                    DontDestroyOnLoad(gm.PlayerMotor.transform.root.gameObject);
                }
                if (gm.CameraRig != null)
                {
                    DontDestroyOnLoad(gm.CameraRig.transform.root.gameObject);
                }
            }

            if (BorderTacticalHUD.Instance != null)
            {
                DontDestroyOnLoad(BorderTacticalHUD.Instance.transform.root.gameObject);
            }
        }

        private static void CleanupDuplicateSceneSystems(GameManager primaryGm)
        {
            if (primaryGm == null) return;

            BorderPlayerMotor primaryMotor = primaryGm.PlayerMotor;
            if (primaryMotor != null)
            {
                BorderPlayerMotor[] allMotors = FindObjectsByType<BorderPlayerMotor>(FindObjectsSortMode.None);
                for (int i = 0; i < allMotors.Length; i++)
                {
                    if (allMotors[i] != null && allMotors[i] != primaryMotor)
                    {
                        Destroy(allMotors[i].transform.root.gameObject);
                    }
                }
            }

            EventSystem[] eventSystems = FindObjectsByType<EventSystem>(FindObjectsSortMode.None);
            if (eventSystems.Length > 1)
            {
                EventSystem keep = EventSystem.current != null ? EventSystem.current : eventSystems[0];
                for (int i = 0; i < eventSystems.Length; i++)
                {
                    if (eventSystems[i] != null && eventSystems[i] != keep)
                    {
                        Destroy(eventSystems[i].gameObject);
                    }
                }
            }
        }

        private static void PreparePlayerForTransition(GameManager gm)
        {
            if (gm == null) return;

            if (gm.PlayerMotor != null && gm.PlayerMotor.IsSeated)
            {
                Vector3 pos = gm.PlayerMotor.transform.position;
                gm.PlayerMotor.SetSeated(false, pos, gm.PlayerMotor.YawDeg, pos);
            }

            if (gm.GrasshopperTrigger != null)
            {
                gm.GrasshopperTrigger.ClearAllPads();
            }

            if (gm.ShootingSystem != null)
            {
                gm.ShootingSystem.ResetAll();
            }
        }

        private static void TeleportPlayerClean(GameManager gm, Vector3 pos, float yawDeg)
        {
            if (gm == null) return;

            if (gm.PlayerMotor != null)
            {
                gm.PlayerMotor.Teleport(pos, yawDeg);
            }

            if (gm.CameraRig != null)
            {
                gm.CameraRig.ResetBehind(yawDeg, 4f);
            }
        }

        private static Vector3 ResolveElevatorOutsidePosition(HQFloorMetaData floor)
        {
            if (floor == null) return GameConfig.HQ1FEntry;
            Vector3 outside = floor.elevatorOutside.ToVector3();
            if (outside.sqrMagnitude > 0.01f) return outside;
            Vector3 elev = floor.elevatorSpawn.ToVector3();
            if (elev.sqrMagnitude > 0.01f) return elev;
            return floor.spawn.ToVector3();
        }

        private static float ResolveElevatorExitYaw(HQFloorMetaData floor)
        {
            if (floor == null) return 180f;
            Vector3 dir = floor.elevatorOutside.ToVector3() - floor.elevatorSpawn.ToVector3();
            dir.y = 0f;
            if (dir.sqrMagnitude > 0.01f)
            {
                return Mathf.Atan2(dir.x, dir.z) * Mathf.Rad2Deg;
            }
            return floor.spawnYawDeg;
        }

        private static void OpenNearbyElevatorDoors(Vector3 arrivalPos)
        {
            HQSlidingDoor[] doors = FindObjectsByType<HQSlidingDoor>(FindObjectsSortMode.None);
            for (int i = 0; i < doors.Length; i++)
            {
                if (doors[i] == null) continue;
                Vector3 delta = doors[i].transform.position - arrivalPos;
                delta.y = 0f;
                if (delta.sqrMagnitude <= 49f)
                {
                    doors[i].ForceOpen(2.6f);
                }
            }
        }

        #region In-Scene Fallback Interior (when HQ scenes are not yet added to Build Settings)

        private void HideCitySceneRootsForFallback(GameManager gm)
        {
            if (!_savedEnvironment)
            {
                _savedAmbientLight = RenderSettings.ambientLight;
                _savedFogColor = RenderSettings.fogColor;
                _savedFogDensity = RenderSettings.fogDensity;
                _savedEnvironment = true;
            }

            Scene activeScene = SceneManager.GetActiveScene();
            GameObject[] roots = activeScene.GetRootGameObjects();
            Transform gmRoot = gm != null ? gm.transform.root : null;
            Transform playerRoot = gm != null && gm.PlayerMotor != null ? gm.PlayerMotor.transform.root : null;
            Transform camRoot = gm != null && gm.CameraRig != null ? gm.CameraRig.transform.root : null;
            Transform hudRoot = BorderTacticalHUD.Instance != null ? BorderTacticalHUD.Instance.transform.root : null;

            for (int i = 0; i < roots.Length; i++)
            {
                GameObject root = roots[i];
                if (root == null || !root.activeSelf) continue;
                Transform t = root.transform;
                if (t == transform.root || t == gmRoot || t == playerRoot || t == camRoot || t == hudRoot) continue;
                if (_fallbackContainer != null && root == _fallbackContainer) continue;
                if (root.GetComponentInChildren<EventSystem>(true) != null) continue;

                root.SetActive(false);
                _hiddenCityRoots.Add(root);
            }
        }

        private void RestoreCitySceneRootsFromFallback()
        {
            TeardownFallbackInterior();
            for (int i = 0; i < _hiddenCityRoots.Count; i++)
            {
                if (_hiddenCityRoots[i] != null)
                {
                    _hiddenCityRoots[i].SetActive(true);
                }
            }
            _hiddenCityRoots.Clear();

            if (_savedEnvironment)
            {
                RenderSettings.ambientLight = _savedAmbientLight;
                RenderSettings.fogColor = _savedFogColor;
                RenderSettings.fogDensity = _savedFogDensity;
                _savedEnvironment = false;
            }
        }

        private void TeardownFallbackInterior()
        {
            if (_fallbackContainer != null)
            {
                Destroy(_fallbackContainer);
                _fallbackContainer = null;
            }
            _fallbackFloors.Clear();
        }

        private void ActivateFallbackFloor(HQFloorMetaData floor)
        {
            if (_fallbackContainer == null)
            {
                _fallbackContainer = new GameObject("HQ_FallbackInteriorRoot");
            }

            foreach (var kvp in _fallbackFloors)
            {
                if (kvp.Value != null)
                {
                    kvp.Value.SetActive(false);
                }
            }

            if (_fallbackFloors.TryGetValue(floor.id, out GameObject existing) && existing != null)
            {
                existing.SetActive(true);
                return;
            }

            GameObject room = BuildFallbackFloorGeometry(floor);
            room.transform.SetParent(_fallbackContainer.transform, false);
            _fallbackFloors[floor.id] = room;
        }

        private GameObject BuildFallbackFloorGeometry(HQFloorMetaData floor)
        {
            GameObject root = new GameObject($"HQ_Fallback_{floor.id}");

            float minX = floor.mapXMin < floor.mapXMax ? floor.mapXMin : -26f;
            float maxX = floor.mapXMin < floor.mapXMax ? floor.mapXMax : 26f;
            float minZ = floor.mapZMin < floor.mapZMax ? floor.mapZMin : -28f;
            float maxZ = floor.mapZMin < floor.mapZMax ? floor.mapZMax : 28f;

            float width = Mathf.Clamp(maxX - minX, 24f, 90f);
            float depth = Mathf.Clamp(maxZ - minZ, 24f, 90f);
            float centerX = (minX + maxX) * 0.5f;
            float centerZ = (minZ + maxZ) * 0.5f;
            float floorY = floor.spawn.y;
            float ceilingH = string.Equals(floor.id, "RF", StringComparison.OrdinalIgnoreCase) ? 1.35f : 7.5f;

            Material floorMat = GameManager.CreateTrionMaterial(new Color(0.76f, 0.80f, 0.85f, 1f), Color.black);
            Material wallMat = GameManager.CreateTrionMaterial(new Color(0.18f, 0.25f, 0.34f, 1f), Color.black);
            Material cyanMat = GameManager.CreateTrionMaterial(GameConfig.TacticalCyan, GameConfig.TacticalCyan * 1.4f);

            // Walkable slab
            GameObject slab = GameObject.CreatePrimitive(PrimitiveType.Cube);
            slab.name = "FloorSlab";
            slab.transform.SetParent(root.transform, false);
            slab.transform.position = new Vector3(centerX, floorY - 0.5f, centerZ);
            slab.transform.localScale = new Vector3(width + 4f, 1f, depth + 4f);
            slab.GetComponent<Renderer>().sharedMaterial = floorMat;

            // Perimeter walls (or parapet for RF)
            CreateWall(root.transform, "Wall_North", new Vector3(centerX, floorY + ceilingH * 0.5f, minZ - 0.5f), new Vector3(width + 2f, ceilingH, 1f), wallMat);
            CreateWall(root.transform, "Wall_South", new Vector3(centerX, floorY + ceilingH * 0.5f, maxZ + 0.5f), new Vector3(width + 2f, ceilingH, 1f), wallMat);
            CreateWall(root.transform, "Wall_West", new Vector3(minX - 0.5f, floorY + ceilingH * 0.5f, centerZ), new Vector3(1f, ceilingH, depth + 2f), wallMat);
            CreateWall(root.transform, "Wall_East", new Vector3(maxX + 0.5f, floorY + ceilingH * 0.5f, centerZ), new Vector3(1f, ceilingH, depth + 2f), wallMat);

            // Cyan tactical floor guide strip
            GameObject strip = GameObject.CreatePrimitive(PrimitiveType.Cube);
            strip.name = "TacticalGuideStrip";
            strip.transform.SetParent(root.transform, false);
            strip.transform.position = new Vector3(0f, floorY + 0.02f, centerZ);
            strip.transform.localScale = new Vector3(0.28f, 0.04f, depth - 4f);
            Destroy(strip.GetComponent<Collider>());
            strip.GetComponent<Renderer>().sharedMaterial = cyanMat;

            // Lighting
            GameObject lightGo = new GameObject("FallbackFloorLight");
            lightGo.transform.SetParent(root.transform, false);
            lightGo.transform.rotation = Quaternion.Euler(50f, -30f, 0f);
            Light dirLight = lightGo.AddComponent<Light>();
            dirLight.type = LightType.Directional;
            dirLight.intensity = string.Equals(floor.id, "B2", StringComparison.OrdinalIgnoreCase) || string.Equals(floor.id, "B3", StringComparison.OrdinalIgnoreCase)
                ? 1.0f
                : 1.6f;
            dirLight.color = string.Equals(floor.id, "RF", StringComparison.OrdinalIgnoreCase)
                ? new Color(1f, 0.96f, 0.89f)
                : new Color(0.92f, 0.96f, 1f);

            // Elevator console interactable
            Vector3 elevPos = floor.elevatorSpawn.ToVector3();
            GameObject elevGo = GameObject.CreatePrimitive(PrimitiveType.Cube);
            elevGo.name = $"ElevatorConsole_{floor.id}";
            elevGo.transform.SetParent(root.transform, false);
            elevGo.transform.position = elevPos + new Vector3(1.8f, 1.2f, 0f);
            elevGo.transform.localScale = new Vector3(0.55f, 1.6f, 0.35f);
            elevGo.GetComponent<Renderer>().sharedMaterial = cyanMat;
            HQInteractable elevInteract = elevGo.AddComponent<HQInteractable>();
            elevInteract.displayName = "電梯樓層選擇面板";
            elevInteract.kind = HQInteractableKind.Elevator;
            elevInteract.descriptionText = $"BORDER {floor.id} · {floor.name} 主電梯控制終端";

            // Spawn manifest interactables
            if (floor.interactables != null)
            {
                for (int i = 0; i < floor.interactables.Count; i++)
                {
                    HQInteractableData item = floor.interactables[i];
                    if (item == null || string.Equals(item.type, "door", StringComparison.OrdinalIgnoreCase)) continue;

                    GameObject marker = new GameObject(string.IsNullOrEmpty(item.id) ? $"Interactable_{i}" : item.id);
                    marker.transform.SetParent(root.transform, false);
                    marker.transform.position = item.position.ToVector3();
                    HQInteractable interactable = marker.AddComponent<HQInteractable>();
                    interactable.ConfigureFromManifest(item);
                }
            }

            // Spawn exit portals on 1F and RF
            if (string.Equals(floor.id, "1F", StringComparison.OrdinalIgnoreCase))
            {
                SpawnFallbackPortal(root.transform, "HQ1FExitPortal", Manifest.hq1FExitPortal.ToVector3(), HQPortalKind.HQ1FExit, 6f, 6.5f);
            }
            else if (string.Equals(floor.id, "RF", StringComparison.OrdinalIgnoreCase))
            {
                SpawnFallbackPortal(root.transform, "HQRFRoofExitPortal", Manifest.hqRFRoofPortal.ToVector3(), HQPortalKind.HQRFRoofExit, 3.6f, 4.8f);
            }

            return root;
        }

        private static void CreateWall(Transform parent, string wallName, Vector3 pos, Vector3 scale, Material mat)
        {
            GameObject wall = GameObject.CreatePrimitive(PrimitiveType.Cube);
            wall.name = wallName;
            wall.transform.SetParent(parent, false);
            wall.transform.position = pos;
            wall.transform.localScale = scale;
            wall.GetComponent<Renderer>().sharedMaterial = mat;
        }

        private static void SpawnFallbackPortal(Transform parent, string portalName, Vector3 pos, HQPortalKind kind, float halfWidth, float height)
        {
            GameObject portalGo = new GameObject(portalName);
            portalGo.transform.SetParent(parent, false);
            portalGo.transform.position = pos;

            BoxCollider trigger = portalGo.AddComponent<BoxCollider>();
            trigger.isTrigger = true;
            trigger.center = new Vector3(0f, height * 0.5f, 0f);
            trigger.size = new Vector3(halfWidth * 2f, height, 2.8f);

            HQPortalTrigger portal = portalGo.AddComponent<HQPortalTrigger>();
            portal.portalKind = kind;
            portal.halfWidth = halfWidth;

            GameObject curtain = GameObject.CreatePrimitive(PrimitiveType.Cube);
            curtain.name = "TrionCurtain";
            curtain.transform.SetParent(portalGo.transform, false);
            curtain.transform.localPosition = new Vector3(0f, height * 0.5f, 0f);
            curtain.transform.localScale = new Vector3(halfWidth * 1.9f, height, 0.16f);
            Destroy(curtain.GetComponent<Collider>());
            curtain.GetComponent<Renderer>().sharedMaterial = GameManager.CreateTrionMaterial(
                new Color(0.11f, 0.58f, 0.62f, 0.36f),
                GameConfig.TacticalCyan * 0.75f,
                true
            );
        }

        private static void ApplyFallbackFloorLighting(string floorId)
        {
            if (string.Equals(floorId, "B2", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(floorId, "B3", StringComparison.OrdinalIgnoreCase))
            {
                RenderSettings.ambientLight = new Color(0.14f, 0.22f, 0.32f, 1f);
                RenderSettings.fogColor = new Color(0.06f, 0.11f, 0.18f, 1f);
                RenderSettings.fogDensity = 0.006f;
            }
            else if (string.Equals(floorId, "RF", StringComparison.OrdinalIgnoreCase))
            {
                RenderSettings.ambientLight = new Color(0.60f, 0.68f, 0.78f, 1f);
                RenderSettings.fogColor = new Color(0.72f, 0.84f, 0.90f, 1f);
                RenderSettings.fogDensity = 0.0012f;
            }
            else
            {
                RenderSettings.ambientLight = new Color(0.56f, 0.62f, 0.70f, 1f);
                RenderSettings.fogColor = new Color(0.84f, 0.89f, 0.94f, 1f);
                RenderSettings.fogDensity = 0.0025f;
            }
        }

        #endregion
    }
}
