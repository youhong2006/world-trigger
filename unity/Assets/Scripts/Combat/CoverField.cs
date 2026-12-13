using UnityEngine;

namespace BorderFieldSystem
{
    public sealed class CoverField : MonoBehaviour
    {
        private GameObject _field;
        private Material _concrete;
        private string _location;

        private void LateUpdate()
        {
            GameManager gm = GameManager.Instance;
            if (gm == null) return;
            string location = gm.IsInHQ ? gm.ActiveFloorId : "City";
            if (_location == location && _field != null) return;
            _location = location;
            if (_field != null)
            {
                _field.SetActive(false);
                Destroy(_field);
            }
            _field = new GameObject("Tactical cover");
            if (location != "City" && location != "7F") return;
            if (_concrete == null)
            {
                _concrete = GameManager.CreateTrionMaterial(new Color(0.42f, 0.47f, 0.51f), Color.black);
                if (_concrete.HasProperty("_Smoothness")) _concrete.SetFloat("_Smoothness", 0.16f);
            }
            Vector3 center = location == "7F" ? new Vector3(0f, 0f, -21f)
                : (gm.Manifest != null ? gm.Manifest.battleSpawn.ToVector3() : new Vector3(25f, 0f, 375f)) + Vector3.forward * 12f;
            for (int i = -3; i <= 3; i++)
            {
                Vector3 point = center + new Vector3(i * 3.4f, 0f, (i & 1) * 2f);
                if (Physics.Raycast(point + Vector3.up * 4f, Vector3.down, out RaycastHit hit, 12f, ~0, QueryTriggerInteraction.Ignore))
                    point.y = hit.point.y;
                var go = new GameObject((i & 1) == 0 ? "Training pillar" : "Concrete barrier");
                go.transform.SetParent(_field.transform, false);
                go.transform.position = point;
                go.AddComponent<TacticalCover>().Build((i & 1) == 0, _concrete);
            }
        }

        private void OnDestroy()
        {
            if (_field != null) Destroy(_field);
            if (_concrete != null) Destroy(_concrete);
        }
    }
}
