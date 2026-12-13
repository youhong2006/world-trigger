using System;
using UnityEngine;

namespace BorderFieldSystem
{
    [RequireComponent(typeof(CharacterController))]
    public class BorderPlayerMotor : MonoBehaviour
    {
        [Header("References")]
        [SerializeField] private Transform visualRoot;
        [SerializeField] private Animator animator;

        [Header("Movement Tuning")]
        [SerializeField] private float turnSmoothSpeed = 12f;
        [SerializeField] private float groundStickForce = -3.0f;
        [SerializeField] private float airControlFactor = 0.65f;
        [SerializeField] private float impulseAirDrag = 1.35f;
        [SerializeField] private float impulseGroundDrag = 11f;
        [SerializeField] private float fallRespawnY = -18f;
        [SerializeField] private float maxMoveSubstep = 0.35f;

        private CharacterController _controller;
        private Vector3 _velocity;
        private Vector3 _impulseVelocity;
        private float _verticalVelocity;
        private float _currentHeight = GameConfig.PlayerHeight;
        private float _boostGraceTimer;
        private float _seatGraceTimer;
        private Vector3 _seatExitPos;

        private bool _hasSpeedParam;
        private bool _hasGroundedParam;
        private bool _hasCrouchedParam;
        private bool _hasVerticalVelParam;
        private bool _hasSwordEquippedParam;
        private bool _hasAttackParam;
        private bool _hasDodgeParam;
        private bool _animatorParamsChecked;

        private static readonly int SpeedHash = Animator.StringToHash("Speed");
        private static readonly int GroundedHash = Animator.StringToHash("Grounded");
        private static readonly int CrouchedHash = Animator.StringToHash("Crouched");
        private static readonly int VerticalVelocityHash = Animator.StringToHash("VerticalVelocity");
        private static readonly int SwordEquippedHash = Animator.StringToHash("SwordEquipped");
        private static readonly int AttackHash = Animator.StringToHash("Attack");
        private static readonly int DodgeHash = Animator.StringToHash("Dodge");

        public CharacterController Controller => _controller;
        public Transform VisualRoot => visualRoot;
        public Vector3 Velocity => _velocity;
        public float HorizontalSpeed => new Vector3(_velocity.x, 0f, _velocity.z).magnitude;
        public bool IsGrounded { get; private set; }
        public bool IsCrouched { get; private set; }
        public bool IsSprinting { get; private set; }
        public bool IsSeated { get; private set; }
        public bool IsBoosted { get; private set; }
        public float YawDeg { get; private set; }
        public string MovementStateLabel { get; private set; } = "站立";
        public Vector3 MoveInputWorld { get; private set; }

        public Vector3 CurrentEyeWorldPosition =>
            transform.position + Vector3.up * (IsCrouched ? GameConfig.PlayerCrouchHeight - 0.12f : GameConfig.EyeHeight);

        private void Awake()
        {
            _controller = GetComponent<CharacterController>();
            ConfigureControllerDefaults();

            if (visualRoot == null)
            {
                Transform named = transform.Find("VisualRoot");
                if (named != null) visualRoot = named;
            }

            if (animator == null)
            {
                animator = GetComponentInChildren<Animator>();
                if (visualRoot == null && animator != null && animator.transform != transform)
                {
                    visualRoot = animator.transform;
                }
            }

            YawDeg = visualRoot != null ? visualRoot.eulerAngles.y : transform.eulerAngles.y;
            CacheAnimatorParameters();
        }

        private void ConfigureControllerDefaults()
        {
            if (_controller == null) return;
            _controller.radius = GameConfig.PlayerRadius;
            _controller.height = GameConfig.PlayerHeight;
            _controller.center = new Vector3(0f, GameConfig.PlayerHeight * 0.5f, 0f);
            _controller.stepOffset = Mathf.Min(_controller.stepOffset, 0.45f);
            _controller.slopeLimit = 50f;
            _currentHeight = GameConfig.PlayerHeight;
        }

        private void CacheAnimatorParameters()
        {
            _animatorParamsChecked = true;
            _hasSpeedParam = false;
            _hasGroundedParam = false;
            _hasCrouchedParam = false;
            _hasVerticalVelParam = false;
            _hasSwordEquippedParam = false;
            _hasAttackParam = false;
            _hasDodgeParam = false;

            if (animator == null || animator.runtimeAnimatorController == null) return;

            AnimatorControllerParameter[] parameters = animator.parameters;
            for (int i = 0; i < parameters.Length; i++)
            {
                int hash = parameters[i].nameHash;
                if (hash == SpeedHash && parameters[i].type == AnimatorControllerParameterType.Float)
                    _hasSpeedParam = true;
                else if (hash == GroundedHash && parameters[i].type == AnimatorControllerParameterType.Bool)
                    _hasGroundedParam = true;
                else if (hash == CrouchedHash && parameters[i].type == AnimatorControllerParameterType.Bool)
                    _hasCrouchedParam = true;
                else if (hash == VerticalVelocityHash && parameters[i].type == AnimatorControllerParameterType.Float)
                    _hasVerticalVelParam = true;
                else if (hash == SwordEquippedHash && parameters[i].type == AnimatorControllerParameterType.Bool)
                    _hasSwordEquippedParam = true;
                else if (hash == AttackHash && parameters[i].type == AnimatorControllerParameterType.Trigger)
                    _hasAttackParam = true;
                else if (hash == DodgeHash && parameters[i].type == AnimatorControllerParameterType.Trigger)
                    _hasDodgeParam = true;
            }
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            if (dt <= 0f) return;

            GameManager gm = GameManager.Instance;
            bool gameplayActive = gm == null || gm.IsGameplayActive;

            if (!gameplayActive)
            {
                MoveInputWorld = Vector3.zero;
                IsSprinting = false;
                UpdateStateLabel();
                UpdateAnimator();
                return;
            }

            if (IsSeated)
            {
                HandleSeatedInput(dt);
                UpdateStateLabel();
                UpdateAnimator();
                return;
            }

            UpdateCrouchToggle();
            UpdateMovement(dt, gm);
            UpdateVisualRotation(dt, gm);
            UpdateStateLabel();
            UpdateAnimator();
            CheckFallGuard(gm);
        }

        private void HandleSeatedInput(float dt)
        {
            _seatGraceTimer = Mathf.Max(0f, _seatGraceTimer - dt);
            _velocity = Vector3.zero;
            _impulseVelocity = Vector3.zero;
            _verticalVelocity = 0f;
            IsGrounded = true;
            IsSprinting = false;
            IsBoosted = false;
            MoveInputWorld = Vector3.zero;

            if (_seatGraceTimer > 0f) return;

            bool wantsStand = Input.GetKeyDown(KeyCode.F)
                || Input.GetKeyDown(KeyCode.Space)
                || Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.S)
                || Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.D)
                || Input.GetKey(KeyCode.UpArrow) || Input.GetKey(KeyCode.DownArrow)
                || Input.GetKey(KeyCode.LeftArrow) || Input.GetKey(KeyCode.RightArrow);

            if (wantsStand)
            {
                SetSeated(false, transform.position, YawDeg, _seatExitPos);
            }
        }

        private void UpdateCrouchToggle()
        {
            if (Input.GetKeyDown(KeyCode.C))
            {
                if (!IsCrouched)
                {
                    IsCrouched = true;
                }
                else if (HasHeadroomToStand())
                {
                    IsCrouched = false;
                }
            }

            float targetHeight = IsCrouched ? GameConfig.PlayerCrouchHeight : GameConfig.PlayerHeight;
            if (!Mathf.Approximately(_currentHeight, targetHeight))
            {
                _currentHeight = Mathf.MoveTowards(_currentHeight, targetHeight, Time.deltaTime * 6.5f);
                _controller.height = _currentHeight;
                _controller.center = new Vector3(0f, _currentHeight * 0.5f, 0f);
            }
        }

        private bool HasHeadroomToStand()
        {
            float checkDist = GameConfig.PlayerHeight - GameConfig.PlayerCrouchHeight;
            Vector3 start = transform.position + Vector3.up * (GameConfig.PlayerCrouchHeight - GameConfig.PlayerRadius);
            RaycastHit[] hits = Physics.SphereCastAll(
                start,
                GameConfig.PlayerRadius * 0.9f,
                Vector3.up,
                checkDist + 0.05f,
                ~0,
                QueryTriggerInteraction.Ignore);

            for (int i = 0; i < hits.Length; i++)
            {
                if (hits[i].collider != null && !hits[i].collider.transform.IsChildOf(transform))
                {
                    return false;
                }
            }
            return true;
        }

        private void UpdateMovement(float dt, GameManager gm)
        {
            float moveX = 0f;
            float moveZ = 0f;
            if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) moveX -= 1f;
            if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) moveX += 1f;
            if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)) moveZ -= 1f;
            if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow)) moveZ += 1f;

            Vector2 rawInput = new Vector2(moveX, moveZ);
            if (rawInput.sqrMagnitude > 1f) rawInput.Normalize();

            float referenceYaw = YawDeg;
            if (gm != null && gm.CameraRig != null)
            {
                referenceYaw = gm.CameraRig.YawDeg;
            }
            else if (Camera.main != null)
            {
                referenceYaw = Camera.main.transform.eulerAngles.y;
            }

            Quaternion yawRot = Quaternion.Euler(0f, referenceYaw, 0f);
            Vector3 forward = yawRot * Vector3.forward;
            Vector3 right = yawRot * Vector3.right;
            MoveInputWorld = (forward * rawInput.y + right * rawInput.x);

            UserSettingsData settings = gm != null && gm.Settings != null ? gm.Settings : null;
            float walkSpeed = settings != null ? settings.walkSpeed : GameConfig.WalkSpeed;
            float sprintSpeed = settings != null ? settings.sprintSpeed : GameConfig.SprintSpeed;
            float jumpSpeed = settings != null ? settings.jumpSpeed : GameConfig.JumpSpeed;

            float bodySpeedScale = gm != null && gm.BattleBody != null ? gm.BattleBody.SpeedScale : 1f;
            float bodyJumpScale = gm != null && gm.BattleBody != null ? gm.BattleBody.JumpScale : 1f;
            bool guarding = gm != null && gm.MeleeCombat != null && gm.MeleeCombat.IsGuarding;

            bool wantsSprint = Input.GetKey(KeyCode.LeftShift) && !IsCrouched && !guarding && MoveInputWorld.sqrMagnitude > 0.01f;
            IsSprinting = wantsSprint;

            float targetSpeed = IsCrouched
                ? GameConfig.CrouchSpeed
                : (wantsSprint ? sprintSpeed : walkSpeed);
            targetSpeed *= bodySpeedScale * (guarding ? 0.55f : 1f);

            Vector3 desiredHorizontal = MoveInputWorld * targetSpeed;

            if (_boostGraceTimer > 0f)
            {
                _boostGraceTimer = Mathf.Max(0f, _boostGraceTimer - dt);
            }

            if (IsGrounded && _boostGraceTimer <= 0f)
            {
                if (_verticalVelocity < 0f)
                {
                    _verticalVelocity = groundStickForce;
                }

                if (Input.GetKeyDown(KeyCode.Space) && bodyJumpScale > 0.01f)
                {
                    if (IsCrouched && HasHeadroomToStand())
                    {
                        IsCrouched = false;
                    }
                    _verticalVelocity = jumpSpeed * bodyJumpScale;
                    IsGrounded = false;
                }
            }

            _verticalVelocity -= GameConfig.Gravity * dt;

            // Decay impulse velocity smoothly (fast on ground, minimal in air for crisp Grasshopper arcs)
            float drag = (IsGrounded && _boostGraceTimer <= 0f) ? impulseGroundDrag : impulseAirDrag;
            _impulseVelocity = Vector3.MoveTowards(_impulseVelocity, Vector3.zero, (drag + _impulseVelocity.magnitude * 0.35f) * dt);

            Vector3 horizontalVel;
            if (IsGrounded && _boostGraceTimer <= 0f)
            {
                horizontalVel = desiredHorizontal + new Vector3(_impulseVelocity.x, 0f, _impulseVelocity.z);
            }
            else
            {
                Vector3 currentHoriz = new Vector3(_velocity.x, 0f, _velocity.z);
                Vector3 blendedInput = Vector3.Lerp(currentHoriz, desiredHorizontal, Mathf.Clamp01(airControlFactor * dt * 6f));
                horizontalVel = _impulseVelocity.sqrMagnitude > 4f
                    ? new Vector3(_impulseVelocity.x, 0f, _impulseVelocity.z) + desiredHorizontal * 0.32f
                    : blendedInput;
            }

            _velocity = new Vector3(horizontalVel.x, _verticalVelocity, horizontalVel.z);

            // Sub-stepped swept move prevents high-speed Grasshopper / Dodge tunneling
            Vector3 totalDisplacement = _velocity * dt;
            float dist = totalDisplacement.magnitude;
            int steps = Mathf.Clamp(Mathf.CeilToInt(dist / Mathf.Max(0.15f, maxMoveSubstep)), 1, 16);
            Vector3 stepMove = totalDisplacement / steps;

            CollisionFlags accumulatedFlags = CollisionFlags.None;
            for (int i = 0; i < steps; i++)
            {
                CollisionFlags flags = _controller.Move(stepMove);
                accumulatedFlags |= flags;

                if ((flags & CollisionFlags.Above) != 0 && _verticalVelocity > 0f)
                {
                    _verticalVelocity = 0f;
                    stepMove.y = 0f;
                }

                if ((flags & CollisionFlags.Sides) != 0 && _impulseVelocity.sqrMagnitude > 25f)
                {
                    _impulseVelocity *= 0.45f;
                }
            }

            IsGrounded = _controller.isGrounded || (accumulatedFlags & CollisionFlags.Below) != 0;
            if (IsGrounded && _verticalVelocity < 0f)
            {
                _verticalVelocity = groundStickForce;
            }

            float totalSpeed = _velocity.magnitude;
            IsBoosted = _boostGraceTimer > 0f || (!IsGrounded && totalSpeed > sprintSpeed + 3.5f) || _impulseVelocity.magnitude > 12f;
        }

        private void UpdateVisualRotation(float dt, GameManager gm)
        {
            bool aimFaceCamera = false;
            float camYaw = YawDeg;
            if (gm != null && gm.CameraRig != null)
            {
                camYaw = gm.CameraRig.YawDeg;
                if (gm.CameraRig.IsAiming || !gm.CameraRig.ThirdPerson)
                {
                    aimFaceCamera = true;
                }
            }

            if (!aimFaceCamera && gm != null)
            {
                if (gm.MeleeCombat != null && (gm.MeleeCombat.IsGuarding || gm.MeleeCombat.IsAttacking || gm.MeleeCombat.IsChargingHeavy))
                    aimFaceCamera = true;
                else if (gm.ShootingSystem != null && gm.ShootingSystem.HasAnyPreparedCube)
                    aimFaceCamera = true;
            }

            if (aimFaceCamera)
            {
                YawDeg = Mathf.LerpAngle(YawDeg, camYaw, Mathf.Clamp01(turnSmoothSpeed * 1.4f * dt));
            }
            else if (MoveInputWorld.sqrMagnitude > 0.01f)
            {
                float targetYaw = Mathf.Atan2(MoveInputWorld.x, MoveInputWorld.z) * Mathf.Rad2Deg;
                YawDeg = Mathf.LerpAngle(YawDeg, targetYaw, Mathf.Clamp01(turnSmoothSpeed * dt));
            }

            if (visualRoot != null)
            {
                visualRoot.rotation = Quaternion.Euler(0f, YawDeg, 0f);
            }
            else
            {
                transform.rotation = Quaternion.Euler(0f, YawDeg, 0f);
            }
        }

        private void UpdateStateLabel()
        {
            if (IsSeated)
            {
                MovementStateLabel = "就座休息";
            }
            else if (IsBoosted)
            {
                MovementStateLabel = "彈射";
            }
            else if (!IsGrounded)
            {
                MovementStateLabel = _velocity.y > 0.5f ? "上升" : "下降";
            }
            else if (IsCrouched)
            {
                MovementStateLabel = "蹲下";
            }
            else if (IsSprinting && HorizontalSpeed > 0.5f)
            {
                MovementStateLabel = "衝刺";
            }
            else if (HorizontalSpeed > 0.25f)
            {
                MovementStateLabel = "移動";
            }
            else
            {
                MovementStateLabel = "站立";
            }
        }

        private void UpdateAnimator()
        {
            if (animator == null || !animator.isActiveAndEnabled || animator.runtimeAnimatorController == null) return;
            if (!_animatorParamsChecked) CacheAnimatorParameters();

            if (_hasSpeedParam) animator.SetFloat(SpeedHash, HorizontalSpeed);
            if (_hasGroundedParam) animator.SetBool(GroundedHash, IsGrounded);
            if (_hasCrouchedParam) animator.SetBool(CrouchedHash, IsCrouched);
            if (_hasVerticalVelParam) animator.SetFloat(VerticalVelocityHash, _velocity.y);
            if (_hasSwordEquippedParam)
            {
                bool hasBlade = GameManager.Instance != null
                    && GameManager.Instance.TriggerArmory != null
                    && GameManager.Instance.TriggerArmory.HasActive(TriggerType.Blade);
                animator.SetBool(SwordEquippedHash, hasBlade);
            }
        }

        public void TriggerSwordAttack()
        {
            if (animator == null || !animator.isActiveAndEnabled || animator.runtimeAnimatorController == null) return;
            if (!_animatorParamsChecked) CacheAnimatorParameters();
            if (_hasAttackParam) animator.SetTrigger(AttackHash);
        }

        public void TriggerDodgeRoll()
        {
            if (animator == null || !animator.isActiveAndEnabled || animator.runtimeAnimatorController == null) return;
            if (!_animatorParamsChecked) CacheAnimatorParameters();
            if (_hasDodgeParam) animator.SetTrigger(DodgeHash);
        }

        private void CheckFallGuard(GameManager gm)
        {
            if (transform.position.y < fallRespawnY)
            {
                if (gm != null)
                {
                    gm.RespawnPlayer();
                }
                else
                {
                    Teleport(GameConfig.CityGroundReturn, 0f);
                }
            }
        }

        public void ApplyImpulse(Vector3 velocity)
        {
            if (IsSeated)
            {
                IsSeated = false;
            }

            if (IsCrouched && velocity.y > 2f && HasHeadroomToStand())
            {
                IsCrouched = false;
            }

            _impulseVelocity = new Vector3(velocity.x, 0f, velocity.z);
            if (velocity.y > 0.1f)
            {
                _verticalVelocity = velocity.y;
                IsGrounded = false;
            }
            else if (velocity.y < -0.1f)
            {
                _verticalVelocity = Mathf.Min(_verticalVelocity, velocity.y);
            }

            _velocity = new Vector3(_impulseVelocity.x, _verticalVelocity, _impulseVelocity.z);
            _boostGraceTimer = 0.24f;
            IsBoosted = true;
        }

        public void Teleport(Vector3 pos, float yawDeg)
        {
            IsSeated = false;
            _velocity = Vector3.zero;
            _impulseVelocity = Vector3.zero;
            _verticalVelocity = 0f;
            _boostGraceTimer = 0f;
            IsBoosted = false;
            YawDeg = yawDeg;

            if (_controller != null)
            {
                bool wasEnabled = _controller.enabled;
                _controller.enabled = false;
                transform.position = pos;
                if (visualRoot != null)
                    visualRoot.rotation = Quaternion.Euler(0f, yawDeg, 0f);
                else
                    transform.rotation = Quaternion.Euler(0f, yawDeg, 0f);
                _controller.enabled = wasEnabled;
            }
            else
            {
                transform.position = pos;
                transform.rotation = Quaternion.Euler(0f, yawDeg, 0f);
            }

            Physics.SyncTransforms();
        }

        public void SetSeated(bool seated, Vector3 seatPos, float seatYawDeg, Vector3 exitPos)
        {
            if (seated)
            {
                _seatExitPos = exitPos;
                Teleport(seatPos, seatYawDeg);
                IsSeated = true;
                IsCrouched = false;
                _seatGraceTimer = 0.25f;
                MovementStateLabel = "就座休息";
            }
            else
            {
                Vector3 standPos = exitPos.sqrMagnitude > 0.0001f ? exitPos : _seatExitPos;
                if (standPos.sqrMagnitude < 0.0001f)
                {
                    standPos = transform.position + Quaternion.Euler(0f, YawDeg, 0f) * Vector3.forward * 0.9f;
                }
                IsSeated = false;
                Teleport(standPos, YawDeg);
            }
        }

        public void SetAimYaw(float yawDeg)
        {
            YawDeg = yawDeg;
            if (visualRoot != null)
                visualRoot.rotation = Quaternion.Euler(0f, yawDeg, 0f);
            else
                transform.rotation = Quaternion.Euler(0f, yawDeg, 0f);
        }
    }
}
