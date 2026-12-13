using System;
using UnityEngine;

namespace BorderFieldSystem
{
    /// <summary>
    /// 100% procedural WebGL-compatible audio engine reproducing src/game-audio.js:
    /// - Continuous speed-reactive low-pass wind loop (ramps up with Grasshopper high-speed flight)
    /// - Crisp synthesized Trion weapon & combat SFX (fire, hit, swing, heavySwing, parry, block,
    ///   dodge, guardBreak, hurt, launch, cubeSplit, explosion, bailout).
    /// Zero external WAV/OGG assets needed and respects GameManager.Settings (muted, masterVolume, pause).
    /// </summary>
    public class BorderAudioSystem : MonoBehaviour
    {
        private const int SampleRate = 22050;

        public static BorderAudioSystem Instance { get; private set; }

        private AudioSource _sfxSource;
        private AudioSource _windSource;

        private AudioClip _windClip;
        private AudioClip _fireAsteroidClip;
        private AudioClip _fireViperClip;
        private AudioClip _fireHoundClip;
        private AudioClip _fireMeteorClip;
        private AudioClip _hitTargetClip;
        private AudioClip _hitWorldClip;
        private AudioClip _launchClip;
        private AudioClip _swingLightClip;
        private AudioClip _swingHeavyClip;
        private AudioClip _parryClip;
        private AudioClip _blockClip;
        private AudioClip _dodgeClip;
        private AudioClip _guardBreakClip;
        private AudioClip _hurtClip;
        private AudioClip _bailoutClip;
        private AudioClip _cubeSplitClip;
        private AudioClip _explosionClip;

        private float _currentWindGain = 0.04f;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(this);
                return;
            }
            Instance = this;

            _sfxSource = gameObject.AddComponent<AudioSource>();
            _sfxSource.playOnAwake = false;
            _sfxSource.spatialBlend = 0f;
            _sfxSource.volume = 0.72f;

            _windSource = gameObject.AddComponent<AudioSource>();
            _windSource.playOnAwake = false;
            _windSource.loop = true;
            _windSource.spatialBlend = 0f;
            _windSource.volume = 0f;

            SynthesizeAllClips();

            _windSource.clip = _windClip;
            _windSource.Play();
        }

        private void OnDestroy()
        {
            if (Instance == this) Instance = null;
            DestroyClip(ref _windClip);
            DestroyClip(ref _fireAsteroidClip);
            DestroyClip(ref _fireViperClip);
            DestroyClip(ref _fireHoundClip);
            DestroyClip(ref _fireMeteorClip);
            DestroyClip(ref _hitTargetClip);
            DestroyClip(ref _hitWorldClip);
            DestroyClip(ref _launchClip);
            DestroyClip(ref _swingLightClip);
            DestroyClip(ref _swingHeavyClip);
            DestroyClip(ref _parryClip);
            DestroyClip(ref _blockClip);
            DestroyClip(ref _dodgeClip);
            DestroyClip(ref _guardBreakClip);
            DestroyClip(ref _hurtClip);
            DestroyClip(ref _bailoutClip);
            DestroyClip(ref _cubeSplitClip);
            DestroyClip(ref _explosionClip);
        }

        private void Update()
        {
            GameManager gm = GameManager.Instance;
            bool muted = gm != null && gm.Settings != null && gm.Settings.muted;
            bool paused = gm != null && gm.IsPaused;
            bool gameplay = gm == null || gm.IsGameplayActive;
            float master = (gm != null && gm.Settings != null) ? Mathf.Clamp01(gm.Settings.masterVolume) : 0.7f;

            if (_windSource != null)
            {
                float speed = (gm != null && gm.PlayerMotor != null) ? gm.PlayerMotor.Velocity.magnitude : 0f;
                float speedRatio = Mathf.Clamp01(speed / 55f);
                float targetWind = (muted || paused || !gameplay) ? 0f : (0.04f + speedRatio * 0.24f) * master;
                _currentWindGain = Mathf.MoveTowards(_currentWindGain, targetWind, Time.unscaledDeltaTime * 0.65f);
                _windSource.volume = _currentWindGain;
                _windSource.pitch = 0.85f + speedRatio * 0.45f;
            }
        }

        private float GetSfxScale()
        {
            GameManager gm = GameManager.Instance;
            if (gm != null && gm.Settings != null)
            {
                if (gm.Settings.muted) return 0f;
                return Mathf.Clamp01(gm.Settings.masterVolume) * 0.85f;
            }
            return 0.65f;
        }

        private void PlayClip(AudioClip clip, float volumeScale = 1f, float pitchJitter = 0.05f)
        {
            if (clip == null || _sfxSource == null) return;
            float vol = GetSfxScale() * volumeScale;
            if (vol <= 0.001f) return;
            _sfxSource.pitch = 1f + UnityEngine.Random.Range(-pitchJitter, pitchJitter);
            _sfxSource.PlayOneShot(clip, vol);
        }

        public void PlayFire(TriggerType type)
        {
            switch (type)
            {
                case TriggerType.Viper: PlayClip(_fireViperClip, 0.55f, 0.06f); break;
                case TriggerType.Hound: PlayClip(_fireHoundClip, 0.52f, 0.06f); break;
                case TriggerType.Meteor: PlayClip(_fireMeteorClip, 0.72f, 0.04f); break;
                default: PlayClip(_fireAsteroidClip, 0.55f, 0.06f); break;
            }
        }

        public void PlayHit(bool isTarget) => PlayClip(isTarget ? _hitTargetClip : _hitWorldClip, isTarget ? 0.62f : 0.35f, 0.08f);
        public void PlayLaunch() => PlayClip(_launchClip, 0.88f, 0.04f);
        public void PlaySwing(bool heavy) => PlayClip(heavy ? _swingHeavyClip : _swingLightClip, heavy ? 0.85f : 0.68f, 0.07f);
        public void PlayParry() => PlayClip(_parryClip, 0.92f, 0.03f);
        public void PlayBlock() => PlayClip(_blockClip, 0.72f, 0.05f);
        public void PlayDodge() => PlayClip(_dodgeClip, 0.68f, 0.05f);
        public void PlayGuardBreak() => PlayClip(_guardBreakClip, 0.90f, 0.03f);
        public void PlayHurt() => PlayClip(_hurtClip, 0.75f, 0.05f);
        public void PlayBailout() => PlayClip(_bailoutClip, 0.95f, 0.01f);
        public void PlayCubeSplit() => PlayClip(_cubeSplitClip, 0.58f, 0.05f);
        public void PlayExplosion() => PlayClip(_explosionClip, 0.95f, 0.05f);

        private void SynthesizeAllClips()
        {
            _windClip = CreateWindLoopClip();
            _fireAsteroidClip = CreateSweepClip("SFX_FireAsteroid", 950f, 180f, 0.16f, false, 0.45f, 0.12f);
            _fireViperClip = CreateSweepClip("SFX_FireViper", 1180f, 290f, 0.15f, false, 0.42f, 0.08f);
            _fireHoundClip = CreateSweepClip("SFX_FireHound", 860f, 440f, 0.16f, true, 0.42f, 0.05f);
            _fireMeteorClip = CreateSweepClip("SFX_FireMeteor", 560f, 95f, 0.24f, false, 0.58f, 0.22f);
            _hitTargetClip = CreateSweepClip("SFX_HitTarget", 1450f, 2150f, 0.11f, true, 0.52f, 0.02f);
            _hitWorldClip = CreateSweepClip("SFX_HitWorld", 620f, 240f, 0.09f, false, 0.35f, 0.25f);
            _launchClip = CreateSweepClip("SFX_Launch", 240f, 1120f, 0.24f, true, 0.68f, 0.06f);
            _swingLightClip = CreateSweepClip("SFX_SwingLight", 420f, 105f, 0.19f, false, 0.55f, 0.28f);
            _swingHeavyClip = CreateSweepClip("SFX_SwingHeavy", 540f, 75f, 0.32f, false, 0.68f, 0.35f);
            _parryClip = CreateChimeClip("SFX_Parry", 1700f, 2550f, 0.34f);
            _blockClip = CreateSweepClip("SFX_Block", 480f, 290f, 0.18f, false, 0.55f, 0.16f);
            _dodgeClip = CreateSweepClip("SFX_Dodge", 260f, 680f, 0.16f, false, 0.48f, 0.22f);
            _guardBreakClip = CreateSweepClip("SFX_GuardBreak", 240f, 62f, 0.36f, false, 0.72f, 0.40f);
            _hurtClip = CreateSweepClip("SFX_Hurt", 160f, 82f, 0.22f, false, 0.62f, 0.25f);
            _bailoutClip = CreateSweepClip("SFX_Bailout", 300f, 1850f, 0.55f, true, 0.72f, 0.04f);
            _cubeSplitClip = CreateChimeClip("SFX_CubeSplit", 920f, 1380f, 0.14f);
            _explosionClip = CreateExplosionClip("SFX_Explosion", 0.48f);
        }

        private static AudioClip CreateWindLoopClip()
        {
            int len = SampleRate * 2;
            var data = new float[len];
            var rng = new System.Random(1091);
            float lp = 0f;
            for (int i = 0; i < len; i++)
            {
                float white = (float)(rng.NextDouble() * 2.0 - 1.0);
                lp = (lp + white * 0.045f) / 1.045f;
                // Smooth loop crossfade near edges
                float env = 1f;
                if (i < 512) env = i / 512f;
                else if (i > len - 512) env = (len - i) / 512f;
                data[i] = lp * 1.4f * env;
            }
            var clip = AudioClip.Create("Amb_WindLoop", len, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private static AudioClip CreateSweepClip(string name, float f0, float f1, float duration, bool sineWave, float gain, float noiseMix)
        {
            int len = Mathf.Max(256, Mathf.RoundToInt(SampleRate * duration));
            var data = new float[len];
            var rng = new System.Random(name.GetHashCode());
            float phase = 0f;
            float lpNoise = 0f;

            for (int i = 0; i < len; i++)
            {
                float t = (float)i / len;
                float freq = f0 * Mathf.Pow(Mathf.Max(20f, f1) / Mathf.Max(20f, f0), Mathf.Clamp01(t * 1.35f));
                phase += (2f * Mathf.PI * freq) / SampleRate;

                float wave;
                if (sineWave)
                {
                    wave = Mathf.Sin(phase) + 0.25f * Mathf.Sin(phase * 2f);
                }
                else
                {
                    // Triangle + crisp overtone
                    float p = (phase / (2f * Mathf.PI)) % 1f;
                    wave = (4f * Mathf.Abs(p - 0.5f) - 1f) + 0.22f * Mathf.Sin(phase * 1.5f);
                }

                float n = (float)(rng.NextDouble() * 2.0 - 1.0);
                lpNoise = lpNoise * 0.72f + n * 0.28f;

                float attack = Mathf.Clamp01(t / 0.06f);
                float decay = Mathf.Pow(1f - t, 1.85f);
                data[i] = Mathf.Clamp((wave * (1f - noiseMix) + lpNoise * noiseMix) * gain * attack * decay, -0.95f, 0.95f);
            }

            var clip = AudioClip.Create(name, len, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private static AudioClip CreateChimeClip(string name, float f0, float f1, float duration)
        {
            int len = Mathf.Max(256, Mathf.RoundToInt(SampleRate * duration));
            var data = new float[len];
            float p1 = 0f, p2 = 0f;
            for (int i = 0; i < len; i++)
            {
                float t = (float)i / len;
                float freq = Mathf.Lerp(f0, f1, Mathf.Clamp01(t * 2.5f));
                p1 += (2f * Mathf.PI * freq) / SampleRate;
                p2 += (2f * Mathf.PI * freq * 1.498f) / SampleRate;
                float attack = Mathf.Clamp01(t / 0.03f);
                float decay = Mathf.Pow(1f - t, 2.2f);
                data[i] = Mathf.Clamp((Mathf.Sin(p1) * 0.65f + Mathf.Sin(p2) * 0.35f) * 0.62f * attack * decay, -0.95f, 0.95f);
            }
            var clip = AudioClip.Create(name, len, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private static AudioClip CreateExplosionClip(string name, float duration)
        {
            int len = Mathf.Max(512, Mathf.RoundToInt(SampleRate * duration));
            var data = new float[len];
            var rng = new System.Random(44201);
            float lp = 0f;
            float phase = 0f;
            for (int i = 0; i < len; i++)
            {
                float t = (float)i / len;
                float subFreq = Mathf.Lerp(135f, 32f, Mathf.Pow(t, 0.6f));
                phase += (2f * Mathf.PI * subFreq) / SampleRate;
                float sub = Mathf.Sin(phase);
                float white = (float)(rng.NextDouble() * 2.0 - 1.0);
                lp = lp * 0.82f + white * 0.18f;
                float attack = Mathf.Clamp01(t / 0.025f);
                float decay = Mathf.Pow(1f - t, 2.1f);
                data[i] = Mathf.Clamp((sub * 0.55f + lp * 0.85f) * 0.78f * attack * decay, -0.95f, 0.95f);
            }
            var clip = AudioClip.Create(name, len, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private static void DestroyClip(ref AudioClip clip)
        {
            if (clip != null) { Destroy(clip); clip = null; }
        }
    }
}
