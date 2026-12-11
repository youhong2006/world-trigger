using System;
using System.Collections.Generic;
using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace BorderFieldSystem
{
    public enum HQInteractableKind
    {
        Elevator,
        Seat,
        Bed,
        Console,
        Briefing,
        Radar,
        Medical,
        Armory,
        Training,
        Range,
        Projection
    }

    /// <summary>
    /// Interactive facility inside BORDER Headquarters (14-floor elevator panels, seating/beds,
    /// briefing consoles, tactical radar, medical bays, armory racks, SIM-01 training & range terminals).
    /// Tracks the closest focused interactable within 2.8 m in front of the player.
    /// </summary>
    public class HQInteractable : MonoBehaviour
    {
        private static readonly List<HQInteractable> ActiveInteractables = new List<HQInteractable>();
        private static int _lastScanFrame = -1;
        private static HQInteractable _seatedInteractable;

        public static HQInteractable CurrentFocused { get; private set; }

        [Header("Facility Identity")]
        public string interactableId = "";
        public string displayName = "BORDER 終端";
        public HQInteractableKind kind = HQInteractableKind.Console;
        [TextArea(2, 5)]
        public string descriptionText = "";

        [Header("Interaction Geometry")]
        public float interactRange = 2.8f;
        public float seatYawDeg = 0f;
        public Vector3 exitOffset = new Vector3(0f, 0f, 1.0f);
        public Vector3 customExitWorldPos;
        public bool hasCustomExitPos = false;

        public string PromptLabel
        {
            get
            {
                GameManager gm = GameManager.Instance;
                bool isSeated = gm != null && gm.PlayerMotor != null && gm.PlayerMotor.IsSeated;
                string label = string.IsNullOrEmpty(displayName) ? "設施" : displayName;

                if (isSeated && (kind == HQInteractableKind.Seat || kind == HQInteractableKind.Bed))
                {
                    return kind == HQInteractableKind.Bed ? "F 起身離開病床" : "F 起身離開座位";
                }

                return kind switch
                {
                    HQInteractableKind.Elevator => $"F 使用電梯選層 · {label}",
                    HQInteractableKind.Seat => $"F 就座 · {label}",
                    HQInteractableKind.Bed => $"F 休養就寢 · {label}",
                    HQInteractableKind.Medical => $"F 醫務診斷 / 恢復三離子 · {label}",
                    HQInteractableKind.Armory => $"F 開啟觸發器配裝 · {label}",
                    HQInteractableKind.Training => $"F 啟動虛擬戰鬥訓練 · {label}",
                    HQInteractableKind.Range => $"F 啟動射擊靶場挑戰 · {label}",
                    HQInteractableKind.Briefing => $"F 檢視作戰簡報 · {label}",
                    HQInteractableKind.Radar => $"F 檢視近界偵測雷達 · {label}",
                    HQInteractableKind.Projection => $"F 檢視立體投影資料 · {label}",
                    _ => $"F 操作終端 · {label}"
                };
            }
        }

        public void ConfigureFromManifest(HQInteractableData data)
        {
            if (data == null) return;

            interactableId = data.id ?? string.Empty;
            displayName = string.IsNullOrEmpty(data.name) ? "BORDER 設施" : data.name;
            descriptionText = data.text ?? string.Empty;
            seatYawDeg = data.yawDeg;

            Vector3 exitPos = data.exitPosition.ToVector3();
            Vector3 itemPos = data.position.ToVector3();
            if ((exitPos - itemPos).sqrMagnitude > 0.04f)
            {
                customExitWorldPos = exitPos;
                hasCustomExitPos = true;
            }
            else
            {
                hasCustomExitPos = false;
            }

            string t = (data.type ?? string.Empty).Trim().ToLowerInvariant();
            string k = (data.kind ?? string.Empty).Trim().ToLowerInvariant();

            if (t == "seat")
            {
                kind = HQInteractableKind.Seat;
            }
            else if (t == "bed")
            {
                kind = HQInteractableKind.Bed;
            }
            else
            {
                kind = k switch
                {
                    "elevator" => HQInteractableKind.Elevator,
                    "directory" => HQInteractableKind.Elevator,
                    "briefing" => HQInteractableKind.Briefing,
                    "radar" => HQInteractableKind.Radar,
                    "medical" => HQInteractableKind.Medical,
                    "loadout" => HQInteractableKind.Armory,
                    "inventory" => HQInteractableKind.Armory,
                    "armory" => HQInteractableKind.Armory,
                    "training" => HQInteractableKind.Training,
                    "missions" => HQInteractableKind.Training,
                    "range" => HQInteractableKind.Range,
                    "hologram" => HQInteractableKind.Projection,
                    "projection" => HQInteractableKind.Projection,
                    _ => HQInteractableKind.Console
                };
            }
        }

        private void OnEnable()
        {
            if (!ActiveInteractables.Contains(this))
            {
                ActiveInteractables.Add(this);
            }
        }

        private void OnDisable()
        {
            ActiveInteractables.Remove(this);
            if (CurrentFocused == this)
            {
                CurrentFocused = null;
            }
            if (_seatedInteractable == this)
            {
                _seatedInteractable = null;
            }
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            if (gm == null || gm.PlayerMotor == null)
            {
                if (CurrentFocused == this) CurrentFocused = null;
                return;
            }

            if (!gm.IsGameplayActive || (BorderTacticalHUD.Instance != null && BorderTacticalHUD.Instance.HasOpenModal))
            {
                if (CurrentFocused == this) CurrentFocused = null;
                return;
            }

            RefreshFocusedOncePerFrame(gm);

            if (WasInteractKeyPressed())
            {
                // If seated, F always stands up cleanly
                if (gm.PlayerMotor.IsSeated && _seatedInteractable == this)
                {
                    if (HQPortalTrigger.ConsumeInteractFrame())
                    {
                        StandUp(gm.PlayerMotor);
                    }
                    return;
                }

                // Do not steal F-key if a portal is active and closer
                if (HQPortalTrigger.ActiveNearbyPortal != null)
                {
                    return;
                }

                if (CurrentFocused == this && HQPortalTrigger.ConsumeInteractFrame())
                {
                    Interact();
                }
            }
        }

        public void Interact()
        {
            GameManager gm = GameManager.Instance;
            if (gm == null) return;

            BorderTacticalHUD hud = BorderTacticalHUD.Instance;

            switch (kind)
            {
                case HQInteractableKind.Elevator:
                    if (hud != null)
                    {
                        hud.ShowElevatorPanel();
                    }
                    else
                    {
                        gm.Notify("BORDER 主電梯終端就緒");
                    }
                    break;

                case HQInteractableKind.Seat:
                case HQInteractableKind.Bed:
                    ToggleSeat(gm);
                    break;

                case HQInteractableKind.Medical:
                    if (gm.TrionCore != null) gm.TrionCore.ResetFull();
                    if (gm.BattleBody != null) gm.BattleBody.ResetBody();
                    string medicalReport = gm.BattleBody != null
                        ? gm.BattleBody.GetMedicalReport()
                        : "戰鬥體各部位狀態正常（100%）。";
                    string medBody = string.IsNullOrEmpty(descriptionText)
                        ? $"醫務系統已完成三離子補充與戰鬥體修復。\n\n{medicalReport}"
                        : $"{descriptionText}\n\n【即時醫務報告】\n{medicalReport}";
                    gm.Notify("醫務系統：三離子儲量與戰鬥體已完全恢復");
                    hud?.ShowFacilityReport(displayName, kind, medBody);
                    break;

                case HQInteractableKind.Armory:
                    if (hud != null)
                    {
                        hud.OpenTerminalTab(BorderTacticalHUD.TerminalTab.Loadout);
                    }
                    else
                    {
                        gm.Notify(gm.TriggerArmory != null ? gm.TriggerArmory.GetInventorySummary() : "觸發器配裝終端");
                    }
                    break;

                case HQInteractableKind.Range:
                    if (HQWorldManager.Instance != null)
                    {
                        HQWorldManager.Instance.LaunchRangeChallengeFromAnywhere();
                    }
                    else if (gm.BattleSessionManager != null)
                    {
                        gm.BattleSessionManager.StartRangeChallenge();
                    }
                    else
                    {
                        gm.Notify("射擊靶場挑戰系統未就緒");
                    }
                    break;

                case HQInteractableKind.Training:
                    if (gm.BattleSessionManager != null)
                    {
                        bool isRangeStyle = !string.IsNullOrEmpty(displayName) &&
                                            (displayName.Contains("射擊") || displayName.Contains("靶場"));
                        if (isRangeStyle)
                        {
                            if (HQWorldManager.Instance != null)
                                HQWorldManager.Instance.LaunchRangeChallengeFromAnywhere();
                            else
                                gm.BattleSessionManager.StartRangeChallenge();
                        }
                        else
                        {
                            gm.Notify($"啟動 SIM-01 虛擬實戰訓練 · {displayName}");
                            if (HQWorldManager.Instance != null)
                                HQWorldManager.Instance.LaunchBattleFromAnywhere(MissionMode.DefenseWaves, DifficultyLevel.Standard);
                            else
                                gm.BattleSessionManager.StartBattle(MissionMode.DefenseWaves, DifficultyLevel.Standard);
                        }
                    }
                    else
                    {
                        hud?.OpenTerminalTab(BorderTacticalHUD.TerminalTab.Operations);
                    }
                    break;

                case HQInteractableKind.Briefing:
                case HQInteractableKind.Radar:
                case HQInteractableKind.Projection:
                case HQInteractableKind.Console:
                default:
                    string reportBody = BuildConsoleBody(gm);
                    if (hud != null)
                    {
                        hud.ShowFacilityReport(displayName, kind, reportBody);
                    }
                    else
                    {
                        gm.Notify($"{displayName}：{reportBody}");
                    }
                    break;
            }
        }

        private void ToggleSeat(GameManager gm)
        {
            BorderPlayerMotor motor = gm.PlayerMotor;
            if (motor == null) return;

            if (motor.IsSeated)
            {
                StandUp(motor);
                return;
            }

            Vector3 seatPos = transform.position;
            Vector3 exitPos = ResolveExitWorldPosition();
            motor.SetSeated(true, seatPos, seatYawDeg, exitPos);
            _seatedInteractable = this;

            if (gm.CameraRig != null)
            {
                gm.CameraRig.ResetBehind(seatYawDeg, 4f);
            }

            if (kind == HQInteractableKind.Bed)
            {
                if (gm.TrionCore != null) gm.TrionCore.ResetFull();
                if (gm.BattleBody != null) gm.BattleBody.ResetBody();
                gm.Notify($"已於「{displayName}」休養 — 三離子與戰鬥體完全恢復（按 F 或移動鍵起身）");
            }
            else
            {
                gm.Notify($"已就座於「{displayName}」（按 F 或移動鍵起身）");
            }
        }

        private void StandUp(BorderPlayerMotor motor)
        {
            Vector3 exitPos = ResolveExitWorldPosition();
            motor.SetSeated(false, exitPos, seatYawDeg, exitPos);
            _seatedInteractable = null;
            GameManager.Instance?.Notify("已起身");
        }

        private Vector3 ResolveExitWorldPosition()
        {
            if (hasCustomExitPos)
            {
                return customExitWorldPos;
            }

            Quaternion rot = Quaternion.Euler(0f, seatYawDeg, 0f);
            Vector3 offset = exitOffset.sqrMagnitude > 0.01f ? exitOffset : new Vector3(0f, 0f, 1.0f);
            return transform.position + rot * offset;
        }

        private string BuildConsoleBody(GameManager gm)
        {
            if (!string.IsNullOrWhiteSpace(descriptionText))
            {
                return descriptionText;
            }

            string floorInfo = HQWorldManager.Instance != null && HQWorldManager.Instance.CurrentFloorMeta != null
                ? $"BORDER {HQWorldManager.Instance.CurrentFloorMeta.id} · {HQWorldManager.Instance.CurrentFloorMeta.name}"
                : "BORDER 總部設施";

            return kind switch
            {
                HQInteractableKind.Briefing =>
                    $"{floorInfo}\n作戰簡報系統連線正常。可透過個人終端啟動三門市防衛波次、區域掃蕩或核心狩獵任務。",
                HQInteractableKind.Radar =>
                    $"{floorInfo}\n近界門（Gate）偵測雷達掃描中：警戒區域內無異常大型三離子反應，遠征警戒網運作穩定。",
                HQInteractableKind.Projection =>
                    $"{floorInfo}\n立體戰術投影系統待命中：近界各國軌道與三門市警戒區域地形資料已同步完成。",
                _ =>
                    $"{floorInfo}\n終端狀態正常。目前配裝：{(gm.TriggerArmory != null ? gm.TriggerArmory.GetInventorySummary() : "標準觸發器")}。"
            };
        }

        private static void RefreshFocusedOncePerFrame(GameManager gm)
        {
            if (_lastScanFrame == Time.frameCount) return;
            _lastScanFrame = Time.frameCount;

            BorderPlayerMotor motor = gm.PlayerMotor;
            if (motor == null)
            {
                CurrentFocused = null;
                return;
            }

            if (motor.IsSeated && _seatedInteractable != null)
            {
                CurrentFocused = _seatedInteractable;
                return;
            }

            Vector3 playerPos = motor.transform.position;
            Vector3 playerEye = playerPos + Vector3.up * 1.15f;
            Vector3 forward;
            if (gm.CameraRig != null && gm.CameraRig.MainCamera != null)
            {
                forward = gm.CameraRig.MainCamera.transform.forward;
            }
            else
            {
                forward = Quaternion.Euler(0f, motor.YawDeg, 0f) * Vector3.forward;
            }
            forward.y = 0f;
            if (forward.sqrMagnitude < 0.001f) forward = Vector3.forward;
            forward.Normalize();

            HQInteractable best = null;
            float bestScore = float.MaxValue;

            for (int i = ActiveInteractables.Count - 1; i >= 0; i--)
            {
                HQInteractable item = ActiveInteractables[i];
                if (item == null)
                {
                    ActiveInteractables.RemoveAt(i);
                    continue;
                }
                if (!item.isActiveAndEnabled) continue;

                float range = Mathf.Clamp(item.interactRange, 1.2f, 4.5f);
                Vector3 toItem = item.transform.position - playerEye;
                float dy = Mathf.Abs(item.transform.position.y - playerPos.y);
                if (dy > 2.6f) continue;

                Vector3 planar = new Vector3(toItem.x, 0f, toItem.z);
                float dist = planar.magnitude;
                if (dist > range) continue;

                float dot = dist > 0.08f ? Vector3.Dot(forward, planar / dist) : 1f;
                // Must be roughly in front of the player unless standing right beside it
                if (dot < 0.12f && dist > 1.35f) continue;

                float score = dist - dot * 0.75f;
                if (item.kind == HQInteractableKind.Elevator)
                {
                    score -= 0.25f;
                }

                if (score < bestScore)
                {
                    bestScore = score;
                    best = item;
                }
            }

            CurrentFocused = best;
        }

        private static bool WasInteractKeyPressed()
        {
            bool pressed = false;
#if ENABLE_LEGACY_INPUT_MANAGER
            pressed |= Input.GetKeyDown(KeyCode.F);
#endif
#if ENABLE_INPUT_SYSTEM
            Keyboard kb = Keyboard.current;
            if (kb != null)
            {
                pressed |= kb.fKey.wasPressedThisFrame;
            }
#endif
            return pressed;
        }
    }

    /// <summary>
    /// Smooth proximity automatic sliding door for BORDER HQ corridors & elevators
    /// with anti-crush safety hold so the leaves never close onto a standing player.
    /// </summary>
    public class HQSlidingDoor : MonoBehaviour
    {
        [Header("Door Leaves")]
        public Transform leftLeaf;
        public Transform rightLeaf;
        public bool alongX = true;
        public float slideDistance = 1.35f;

        [Header("Proximity & Safety")]
        public float openRadius = 3.2f;
        public float antiCrushRadius = 1.65f;
        public float holdSeconds = 1.8f;
        public float slideSpeed = 4.2f;

        public float CurrentOpenProgress { get; private set; }

        private Vector3 _leftClosedLocal;
        private Vector3 _rightClosedLocal;
        private float _holdTimer;
        private bool _initialized;

        private void Awake()
        {
            CaptureClosedPositions();
        }

        public void CaptureClosedPositions()
        {
            if (leftLeaf != null) _leftClosedLocal = leftLeaf.localPosition;
            if (rightLeaf != null) _rightClosedLocal = rightLeaf.localPosition;
            _initialized = true;
        }

        public void ForceOpen(float duration = 2.6f)
        {
            if (!_initialized) CaptureClosedPositions();
            _holdTimer = Mathf.Max(_holdTimer, duration);
            CurrentOpenProgress = 1f;
            ApplyLeafPositions();
        }

        private void Update()
        {
            if (!_initialized) CaptureClosedPositions();

            GameManager gm = GameManager.Instance;
            bool playerNear = false;
            bool playerInDoorway = false;

            if (gm != null && gm.PlayerMotor != null)
            {
                Vector3 delta = gm.PlayerMotor.transform.position - transform.position;
                float dy = Mathf.Abs(delta.y);
                if (dy <= 2.8f)
                {
                    float distSq = delta.x * delta.x + delta.z * delta.z;
                    playerNear = distSq <= openRadius * openRadius;
                    playerInDoorway = distSq <= antiCrushRadius * antiCrushRadius;
                }
            }

            if (playerNear)
            {
                _holdTimer = Mathf.Max(_holdTimer, holdSeconds);
            }
            else if (playerInDoorway)
            {
                // Anti-crush safety hold
                _holdTimer = Mathf.Max(_holdTimer, 0.5f);
            }
            else if (_holdTimer > 0f)
            {
                _holdTimer = Mathf.Max(0f, _holdTimer - Time.deltaTime);
            }

            float targetOpen = (_holdTimer > 0f || playerInDoorway) ? 1f : 0f;
            float next = Mathf.MoveTowards(CurrentOpenProgress, targetOpen, slideSpeed * Time.deltaTime);
            if (!Mathf.Approximately(next, CurrentOpenProgress))
            {
                CurrentOpenProgress = next;
                ApplyLeafPositions();
            }
        }

        private void ApplyLeafPositions()
        {
            float eased = CurrentOpenProgress * CurrentOpenProgress * (3f - 2f * CurrentOpenProgress);
            Vector3 axis = alongX ? Vector3.right : Vector3.forward;
            Vector3 offset = axis * (slideDistance * eased);

            if (leftLeaf != null)
            {
                leftLeaf.localPosition = _leftClosedLocal - offset;
            }
            if (rightLeaf != null)
            {
                rightLeaf.localPosition = _rightClosedLocal + offset;
            }
        }
    }
}
