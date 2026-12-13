using System;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace BorderFieldSystem
{
    public class BorderCameraRig : MonoBehaviour
    {
        private const float MinDistance = 2.2f;
        private const float MaxDistance = 9.0f;
        private const float RightShoulderOffset = 0.48f;
        private const float SphereCastRadius = 0.24f;
        private const float AdsFov = 36f;

        [Header("References")]
        [SerializeField] private Camera mainCamera;
        [SerializeField] private BorderPlayerMotor playerMotor;

        [Header("Camera Tuning")]
        [SerializeField] private float defaultDistance = 4.2f;
        [SerializeField] private float scrollZoomSpeed = 3.2f;
        [SerializeField] private float lookSensitivityMultiplier = 2.2f;
        [SerializeField] private float minPitch = -80f;
        [SerializeField] private float maxPitch = 82f;
        [SerializeField] private float overviewSmoothTime = 0.55f;
        [SerializeField] private LayerMask collisionMask = ~0;

        private float _targetDistance = 4.2f;
        private float _currentDistance = 4.2f;
        private float _currentFov = 60f;
        private float _shakeIntensity;
        private float _shakeSeed;

        private Vector3 _overviewPos = new Vector3(-110f, 165f, 340f);
        private Vector3 _overviewLookAt = new Vector3(0f, 60f, 160f);
        private Vector3 _overviewPosVel;
        private Vector3 _overviewCurrentLook = new Vector3(0f, 60f, 160f);
        private Vector3 _overviewLookVel;
        private bool _overviewInitialized;

        public Camera MainCamera => mainCamera;
        public bool ThirdPerson { get; private set; } = true;
        public float YawDeg { get; private set; } = 0f;
        public float PitchDeg { get; private set; } = 8f;
        public bool IsAiming { get; private set; } = false;
        public float Distance => _targetDistance;

        private void Awake()
        {
            if (mainCamera == null) mainCamera = GetComponentInChildren<Camera>();
            if (mainCamera == null) mainCamera = Camera.main;
            if (mainCamera == null)
            {
                var camGo = new GameObject("BorderMainCamera");
                camGo.tag = "MainCamera";
                mainCamera = camGo.AddComponent<Camera>();
                camGo.AddComponent<AudioListener>();
            }

            // Reject invalid HDR samples before the bloom downsample spreads them across the frame.
            mainCamera.GetUniversalAdditionalCameraData().stopNaN = true;
            mainCamera.nearClipPlane = 0.08f;
            _targetDistance = Mathf.Clamp(defaultDistance, MinDistance, MaxDistance);
            _currentDistance = _targetDistance;
            _currentFov = mainCamera.fieldOfView;
            _shakeSeed = UnityEngine.Random.Range(0f, 100f);

            if (playerMotor == null) playerMotor = FindFirstObjectByType<BorderPlayerMotor>();
        }

        private void Start()
        {
            if (playerMotor == null) playerMotor = FindFirstObjectByType<BorderPlayerMotor>();
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.Settings != null)
            {
                ThirdPerson = gm.Settings.thirdPerson;
                _targetDistance = Mathf.Clamp(gm.Settings.cameraDistance, MinDistance, MaxDistance);
                _currentDistance = _targetDistance;
                _currentFov = gm.Settings.cameraFov;
            }
            ApplyVisualVisibility();
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.IsPaused) return;

            bool isOverview = gm != null && gm.Mode == GameMode.Overview;
            if (isOverview)
            {
                IsAiming = false;
                return;
            }

            if (Input.GetKeyDown(KeyCode.V))
            {
                TogglePerspective();
            }

            UserSettingsData settings = gm != null ? gm.Settings : null;
            IsAiming = Input.GetMouseButton(2);

            if (Cursor.lockState == CursorLockMode.Locked)
            {
                float sens = settings != null ? settings.mouseSensitivity : 1.0f;
                if (IsAiming && settings != null)
                {
                    sens *= settings.aimSensitivity;
                }

                float invert = (settings != null && settings.invertY) ? 1f : -1f;
                float mx = Input.GetAxisRaw("Mouse X") * sens * lookSensitivityMultiplier;
                float my = Input.GetAxisRaw("Mouse Y") * sens * lookSensitivityMultiplier * invert;

                YawDeg = Mathf.Repeat(YawDeg + mx, 360f);
                PitchDeg = Mathf.Clamp(PitchDeg + my, minPitch, maxPitch);
            }

            float scroll = BorderFiringMenuUI.IsConsumingScroll ? 0f : Input.GetAxis("Mouse ScrollWheel");
            if (ThirdPerson && Mathf.Abs(scroll) > 0.0001f)
            {
                _targetDistance = Mathf.Clamp(_targetDistance - scroll * scrollZoomSpeed, MinDistance, MaxDistance);
                if (settings != null)
                {
                    settings.cameraDistance = _targetDistance;
                }
            }
        }

        private void LateUpdate()
        {
            if (mainCamera == null) return;

            GameManager gm = GameManager.Instance;
            float dt = Time.unscaledDeltaTime;

            if (gm != null && gm.Mode == GameMode.Overview)
            {
                UpdateOverviewCamera(dt);
                return;
            }

            if (playerMotor == null)
            {
                playerMotor = FindFirstObjectByType<BorderPlayerMotor>();
                if (playerMotor == null) return;
            }

            UpdateGameplayCamera(Time.deltaTime, gm);
        }

        private void UpdateOverviewCamera(float dt)
        {
            if (!_overviewInitialized)
            {
                mainCamera.transform.position = _overviewPos;
                _overviewCurrentLook = _overviewLookAt;
                _overviewInitialized = true;
            }

            float orbitOffset = Mathf.Sin(Time.unscaledTime * 0.22f) * 6.5f;
            Vector3 desiredPos = _overviewPos + new Vector3(orbitOffset, Mathf.Sin(Time.unscaledTime * 0.35f) * 1.8f, 0f);

            mainCamera.transform.position = Vector3.SmoothDamp(
                mainCamera.transform.position,
                desiredPos,
                ref _overviewPosVel,
                overviewSmoothTime,
                Mathf.Infinity,
                Mathf.Max(dt, 0.0001f));

            _overviewCurrentLook = Vector3.SmoothDamp(
                _overviewCurrentLook,
                _overviewLookAt,
                ref _overviewLookVel,
                overviewSmoothTime * 0.85f,
                Mathf.Infinity,
                Mathf.Max(dt, 0.0001f));

            Vector3 lookDir = _overviewCurrentLook - mainCamera.transform.position;
            if (lookDir.sqrMagnitude > 0.001f)
            {
                mainCamera.transform.rotation = Quaternion.LookRotation(lookDir.normalized, Vector3.up);
            }

            float baseFov = GameManager.Instance != null && GameManager.Instance.Settings != null
                ? GameManager.Instance.Settings.cameraFov
                : 60f;
            _currentFov = Mathf.Lerp(_currentFov, baseFov, Mathf.Clamp01(dt * 6f));
            mainCamera.fieldOfView = _currentFov;
        }

        private void UpdateGameplayCamera(float dt, GameManager gm)
        {
            Quaternion camRot = Quaternion.Euler(PitchDeg, YawDeg, 0f);
            Vector3 eyePos = playerMotor.CurrentEyeWorldPosition;
            Vector3 camForward = camRot * Vector3.forward;
            Vector3 camRight = camRot * Vector3.right;

            Vector3 finalPos;
            if (ThirdPerson)
            {
                float desiredDist = IsAiming ? Mathf.Min(_targetDistance, 2.5f) : _targetDistance;
                Vector3 shoulderPivot = eyePos + camRight * RightShoulderOffset;

                // Ensure shoulder pivot itself doesn't poke into a side wall
                Vector3 safePivot = ResolveWallCollision(eyePos, shoulderPivot, 0.16f);
                Vector3 idealCamPos = safePivot - camForward * desiredDist;
                Vector3 resolvedCamPos = ResolveWallCollision(safePivot, idealCamPos, SphereCastRadius);

                float hitDist = Vector3.Distance(safePivot, resolvedCamPos);
                if (hitDist < _currentDistance)
                {
                    // Snap inward immediately so camera never clips behind HQ walls or RF airlock
                    _currentDistance = hitDist;
                }
                else
                {
                    _currentDistance = Mathf.Lerp(_currentDistance, hitDist, Mathf.Clamp01(dt * 10f));
                }

                finalPos = safePivot - camForward * Mathf.Max(0.35f, _currentDistance);
            }
            else
            {
                finalPos = eyePos + camForward * 0.08f;
            }

            // Apply decaying hit/parry shake
            Vector3 shakeOffset = Vector3.zero;
            if (_shakeIntensity > 0.001f)
            {
                float t = Time.unscaledTime * 28f;
                float sx = (Mathf.PerlinNoise(_shakeSeed, t) - 0.5f) * 2f;
                float sy = (Mathf.PerlinNoise(_shakeSeed + 17.3f, t) - 0.5f) * 2f;
                shakeOffset = (camRight * sx + Vector3.up * sy) * (_shakeIntensity * 0.24f);
                _shakeIntensity = Mathf.MoveTowards(_shakeIntensity, 0f, Mathf.Max(dt, Time.unscaledDeltaTime) * 3.8f);
            }

            mainCamera.transform.position = finalPos + shakeOffset;
            mainCamera.transform.rotation = camRot;

            float baseFov = gm != null && gm.Settings != null ? gm.Settings.cameraFov : 60f;
            float targetFov = IsAiming ? AdsFov : baseFov;
            _currentFov = Mathf.Lerp(_currentFov, targetFov, Mathf.Clamp01(Mathf.Max(dt, 0.001f) * 12f));
            mainCamera.fieldOfView = _currentFov;
        }

        private Vector3 ResolveWallCollision(Vector3 origin, Vector3 target, float radius)
        {
            Vector3 dir = target - origin;
            float dist = dir.magnitude;
            if (dist < 0.001f) return origin;
            dir /= dist;

            RaycastHit[] hits = Physics.SphereCastAll(
                origin,
                radius,
                dir,
                dist,
                collisionMask,
                QueryTriggerInteraction.Ignore);

            float closest = dist;
            Transform playerTransform = playerMotor != null ? playerMotor.transform : null;

            for (int i = 0; i < hits.Length; i++)
            {
                Collider col = hits[i].collider;
                if (col == null) continue;
                if (playerTransform != null && col.transform.IsChildOf(playerTransform)) continue;
                if (hits[i].distance < closest)
                {
                    closest = hits[i].distance;
                }
            }

            float safeDist = Mathf.Max(0.1f, closest - 0.08f);
            return origin + dir * safeDist;
        }

        public void ResetBehind(float yawDeg, float pitchDeg = 0f)
        {
            YawDeg = Mathf.Repeat(yawDeg, 360f);
            PitchDeg = Mathf.Clamp(pitchDeg, minPitch, maxPitch);
            _currentDistance = _targetDistance;
            _overviewInitialized = false;
        }

        public void TogglePerspective()
        {
            SetThirdPerson(!ThirdPerson);
            if (GameManager.Instance != null)
            {
                if (GameManager.Instance.Settings != null)
                {
                    GameManager.Instance.Settings.thirdPerson = ThirdPerson;
                }
                GameManager.Instance.Notify(ThirdPerson ? "切換至第三人稱視角" : "切換至第一人稱視角");
            }
        }

        public void SetThirdPerson(bool thirdPerson)
        {
            ThirdPerson = thirdPerson;
            ApplyVisualVisibility();
        }

        public void SetDistance(float dist)
        {
            _targetDistance = Mathf.Clamp(dist, MinDistance, MaxDistance);
        }

        public void AddShake(float amount)
        {
            _shakeIntensity = Mathf.Clamp(_shakeIntensity + Mathf.Abs(amount), 0f, 1.25f);
        }

        public void SetOverviewTarget(Vector3 pos, Vector3 lookAt)
        {
            _overviewPos = pos;
            _overviewLookAt = lookAt;
            if (!_overviewInitialized && mainCamera != null)
            {
                mainCamera.transform.position = pos;
                _overviewCurrentLook = lookAt;
                _overviewInitialized = true;
            }
        }

        public Ray GetAimRay()
        {
            if (mainCamera != null)
            {
                return mainCamera.ViewportPointToRay(new Vector3(0.5f, 0.5f, 0f));
            }
            return new Ray(transform.position + Vector3.up * GameConfig.EyeHeight, transform.forward);
        }

        private void ApplyVisualVisibility()
        {
            if (playerMotor == null || playerMotor.VisualRoot == null || playerMotor.VisualRoot == playerMotor.transform)
                return;

            Renderer[] renderers = playerMotor.VisualRoot.GetComponentsInChildren<Renderer>(true);
            for (int i = 0; i < renderers.Length; i++)
            {
                if (renderers[i] != null)
                {
                    renderers[i].shadowCastingMode = ThirdPerson
                        ? ShadowCastingMode.On
                        : ShadowCastingMode.ShadowsOnly;
                }
            }
        }
    }
}
