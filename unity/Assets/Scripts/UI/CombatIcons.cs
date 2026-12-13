using System.Collections.Generic;
using UnityEngine;

namespace BorderFieldSystem
{
    // Tiny transparent HUD glyphs, rasterized only on first use.
    internal sealed class CombatIcons
    {
        private const int Size = 64;
        private readonly Dictionary<string, Texture2D> _textures = new Dictionary<string, Texture2D>();

        public Texture2D Get(string id)
        {
            if (_textures.TryGetValue(id, out Texture2D cached)) return cached;
            var pixels = new Color32[Size * Size];
            void Stroke(params int[] path)
            {
                for (int i = 2; i < path.Length; i += 2)
                {
                    int x = path[i - 2], y = path[i - 1];
                    int dx = path[i] - x, dy = path[i + 1] - y;
                    int steps = Mathf.Max(1, Mathf.Max(Mathf.Abs(dx), Mathf.Abs(dy)));
                    for (int j = 0; j <= steps; j++)
                    {
                        int px = x + dx * j / steps;
                        int py = y + dy * j / steps;
                        for (int a = -1; a <= 1; a++)
                            for (int b = -1; b <= 1; b++)
                                pixels[(py + a) * Size + px + b] = Color.white;
                    }
                }
            }

            switch (id)
            {
                case "Asteroid":
                    Stroke(8, 19, 8, 45, 32, 57, 56, 45, 56, 19, 32, 6, 8, 19);
                    Stroke(8, 45, 32, 32, 56, 45);
                    Stroke(32, 32, 32, 6);
                    break;
                case "Shield":
                    Stroke(9, 47, 32, 58, 55, 47, 52, 23, 32, 5, 12, 23, 9, 47);
                    Stroke(32, 47, 32, 18);
                    break;
                case "Grasshopper":
                    Stroke(5, 17, 32, 6, 59, 17, 32, 28, 5, 17);
                    Stroke(32, 18, 32, 57, 18, 43);
                    Stroke(32, 57, 46, 43);
                    break;
                case "Blade":
                    Stroke(8, 7, 21, 20, 57, 57, 47, 33, 25, 15);
                    Stroke(12, 28, 33, 7);
                    break;
                case "Meteor":
                    Stroke(6, 31, 23, 38, 29, 58, 38, 40, 58, 34, 40, 24, 34, 5, 24, 23, 6, 31);
                    break;
                case "Viper": Stroke(5, 8, 47, 21, 17, 43, 57, 56); break;
                case "Hound":
                    Stroke(7, 7, 10, 32, 24, 50, 55, 55, 42, 40);
                    Stroke(55, 55, 38, 60);
                    Stroke(7, 7, 27, 30, 55, 55);
                    break;
                case "None": Stroke(22, 32, 42, 32); break;
                case "direct": Stroke(32, 5, 32, 58); break;
                case "left": Stroke(32, 5, 8, 23, 8, 56, 32, 56); break;
                case "right": Stroke(32, 5, 56, 23, 56, 56, 32, 56); break;
                case "above": Stroke(5, 9, 22, 49, 54, 49, 54, 9, 47, 18); break;
                case "cross":
                    Stroke(32, 5, 10, 20, 54, 43, 32, 57);
                    Stroke(32, 5, 54, 20, 10, 43, 32, 57);
                    break;
                case "fan":
                    for (int x = 6; x <= 58; x += 13) Stroke(32, 5, x, 27, 32, 58);
                    break;
                case "pincer":
                    Stroke(32, 5, 8, 22, 8, 55, 32, 55, 56, 55, 56, 22, 32, 5);
                    break;
                case "surround":
                    Stroke(32, 5, 6, 37, 17, 57, 32, 40, 47, 57, 58, 37, 32, 5);
                    Stroke(32, 5, 32, 40);
                    break;
                default:
                    var cfg = new WeaponTuneConfig { tracking = id };
                    Stroke(4, 58, 4, 5, 60, 5);
                    int previous = 0;
                    for (int x = 6; x <= 59; x++)
                    {
                        float progress = (x - 6f) / 53f;
                        int y = 9 + Mathf.RoundToInt(44f * TrajectoryPlan.GetTrackingStrength(cfg, progress));
                        if (x > 6) Stroke(x - 1, previous, x, y);
                        previous = y;
                    }
                    break;
            }
            var texture = new Texture2D(Size, Size, TextureFormat.RGBA32, false) { name = id, wrapMode = TextureWrapMode.Clamp };
            texture.SetPixels32(pixels);
            texture.Apply(false, true);
            _textures.Add(id, texture);
            return texture;
        }

        public void Dispose()
        {
            foreach (Texture2D texture in _textures.Values) Object.Destroy(texture);
            _textures.Clear();
        }
    }
}
