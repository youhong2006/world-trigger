using System;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.RenderGraphModule;
using UnityEngine.Rendering.RenderGraphModule.Util;
using UnityEngine.Rendering.Universal;

namespace BorderFieldSystem.Rendering
{
    public class BorderAnimeOutlineFeature : ScriptableRendererFeature
    {
        public const string DefaultShaderName = "Hidden/BORDER/AnimeOutline";

        [Serializable]
        public class Settings
        {
            public bool enabled = true;
            public Shader outlineShader;
            public Color outlineColor = new Color(0.102f, 0.161f, 0.231f, 1.0f); // #1A293B
            [Range(0.5f, 4.0f)] public float thickness = 1.0f;
            [Range(0.05f, 5.0f)] public float depthThreshold = 0.8f;
            [Range(0.05f, 2.0f)] public float normalThreshold = 0.45f;
            [Range(0.0f, 1.0f)] public float strength = 0.62f;
            [Min(0.0f)] public float distanceFadeStart = 80.0f;
            [Min(1.0f)] public float distanceFadeEnd = 650.0f;
        }

        public Settings settings = new Settings();

        private Material m_Material;
        private Shader m_LoadedShader;
        private BorderAnimeOutlinePass m_OutlinePass;

        public override void Create()
        {
            m_OutlinePass ??= new BorderAnimeOutlinePass();
            m_OutlinePass.renderPassEvent = RenderPassEvent.BeforeRenderingPostProcessing;
            EnsureMaterial();
        }

        public override void AddRenderPasses(ScriptableRenderer renderer, ref RenderingData renderingData)
        {
            if (settings == null || !settings.enabled || m_OutlinePass == null)
            {
                return;
            }

            CameraData cameraData = renderingData.cameraData;
            if (cameraData.isPreviewCamera ||
                cameraData.cameraType == CameraType.Preview ||
                cameraData.cameraType == CameraType.Reflection)
            {
                return;
            }

            EnsureMaterial();
            if (m_Material == null)
            {
                return;
            }

            m_OutlinePass.Setup(m_Material, settings);
            renderer.EnqueuePass(m_OutlinePass);
        }

        protected override void Dispose(bool disposing)
        {
            if (m_Material != null)
            {
                CoreUtils.Destroy(m_Material);
                m_Material = null;
            }

            m_LoadedShader = null;
            m_OutlinePass = null;
            base.Dispose(disposing);
        }

        private void EnsureMaterial()
        {
            if (settings == null)
            {
                return;
            }

            Shader targetShader = settings.outlineShader != null
                ? settings.outlineShader
                : Shader.Find(DefaultShaderName);

            if (targetShader == null)
            {
                if (m_Material != null)
                {
                    CoreUtils.Destroy(m_Material);
                    m_Material = null;
                    m_LoadedShader = null;
                }

                return;
            }

            if (m_Material != null && m_LoadedShader == targetShader)
            {
                return;
            }

            if (m_Material != null)
            {
                CoreUtils.Destroy(m_Material);
                m_Material = null;
            }

            m_Material = CoreUtils.CreateEngineMaterial(targetShader);
            m_LoadedShader = targetShader;
        }

        private sealed class BorderAnimeOutlinePass : ScriptableRenderPass
        {
            private const string k_TempTextureName = "_BorderAnimeOutlineTemp";
            private const string k_BlitPassName = "BORDER Anime Outline Blit";
            private const string k_CopyPassName = "BORDER Anime Outline CopyBack";

            private static readonly int OutlineColorId = Shader.PropertyToID("_OutlineColor");
            private static readonly int OutlineThicknessId = Shader.PropertyToID("_OutlineThickness");
            private static readonly int DepthThresholdId = Shader.PropertyToID("_DepthThreshold");
            private static readonly int NormalThresholdId = Shader.PropertyToID("_NormalThreshold");
            private static readonly int OutlineStrengthId = Shader.PropertyToID("_OutlineStrength");
            private static readonly int DistanceFadeStartId = Shader.PropertyToID("_DistanceFadeStart");
            private static readonly int DistanceFadeEndId = Shader.PropertyToID("_DistanceFadeEnd");

            private Material m_Material;
            private Settings m_Settings;

            public BorderAnimeOutlinePass()
            {
                renderPassEvent = RenderPassEvent.BeforeRenderingPostProcessing;
                ConfigureInput(ScriptableRenderPassInput.Depth | ScriptableRenderPassInput.Normal);
            }

            public void Setup(Material material, Settings settings)
            {
                m_Material = material;
                m_Settings = settings;
            }

            public override void RecordRenderGraph(RenderGraph renderGraph, ContextContainer frameData)
            {
                if (m_Material == null || m_Settings == null || !m_Settings.enabled)
                {
                    return;
                }

                UniversalResourceData resourceData = frameData.Get<UniversalResourceData>();
                UniversalCameraData cameraData = frameData.Get<UniversalCameraData>();

                if (resourceData.isActiveTargetBackBuffer)
                {
                    return;
                }

                if (cameraData.isPreviewCamera ||
                    cameraData.cameraType == CameraType.Preview ||
                    cameraData.cameraType == CameraType.Reflection)
                {
                    return;
                }

                TextureHandle cameraColor = resourceData.activeColorTexture;
                if (!cameraColor.IsValid())
                {
                    return;
                }

                UpdateMaterialProperties();

                TextureDesc desc = renderGraph.GetTextureDesc(cameraColor);
                desc.name = k_TempTextureName;
                desc.clearBuffer = false;

                TextureHandle tempTex = renderGraph.CreateTexture(desc);

                RenderGraphUtils.BlitMaterialParameters blitParams =
                    new RenderGraphUtils.BlitMaterialParameters(cameraColor, tempTex, m_Material, 0);

                renderGraph.AddBlitPass(blitParams, k_BlitPassName);
                renderGraph.AddCopyPass(tempTex, cameraColor, k_CopyPassName);
            }

            private void UpdateMaterialProperties()
            {
                m_Material.SetColor(OutlineColorId, m_Settings.outlineColor);
                m_Material.SetFloat(OutlineThicknessId, m_Settings.thickness);
                m_Material.SetFloat(DepthThresholdId, m_Settings.depthThreshold);
                m_Material.SetFloat(NormalThresholdId, m_Settings.normalThreshold);
                m_Material.SetFloat(OutlineStrengthId, m_Settings.strength);
                m_Material.SetFloat(DistanceFadeStartId, m_Settings.distanceFadeStart);
                m_Material.SetFloat(DistanceFadeEndId, Mathf.Max(m_Settings.distanceFadeStart + 0.01f, m_Settings.distanceFadeEnd));
            }
        }
    }
}
