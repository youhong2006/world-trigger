using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace BorderFieldSystem
{
    // One dynamic mesh per ammunition colour, including both hands and large volleys.
    internal sealed class TrionBatch
    {
        private static readonly int[] Faces =
        {
            0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6,
            0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
            0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7
        };

        private readonly Mesh _mesh = new Mesh { name = "Trion formation" };
        private readonly List<Vector3> _vertices = new List<Vector3>(1024);
        private readonly List<Vector3> _normals = new List<Vector3>(1024);
        private readonly List<int> _indices = new List<int>(4608);
        private readonly Material _material;

        public TrionBatch(Material material)
        {
            _material = material;
            _mesh.MarkDynamic();
        }

        public void Clear()
        {
            _vertices.Clear();
            _normals.Clear();
            _indices.Clear();
        }

        public void Add(Vector3 position, Quaternion rotation, float width, float length)
        {
            int first = _vertices.Count;
            for (int i = 0; i < 8; i++)
            {
                Vector3 corner = new Vector3((i & 1) - 0.5f, ((i >> 1) & 1) - 0.5f, (i >> 2) - 0.5f);
                _normals.Add(rotation * corner.normalized);
                Vector3 offset = new Vector3(corner.x * width, corner.y * width, corner.z * length);
                offset.z -= (length - width) * 0.5f;
                _vertices.Add(position + rotation * offset);
            }
            foreach (int index in Faces) _indices.Add(first + index);
        }

        public void Draw()
        {
            if (_vertices.Count == 0) return;
            _mesh.Clear();
            if (_vertices.Count > 65535) _mesh.indexFormat = IndexFormat.UInt32;
            _mesh.SetVertices(_vertices);
            _mesh.SetNormals(_normals);
            _mesh.SetTriangles(_indices, 0);
            var settings = new RenderParams(_material)
            {
                shadowCastingMode = ShadowCastingMode.Off,
                receiveShadows = false,
                worldBounds = _mesh.bounds
            };
            Graphics.RenderMesh(settings, _mesh, 0, Matrix4x4.identity);
        }

        public void Dispose() => Object.Destroy(_mesh);
    }
}
