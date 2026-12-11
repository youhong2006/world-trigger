using System.Collections.Generic;
using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace BorderFieldSystem
{
    public enum HQPortalKind
    {
        CityMainGate,
        CityExteriorRoof,
        HQ1FExit,
        HQRFRoofExit
    }

    /// <summary>
    /// Bidirectional portal trigger linking Mikado City (ground main gate & 350 m real exterior rooftop)
    /// and BORDER Headquarters (1F lobby & RF rooftop platform).
    /// Supports both walk-through (OnTriggerEnter + swept plane crossing) and F-key proximity interaction
    /// with a shared 1.2 s global cooldown so arrivals never bounce back.
    /// </summary>
    [RequireComponent(typeof(BoxCollider))]
    public class HQPortalTrigger : MonoBehaviour
    {
        private static readonly List<HQPortalTrigger> ActivePortals = new List<HQPortalTrigger>();
        private static float _globalCooldownUntil;
        private static int _lastScanFrame = -1;
        private static int _lastInteractFrame = -1;

        public static HQPortalTrigger ActiveNearbyPortal { get; private set; }
        public static bool IsOnCooldown => Time.unscaledTime < _globalCooldownUntil;
        public static float RemainingCooldown => Mathf.Max(0f, _globalCooldownUntil - Time.unscaledTime);

        [Header("Portal Identity")]
        public HQPortalKind portalKind = HQPortalKind.CityMainGate;
        public string targetFloorId = "1F";
        public string customPromptLabel = "";

        [Header("Detection Envelope")]
        public float halfWidth = 6.0f;
        public float interactRadius = 3.2f;
        public float minHeightOffset = -0.5f;
        public float maxHeightOffset = 3.5f;
        public bool enableWalkThrough = true;

        private bool _hasPrevLocalPos;
        private Vector3 _prevLocalPos;

        public string PromptLabel
        {
            get
            {
                if (!string.IsNullOrEmpty(customPromptLabel))
                {
                    return customPromptLabel;
                }

                return portalKind switch
                {
                    HQPortalKind.CityMainGate => "F 進入 BORDER 基地",
                    HQPortalKind.CityExteriorRoof => "F 進入 BORDER 基地內部電梯（RF）",
                    HQPortalKind.HQ1FExit => "F 返回三門市",
                    HQPortalKind.HQRFRoofExit => "F 前往外部基地真實頂樓（三門市 350 m）",
                    _ => "F 傳送"
                };
            }
        }

        public static void SetGlobalCooldown(float seconds = GameConfig.PortalCooldown)
        {
            float target = Time.unscaledTime + Mathf.Max(0.1f, seconds);
            if (target > _globalCooldownUntil)
            {
                _globalCooldownUntil = target;
            }
        }

        public static bool ConsumeInteractFrame()
        {
            if (_lastInteractFrame == Time.frameCount) return false;
            _lastInteractFrame = Time.frameCount;
            return true;
        }

        private void Awake()
        {
            BoxCollider col = GetComponent<BoxCollider>();
            if (col != null)
            {
                col.isTrigger = true;
            }
        }

        private void OnEnable()
        {
            if (!ActivePortals.Contains(this))
            {
                ActivePortals.Add(this);
            }
            _hasPrevLocalPos = false;
        }

        private void OnDisable()
        {
            ActivePortals.Remove(this);
            if (ActiveNearbyPortal == this)
            {
                ActiveNearbyPortal = null;
            }
            _hasPrevLocalPos = false;
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            if (gm == null || gm.PlayerMotor == null)
            {
                if (ActiveNearbyPortal == this) ActiveNearbyPortal = null;
                _hasPrevLocalPos = false;
                return;
            }

            if (!gm.IsGameplayActive)
            {
                if (ActiveNearbyPortal == this) ActiveNearbyPortal = null;
                _hasPrevLocalPos = false;
                return;
            }

            if (BorderTacticalHUD.Instance != null && BorderTacticalHUD.Instance.HasOpenModal)
            {
                _hasPrevLocalPos = false;
                return;
            }

            Vector3 playerPos = gm.PlayerMotor.transform.position;
            RefreshClosestPortalOncePerFrame(playerPos);

            if (IsOnCooldown || (HQWorldManager.Instance != null && HQWorldManager.Instance.IsTransitioning))
            {
                _hasPrevLocalPos = false;
                return;
            }

            // Swept walk-through crossing check (handles high-speed Grasshopper jumps and CharacterController motion)
            Vector3 localPos = transform.InverseTransformPoint(playerPos);
            if (enableWalkThrough && _hasPrevLocalPos)
            {
                bool crossedPlane = (_prevLocalPos.z > 0.05f && localPos.z <= 0.05f) ||
                                    (_prevLocalPos.z < -0.05f && localPos.z >= -0.05f);
                bool withinSpan = Mathf.Abs(localPos.x) <= halfWidth &&
                                  Mathf.Abs(_prevLocalPos.x) <= halfWidth + 1.5f &&
                                  localPos.y >= minHeightOffset &&
                                  localPos.y <= maxHeightOffset &&
                                  (_prevLocalPos - localPos).sqrMagnitude < 64f;

                if (crossedPlane && withinSpan)
                {
                    _hasPrevLocalPos = false;
                    ActivatePortal();
                    return;
                }
            }

            _prevLocalPos = localPos;
            _hasPrevLocalPos = true;

            // F-key proximity interaction
            if (ActiveNearbyPortal == this && WasInteractKeyPressed() && ConsumeInteractFrame())
            {
                ActivatePortal();
            }
        }

        private void OnTriggerEnter(Collider other)
        {
            if (!enableWalkThrough || IsOnCooldown) return;

            GameManager gm = GameManager.Instance;
            if (gm == null || !gm.IsGameplayActive) return;
            if (BorderTacticalHUD.Instance != null && BorderTacticalHUD.Instance.HasOpenModal) return;

            if (other == null) return;
            BorderPlayerMotor motor = other.GetComponent<BorderPlayerMotor>() ?? other.GetComponentInParent<BorderPlayerMotor>();
            if (motor == null) return;

            ActivatePortal();
        }

        public bool IsPlayerWithinProximity(Vector3 playerWorldPos, out float planarDistSq)
        {
            Vector3 local = transform.InverseTransformPoint(playerWorldPos);
            bool inBox = Mathf.Abs(local.x) <= halfWidth &&
                         Mathf.Abs(local.z) <= interactRadius &&
                         local.y >= minHeightOffset &&
                         local.y <= maxHeightOffset;
            planarDistSq = local.x * local.x + local.z * local.z;
            return inBox;
        }

        public void ActivatePortal()
        {
            if (IsOnCooldown) return;

            HQWorldManager hq = HQWorldManager.Instance;
            if (hq == null)
            {
                hq = FindFirstObjectByType<HQWorldManager>();
            }
            if (hq == null || hq.IsTransitioning) return;

            SetGlobalCooldown(GameConfig.PortalCooldown);
            ActiveNearbyPortal = null;

            switch (portalKind)
            {
                case HQPortalKind.CityMainGate:
                    hq.EnterHQ(string.IsNullOrEmpty(targetFloorId) ? "1F" : targetFloorId);
                    break;

                case HQPortalKind.CityExteriorRoof:
                    hq.EnterHQ("RF");
                    break;

                case HQPortalKind.HQ1FExit:
                    hq.ExitToCityGround();
                    break;

                case HQPortalKind.HQRFRoofExit:
                    hq.ExitToExteriorRoof();
                    break;
            }
        }

        private static void RefreshClosestPortalOncePerFrame(Vector3 playerPos)
        {
            if (_lastScanFrame == Time.frameCount) return;
            _lastScanFrame = Time.frameCount;

            HQPortalTrigger best = null;
            float bestDistSq = float.MaxValue;

            for (int i = ActivePortals.Count - 1; i >= 0; i--)
            {
                HQPortalTrigger portal = ActivePortals[i];
                if (portal == null)
                {
                    ActivePortals.RemoveAt(i);
                    continue;
                }
                if (!portal.isActiveAndEnabled) continue;

                if (portal.IsPlayerWithinProximity(playerPos, out float distSq) && distSq < bestDistSq)
                {
                    bestDistSq = distSq;
                    best = portal;
                }
            }

            ActiveNearbyPortal = best;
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
}
