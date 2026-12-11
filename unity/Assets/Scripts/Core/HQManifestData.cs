using System;
using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    [Serializable]
    public struct Vec3Data
    {
        public float x;
        public float y;
        public float z;

        public Vector3 ToVector3() => new Vector3(x, y, z);
    }

    [Serializable]
    public class MapZoneData
    {
        public float xMin;
        public float xMax;
        public float zMin;
        public float zMax;
        public string label;
        public string color;
    }

    [Serializable]
    public class HQInteractableData
    {
        public string id;
        public string name;
        public string type; // console, seat, bed, elevator, door
        public string kind; // elevator, briefing, radar, training, medical, range, projection, console
        public string text;
        public Vec3Data position;
        public float yawDeg;
        public Vec3Data exitPosition;
    }

    [Serializable]
    public class HQDoorData
    {
        public string name;
        public Vec3Data position;
        public float width;
        public float height;
        public bool alongX;
    }

    [Serializable]
    public class HQFloorMetaData
    {
        public string id;
        public string name;
        public string subtitle;
        public string glbResourcePath;
        public string sceneName;
        public Vec3Data spawn;
        public Vec3Data elevatorSpawn;
        public Vec3Data elevatorOutside;
        public float spawnYawDeg;
        public float mapXMin;
        public float mapXMax;
        public float mapZMin;
        public float mapZMax;
        public List<MapZoneData> mapZones = new List<MapZoneData>();
        public List<HQInteractableData> interactables = new List<HQInteractableData>();
        public List<HQDoorData> doors = new List<HQDoorData>();
    }

    [Serializable]
    public class CityDestinationData
    {
        public string name;
        public string subtitle;
        public Vec3Data spawn;
        public float yawDeg;
        public Vec3Data previewPosition;
        public Vec3Data previewLook;
    }

    [Serializable]
    public class HQManifestRoot
    {
        public string version;
        public string coordinateSystem;
        public Vec3Data cityGroundReturn;
        public Vec3Data cityRoofReturn;
        public Vec3Data hq1FEntry;
        public Vec3Data cityMainGatePortal;
        public Vec3Data cityRoofPortal;
        public Vec3Data hq1FExitPortal;
        public Vec3Data hqRFRoofPortal;
        public Vec3Data battleSpawn;
        public Vec3Data rangeSpawn;
        public Vec3Data battleArenaCenter;
        public float battleArenaRadius;
        public List<CityDestinationData> destinations = new List<CityDestinationData>();
        public List<HQFloorMetaData> floors = new List<HQFloorMetaData>();

        private static HQManifestRoot _cached;

        public static HQManifestRoot Load()
        {
            if (_cached != null) return _cached;
            TextAsset asset = Resources.Load<TextAsset>("Data/hq_manifest");
            if (asset == null)
            {
                Debug.LogWarning("[BORDER] Resources/Data/hq_manifest.json not found; using fallback defaults.");
                _cached = CreateFallback();
                return _cached;
            }
            _cached = JsonUtility.FromJson<HQManifestRoot>(asset.text);
            if (_cached == null || _cached.floors == null || _cached.floors.Count == 0)
                _cached = CreateFallback();
            return _cached;
        }

        public HQFloorMetaData FindFloor(string floorId)
        {
            if (floors == null) return null;
            for (int i = 0; i < floors.Count; i++)
            {
                if (string.Equals(floors[i].id, floorId, StringComparison.OrdinalIgnoreCase))
                    return floors[i];
            }
            return floors.Count > 0 ? floors[0] : null;
        }

        private static HQManifestRoot CreateFallback()
        {
            var root = new HQManifestRoot
            {
                version = "1.0.9",
                coordinateSystem = "unity-left-handed",
                cityGroundReturn = new Vec3Data { x = 0, y = 0, z = 282 },
                cityRoofReturn = new Vec3Data { x = 0, y = 350, z = 147 },
                hq1FEntry = new Vec3Data { x = 0, y = 0, z = 2 },
                cityMainGatePortal = new Vec3Data { x = 0, y = 0, z = 258 },
                cityRoofPortal = new Vec3Data { x = 0, y = 350, z = 138 },
                hq1FExitPortal = new Vec3Data { x = 0, y = 0, z = 10 },
                hqRFRoofPortal = new Vec3Data { x = -13.5f, y = 0, z = 22.5f },
                battleSpawn = new Vec3Data { x = 0, y = 0, z = 420 },
                rangeSpawn = new Vec3Data { x = 0, y = 0, z = 340 },
                battleArenaCenter = new Vec3Data { x = 0, y = 0, z = 460 },
                battleArenaRadius = 260f,
            };
            string[][] floorDefs = new[]
            {
                new[] { "1F", "總部入口大廳", "返回三門市出口、導覽與醫務" },
                new[] { "2F", "C 級個人排名戰大廳", "三層挑高看板、轉播區、SIM-01 虛擬訓練" },
                new[] { "3F", "觀戰廳＆實況解說室＋訓練室", "B 級排名戰劇院觀戰席、解說包廂、訓練室" },
                new[] { "5F", "交誼食堂＆部隊作戰室", "隊員食堂、部隊作戰室、緊急脫離墊＆配裝" },
                new[] { "6F", "醫務病房＆A 級豪華作戰室", "本部住院病房、A 級和室作戰室、蘋果綠交誼區" },
                new[] { "7F", "大型實體射擊訓練場", "白色幾何丘陵靶場、12 座下沉射擊位" },
                new[] { "8F", "入隊典禮大講堂＆記者會見場", "蜂蜜木質大講堂、廣報部記者會見場" },
                new[] { "12F", "觸發器開發室＆近界民訊問室", "觸發器研發檢驗台、單面鏡訊問室" },
                new[] { "15F", "遠征選拔閉鎖環境試驗艙＆監控廳", "閉鎖環境五人工作艙、A 級 11 畫面監控大廳" },
                new[] { "20F", "幹部會議室＆立體投影大會議廳", "城戶幹部會議室、近界行星軌道投影" },
                new[] { "57F", "司令本部（中央指揮室）", "劇院階梯指揮台、巨型戰術主螢幕、作戰任務" },
                new[] { "RF", "總部頂樓迎擊觀景平台", "裝甲混凝土天台、銀灰護欄、直通外部 350 m 真實屋頂" },
                new[] { "B2", "地下遠征艇格納庫", "發光迴路地板、八角整備台＆停泊大型遠征艇" },
                new[] { "B3", "母觸發器安置室＆三離子制御室", "最高機密地下最深層、母觸發器核心柱" }
            };
            foreach (var f in floorDefs)
            {
                root.floors.Add(new HQFloorMetaData
                {
                    id = f[0],
                    name = f[1],
                    subtitle = f[2],
                    glbResourcePath = $"Assets/Models/HQ/Floor_{f[0]}.glb",
                    sceneName = $"HQ_{f[0]}",
                    spawn = new Vec3Data { x = 0, y = 0, z = 2 },
                    elevatorSpawn = new Vec3Data { x = 0, y = 0, z = 2 },
                    elevatorOutside = new Vec3Data { x = 0, y = 0, z = 2 },
                    mapXMin = -40, mapXMax = 40, mapZMin = -40, mapZMax = 40
                });
            }
            return root;
        }
    }
}
