using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    public sealed class TacticalCover : MonoBehaviour
    {
        private static readonly List<TacticalCover> Active = new List<TacticalCover>();
        private readonly List<Vector3[]> _faces = new List<Vector3[]>();
        private readonly List<Mesh> _pieces = new List<Mesh>();
        private Mesh _intact;
        private MeshCollider _collider;
        private Material _material;
        private float _health;
        private float _height;
        private bool _broken;

        private void OnEnable() => Active.Add(this);
        private void OnDisable() => Active.Remove(this);

        public void Build(bool pillar, Material material)
        {
            _material = material;
            _height = pillar ? 3.1f : 1.75f;
            int count = pillar ? 16 : 4;
            var bottom = new Vector3[count];
            var top = new Vector3[count];
            for (int i = 0; i < count; i++)
            {
                float angle = (i + 0.5f) * 2f * Mathf.PI / count;
                bottom[i] = new Vector3(Mathf.Cos(angle) * (pillar ? 0.63f : 1.65f), 0f,
                    Mathf.Sin(angle) * (pillar ? 0.63f : 0.52f));
                top[i] = bottom[i] + Vector3.up * _height;
            }
            for (int i = 0; i < count; i++)
            {
                int j = (i + 1) % count;
                _faces.Add(new[] { bottom[i], top[i], top[j], bottom[j] });
            }
            System.Array.Reverse(top);
            _faces.Add(bottom);
            _faces.Add(top);
            _intact = MakeMesh(_faces);
            gameObject.AddComponent<MeshFilter>().sharedMesh = _intact;
            gameObject.AddComponent<MeshRenderer>().sharedMaterial = material;
            _collider = gameObject.AddComponent<MeshCollider>();
            _collider.sharedMesh = _intact;
            Restore();
        }

        public static bool Sweep(Vector3 origin, Quaternion rotation, float reach, float halfArc, LayerMask mask)
        {
            Vector3 forward = rotation * Vector3.forward;
            Vector3 normal = rotation * Vector3.up;
            bool cut = false;
            foreach (TacticalCover cover in Active)
            {
                if (cover._broken || cover._collider == null) continue;
                Bounds bounds = cover._collider.bounds;
                Vector3 delta = bounds.center - origin;
                if (bounds.SqrDistance(origin) > reach * reach || Vector3.Angle(forward, delta) > halfArc) continue;
                bool blocked = false;
                foreach (RaycastHit hit in Physics.RaycastAll(origin, delta.normalized, delta.magnitude, mask, QueryTriggerInteraction.Ignore))
                {
                    if (hit.collider.GetComponentInParent<TacticalCover>() != null ||
                        hit.collider.GetComponentInParent<BorderPlayerMotor>() != null ||
                        hit.collider.GetComponentInParent<ITargetable>() != null) continue;
                    blocked = true;
                    break;
                }
                if (blocked) continue;
                Plane plane = new Plane(cover.transform.InverseTransformDirection(normal), cover.transform.InverseTransformPoint(origin));
                cut |= cover.Split(plane, forward);
            }
            return cut;
        }

        public static void Blast(Vector3 center, float radius, float damage)
        {
            foreach (TacticalCover cover in Active)
            {
                if (!cover._broken && cover._collider != null && cover._collider.bounds.SqrDistance(center) <= radius * radius)
                    cover.Damage(damage, center);
            }
        }

        public void Damage(float amount, Vector3 point)
        {
            if (_broken) return;
            _health -= amount;
            if (_health > 0f) return;
            Vector3 middle = Vector3.up * (_height * 0.5f);
            Split(new Plane(new Vector3(0.38f, 1f, 0.22f), middle), (transform.TransformPoint(middle) - point).normalized);
        }

        // Faces are convex and ordered outwards. Clip each face once and close both cut surfaces.
        private bool Split(Plane plane, Vector3 impulse)
        {
            var positive = new List<Vector3[]>();
            var negative = new List<Vector3[]>();
            var rim = new List<Vector3>();
            float min = float.MaxValue;
            float max = float.MinValue;
            foreach (Vector3[] face in _faces)
            {
                var front = new List<Vector3>();
                var back = new List<Vector3>();
                for (int i = 0; i < face.Length; i++)
                {
                    Vector3 a = face[i];
                    Vector3 b = face[(i + 1) % face.Length];
                    float da = plane.GetDistanceToPoint(a);
                    float db = plane.GetDistanceToPoint(b);
                    min = Mathf.Min(min, da);
                    max = Mathf.Max(max, da);
                    if (da >= 0) front.Add(a);
                    if (da <= 0) back.Add(a);
                    if (da == 0) AddUnique(rim, a);
                    if (da * db >= 0f) continue;
                    Vector3 point = Vector3.Lerp(a, b, da / (da - db));
                    front.Add(point);
                    back.Add(point);
                    AddUnique(rim, point);
                }
                if (front.Count >= 3) positive.Add(front.ToArray());
                if (back.Count >= 3) negative.Add(back.ToArray());
            }
            if (rim.Count < 3 || min > -0.035f || max < 0.035f) return false;
            Vector3 center = Vector3.zero;
            foreach (Vector3 point in rim) center += point;
            center /= rim.Count;
            Vector3 u = (rim[0] - center).normalized;
            Vector3 v = Vector3.Cross(plane.normal, u);
            float Angle(Vector3 p) => Mathf.Atan2(Vector3.Dot(p - center, v), Vector3.Dot(p - center, u));
            rim.Sort((a, b) => Angle(a).CompareTo(Angle(b)));
            negative.Add(rim.ToArray());
            rim.Reverse();
            positive.Add(rim.ToArray());

            _broken = true;
            _collider.enabled = false;
            GetComponent<MeshRenderer>().enabled = false;
            Drop(positive, impulse * 2.8f + plane.normal * 1.4f);
            Drop(negative, -impulse * 0.55f - plane.normal * 0.25f);
            Vector3 impact = transform.TransformPoint(center);
            BorderCombatVFX.Instance?.SpawnSparkBurst(impact, false, 7, 4f);
            EmitDust(impact);
            Invoke(nameof(Restore), 12f);
            return true;
        }

        private static void AddUnique(List<Vector3> rim, Vector3 point)
        {
            foreach (Vector3 other in rim)
                if ((other - point).sqrMagnitude < 0.000001f) return;
            rim.Add(point);
        }

        private static Mesh MakeMesh(List<Vector3[]> faces)
        {
            var vertices = new List<Vector3>();
            var indices = new List<int>();
            foreach (Vector3[] face in faces)
            {
                int start = vertices.Count;
                vertices.AddRange(face);
                for (int i = 1; i < face.Length - 1; i++)
                {
                    indices.Add(start);
                    indices.Add(start + i);
                    indices.Add(start + i + 1);
                }
            }
            var mesh = new Mesh { name = "Concrete prism" };
            mesh.SetVertices(vertices);
            mesh.SetTriangles(indices, 0);
            mesh.RecalculateNormals();
            return mesh;
        }

        private void Drop(List<Vector3[]> faces, Vector3 velocity)
        {
            Mesh mesh = MakeMesh(faces);
            _pieces.Add(mesh);
            var piece = new GameObject("Cut concrete");
            piece.transform.SetParent(transform, false);
            piece.AddComponent<MeshFilter>().sharedMesh = mesh;
            piece.AddComponent<MeshRenderer>().sharedMaterial = _material;
            var shape = piece.AddComponent<MeshCollider>();
            shape.sharedMesh = mesh;
            shape.convex = true;
            var body = piece.AddComponent<Rigidbody>();
            body.linearVelocity = velocity;
            body.angularVelocity = Vector3.Cross(Vector3.up, velocity) * 0.65f;
            Destroy(piece, 4f);
        }

        private void EmitDust(Vector3 position)
        {
            var go = new GameObject("Concrete dust");
            go.transform.SetParent(transform, false);
            go.transform.position = position;
            var dust = go.AddComponent<ParticleSystem>();
            dust.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            var main = dust.main;
            main.loop = false;
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.24f, 0.7f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(0.6f, 3.5f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.04f, 0.24f);
            main.gravityModifier = 0.65f;
            var shape = dust.shape;
            shape.shapeType = ParticleSystemShapeType.Sphere;
            shape.radius = 0.22f;
            var emission = dust.emission;
            emission.enabled = false;
            var renderer = go.GetComponent<ParticleSystemRenderer>();
            renderer.renderMode = ParticleSystemRenderMode.Mesh;
            renderer.mesh = _intact;
            renderer.sharedMaterial = _material;
            dust.Emit(14);
            Destroy(go, 1f);
        }

        private void Restore()
        {
            foreach (Mesh piece in _pieces) Destroy(piece);
            _pieces.Clear();
            _health = 45f;
            _broken = false;
            _collider.enabled = true;
            GetComponent<MeshRenderer>().enabled = true;
        }

        private void OnDestroy()
        {
            if (_intact != null) Destroy(_intact);
            foreach (Mesh piece in _pieces) Destroy(piece);
        }
    }
}
