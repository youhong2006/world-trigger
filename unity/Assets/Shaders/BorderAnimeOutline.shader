Shader "Hidden/BORDER/AnimeOutline"
{
    Properties
    {
        _OutlineColor ("Outline Color", Color) = (0.102, 0.161, 0.231, 1.0)
        _OutlineThickness ("Outline Thickness", Range(0.5, 4.0)) = 1.0
        _DepthThreshold ("Depth Threshold", Range(0.05, 5.0)) = 0.8
        _NormalThreshold ("Normal Threshold", Range(0.05, 2.0)) = 0.45
        _OutlineStrength ("Outline Strength", Range(0.0, 1.0)) = 0.62
        _DistanceFadeStart ("Distance Fade Start", Float) = 80.0
        _DistanceFadeEnd ("Distance Fade End", Float) = 650.0
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "Opaque"
            "RenderPipeline" = "UniversalPipeline"
        }

        LOD 100
        ZWrite Off
        ZTest Always
        Cull Off

        Pass
        {
            Name "BorderAnimeOutline"

            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Vert
            #pragma fragment Frag

            #pragma multi_compile_fragment _ _GBUFFER_NORMALS_OCT

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Packing.hlsl"
            #include "Packages/com.unity.render-pipelines.core/Runtime/Utilities/Blit.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareNormalsTexture.hlsl"

            CBUFFER_START(UnityPerMaterial)
                half4 _OutlineColor;
                float _OutlineThickness;
                float _DepthThreshold;
                float _NormalThreshold;
                float _OutlineStrength;
                float _DistanceFadeStart;
                float _DistanceFadeEnd;
            CBUFFER_END

            bool IsSkyboxDepth(float rawDepth)
            {
                #if UNITY_REVERSED_Z
                return rawDepth <= 1e-5;
                #else
                return rawDepth >= (1.0 - 1e-5);
                #endif
            }

            float RawToLinearEyeDepth(float rawDepth)
            {
                if (unity_OrthoParams.w > 0.5)
                {
                    #if UNITY_REVERSED_Z
                    float z01 = 1.0 - rawDepth;
                    #else
                    float z01 = rawDepth;
                    #endif
                    return lerp(_ProjectionParams.y, _ProjectionParams.z, z01);
                }

                return LinearEyeDepth(rawDepth, _ZBufferParams);
            }

            float SampleLinearEyeDepthAt(float2 uv)
            {
                float rawDepth = SampleSceneDepth(saturate(uv));
                return RawToLinearEyeDepth(rawDepth);
            }

            float3 SampleNormalAt(float2 uv)
            {
                return SampleSceneNormals(saturate(uv));
            }

            half4 Frag(Varyings input) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(input);

                float2 uv = input.texcoord;
                half4 sceneColor = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv);

                if (_OutlineStrength <= 1e-4)
                {
                    return sceneColor;
                }

                float rawDepthC = SampleSceneDepth(uv);
                if (IsSkyboxDepth(rawDepthC))
                {
                    return sceneColor;
                }

                float eyeDepthC = RawToLinearEyeDepth(rawDepthC);
                float fadeEnd = max(_DistanceFadeStart + 0.001, _DistanceFadeEnd);
                float distFade = 1.0 - smoothstep(_DistanceFadeStart, fadeEnd, eyeDepthC);
                if (distFade <= 1e-4)
                {
                    return sceneColor;
                }

                // Use _ScaledScreenParams so texel offsets stay accurate across RenderGraph and dynamic scaling.
                float2 texel = rcp(_ScaledScreenParams.xy) * max(_OutlineThickness, 0.25);

                float2 uvTL = uv + float2(-texel.x,  texel.y);
                float2 uvTC = uv + float2( 0.0,      texel.y);
                float2 uvTR = uv + float2( texel.x,  texel.y);
                float2 uvML = uv + float2(-texel.x,  0.0);
                float2 uvMR = uv + float2( texel.x,  0.0);
                float2 uvBL = uv + float2(-texel.x, -texel.y);
                float2 uvBC = uv + float2( 0.0,     -texel.y);
                float2 uvBR = uv + float2( texel.x, -texel.y);

                // 3x3 Sobel + Roberts-Cross depth discontinuity detection.
                float dTL = SampleLinearEyeDepthAt(uvTL);
                float dTC = SampleLinearEyeDepthAt(uvTC);
                float dTR = SampleLinearEyeDepthAt(uvTR);
                float dML = SampleLinearEyeDepthAt(uvML);
                float dMR = SampleLinearEyeDepthAt(uvMR);
                float dBL = SampleLinearEyeDepthAt(uvBL);
                float dBC = SampleLinearEyeDepthAt(uvBC);
                float dBR = SampleLinearEyeDepthAt(uvBR);

                float dGx = (dTR + 2.0 * dMR + dBR) - (dTL + 2.0 * dML + dBL);
                float dGy = (dBL + 2.0 * dBC + dBR) - (dTL + 2.0 * dTC + dTR);
                float depthSobel = sqrt(dGx * dGx + dGy * dGy) * 0.25;

                float dR1 = dBR - dTL;
                float dR2 = dBL - dTR;
                float depthRoberts = sqrt(dR1 * dR1 + dR2 * dR2);
                float depthDiff = max(depthSobel, depthRoberts);

                // 3x3 Sobel + Roberts-Cross normal discontinuity detection for crisp architectural edges.
                float3 nC  = SampleNormalAt(uv);
                float3 nTL = SampleNormalAt(uvTL);
                float3 nTC = SampleNormalAt(uvTC);
                float3 nTR = SampleNormalAt(uvTR);
                float3 nML = SampleNormalAt(uvML);
                float3 nMR = SampleNormalAt(uvMR);
                float3 nBL = SampleNormalAt(uvBL);
                float3 nBC = SampleNormalAt(uvBC);
                float3 nBR = SampleNormalAt(uvBR);

                float3 nGx = (nTR + 2.0 * nMR + nBR) - (nTL + 2.0 * nML + nBL);
                float3 nGy = (nBL + 2.0 * nBC + nBR) - (nTL + 2.0 * nTC + nTR);
                float normalSobel = sqrt(dot(nGx, nGx) + dot(nGy, nGy)) * 0.25;

                float3 nR1 = nBR - nTL;
                float3 nR2 = nBL - nTR;
                float normalRoberts = sqrt(dot(nR1, nR1) + dot(nR2, nR2));
                float normalDiff = max(normalSobel, normalRoberts);

                // Relax depth threshold slightly on grazing planar surfaces (roads/plazas) to avoid ground banding.
                float3 camForwardWS = -UNITY_MATRIX_V[2].xyz;
                float grazing = 1.0 - saturate(abs(dot(nC, camForwardWS)));
                float grazingFactor = 1.0 + grazing * grazing * 3.5;

                float scaledDepthThreshold = max(_DepthThreshold, 0.001) * (0.05 * eyeDepthC + 0.15) * grazingFactor;
                float depthEdge = smoothstep(scaledDepthThreshold * 0.75, scaledDepthThreshold * 1.25, depthDiff);

                float normalThreshold = max(_NormalThreshold, 0.001);
                float normalEdge = smoothstep(normalThreshold * 0.75, normalThreshold * 1.25, normalDiff);

                float outlineFactor = saturate(max(depthEdge, normalEdge)) * distFade * saturate(_OutlineStrength) * _OutlineColor.a;
                half3 finalRgb = lerp(sceneColor.rgb, _OutlineColor.rgb, (half)outlineFactor);

                return half4(finalRgb, sceneColor.a);
            }
            ENDHLSL
        }
    }
}
