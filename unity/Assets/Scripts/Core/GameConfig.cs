using System;
using UnityEngine;

namespace BorderFieldSystem
{
    public enum GameMode
    {
        Overview,
        Exploring,
        Battle,
        RangeChallenge,
        HQInterior,
        Paused
    }

    public enum TriggerType
    {
        None,
        Asteroid,
        Viper,
        Hound,
        Meteor,
        Blade,
        Shield,
        Grasshopper
    }

    public enum TriggerSide
    {
        Main,
        Sub
    }

    public enum FireMode
    {
        Volley,
        Burst
    }

    public enum MissionMode
    {
        DefenseWaves,
        PatrolClear,
        CoreHunt
    }

    public enum DifficultyLevel
    {
        Standard,
        Elite,
        Invasion
    }

    public enum BodyPartId
    {
        Head,
        Core,
        LeftArm,
        RightArm,
        LeftLeg,
        RightLeg
    }

    public static class GameConfig
    {
        // Movement & Physics constants matching Three.js Mikado City
        public const float WalkSpeed = 5f;
        public const float SprintSpeed = 14f;
        public const float CrouchSpeed = 2.8f;
        public const float JumpSpeed = 7.6f;
        public const float Gravity = 22f;
        public const float PlayerHeight = 1.75f;
        public const float PlayerCrouchHeight = 1.15f;
        public const float PlayerRadius = 0.34f;
        public const float EyeHeight = 1.62f;

        // Trion & Grasshopper constants
        public const float TrionMax = 100f;
        public const float TrionRegenDelay = 1.8f;
        public const float TrionRegenRate = 1.5f;
        public const float GrasshopperCost = 0.3f;
        public const float GrasshopperBoostSpeed = 42f;
        public const float GrasshopperPadLifetime = 12f;
        public const float GrasshopperPlaceDistance = 1.7f;
        public const float ShotBatchCost = 1.0f;
        public const float ShieldDrainPerSec = 0.35f;
        public const float ParryWindowSec = 0.18f;
        public const float MeteorBlastRadius = 6.0f;

        // Portal & Return Coordinates (already in Unity Left-Handed Space: X = -ThreeJS.x)
        public static readonly Vector3 CityMainGatePortal = new Vector3(0f, 0f, 258f);
        public static readonly Vector3 CityRoofPortal = new Vector3(0f, 350f, 138f);
        public static readonly Vector3 CityGroundReturn = new Vector3(0f, 0f, 282f);
        public static readonly Vector3 CityRoofReturn = new Vector3(0f, 350f, 147f);
        public static readonly Vector3 HQ1FEntry = new Vector3(0f, 0f, 2f);
        public static readonly Vector3 HQ1FExitPortal = new Vector3(0f, 0f, 10f);
        public static readonly Vector3 HQRFRoofPortal = new Vector3(-13.5f, 0f, 22.5f); // -ThreeX(13.5) = -13.5
        public const float PortalCooldown = 1.2f;

        // World Trigger Military Tactical Terminal Palette
        public static readonly Color PanelBg = new Color(0.063f, 0.106f, 0.161f, 0.84f);       // #101B29
        public static readonly Color PanelBgDark = new Color(0.045f, 0.078f, 0.122f, 0.92f);
        public static readonly Color SteelBorder = new Color(0.420f, 0.545f, 0.643f, 1f);      // #6B8BA4
        public static readonly Color ColdWhite = new Color(0.918f, 0.965f, 1.000f, 1f);        // #EAF6FF
        public static readonly Color TacticalCyan = new Color(0.220f, 0.910f, 0.776f, 1f);     // #38E8C6
        public static readonly Color MilitaryRed = new Color(0.910f, 0.290f, 0.290f, 1f);      // #E84A4A
        public static readonly Color MutedSteel = new Color(0.55f, 0.68f, 0.78f, 1f);

        public static Vector3 FromThreeJS(float x, float y, float z) => new Vector3(-x, y, z);

        public static string TriggerDisplayName(TriggerType type) => type switch
        {
            TriggerType.Asteroid => "小行星彈",
            TriggerType.Viper => "毒蛇",
            TriggerType.Hound => "獵犬",
            TriggerType.Meteor => "美特拉",
            TriggerType.Blade => "弧月 / 刀劍",
            TriggerType.Shield => "護盾",
            TriggerType.Grasshopper => "蚱蜢",
            _ => "空槽"
        };

        public static string BodyPartDisplayName(BodyPartId id) => id switch
        {
            BodyPartId.Head => "頭部",
            BodyPartId.Core => "核心",
            BodyPartId.LeftArm => "左臂",
            BodyPartId.RightArm => "右臂",
            BodyPartId.LeftLeg => "左腿",
            BodyPartId.RightLeg => "右腿",
            _ => id.ToString()
        };
    }

    [Serializable]
    public class WeaponTuneConfig
    {
        public TriggerType type = TriggerType.Asteroid;
        public int count = 8; // 1, 8, 27, or 64
        public FireMode mode = FireMode.Volley;
        public float damage = 14f;
        public float speed = 110f;
        public float range = 220f;
        public float spreadRadius = 1.8f;
        public float spreadDeg = 3f;
        public float delay = 0f;
        public float burstInterval = 0.07f;
        public bool assistAim = false;
        public string pathId = "route-1";
        public string routeSource = "preset";   // "preset" | "custom"
        public string routePreset = "right";    // "direct" | "left" | "right" | "above" | "flank"
        public string houndRoute = "above";     // TrajectoryPlan.HoundRouteOptions
        public string tracking = "medium";      // "high" | "medium" | "low" | "high-low-low" | "low-high-low" | "low-low-high" | "custom"
        public float[] trackingCustom = new[] { 0.5f, 0.5f, 0.5f };
        public string speedPreset = "medium";   // "high" | "medium" | "low" | "custom"
        public float customSpeed = 110f;

        public WeaponTuneConfig Clone()
        {
            var copy = (WeaponTuneConfig)MemberwiseClone();
            copy.trackingCustom = trackingCustom != null && trackingCustom.Length == 3
                ? (float[])trackingCustom.Clone()
                : new[] { 0.5f, 0.5f, 0.5f };
            return copy;
        }
    }

    [Serializable]
    public class LoadoutProfile
    {
        public string id = "default";
        public string name = "近戰混合標準";
        public TriggerType[] mainSlots = new[]
        {
            TriggerType.Asteroid, TriggerType.Viper, TriggerType.Blade, TriggerType.Meteor
        };
        public TriggerType[] subSlots = new[]
        {
            TriggerType.Grasshopper, TriggerType.Shield, TriggerType.Hound, TriggerType.None
        };
        public int activeMain = 0;
        public int activeSub = 0;
        public TriggerSide fireSide = TriggerSide.Main;
    }

    [Serializable]
    public class UserSettingsData
    {
        public float walkSpeed = GameConfig.WalkSpeed;
        public float sprintSpeed = GameConfig.SprintSpeed;
        public float jumpSpeed = GameConfig.JumpSpeed;
        public float boostSpeed = GameConfig.GrasshopperBoostSpeed;
        public float mouseSensitivity = 1.0f;
        public float aimSensitivity = 0.55f;
        public bool invertY = false;
        public bool thirdPerson = true;
        public float cameraDistance = 4.2f;
        public float cameraFov = 60f;
        public bool animeOutlineEnabled = true;
        public bool shadowsEnabled = true;
        public bool showMinimap = true;
        public bool showFps = false;
        public float masterVolume = 0.7f;
        public bool muted = false;
    }
}
