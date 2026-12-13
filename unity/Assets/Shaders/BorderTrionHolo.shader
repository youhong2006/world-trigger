Shader "BORDER/TrionHolo"
{
    Properties
    {
        [HDR] _BaseColor ("Base Color", Color) = (0.220, 0.910, 0.776, 1.0)
        _Opacity ("Opacity", Range(0.0, 1.0)) = 0.65
        _FresnelPower ("Fresnel Power", Range(0.5, 8.0)) = 2.6
        _FresnelIntensity ("Fresnel Intensity", Range(0.0, 4.0)) = 1.6
        _ScanlineDensity ("Scanline Density", Range(0.0, 200.0)) = 28.0
        _ScanlineStrength ("Scanline Strength", Range(0.0, 1.0)) = 0.22
        _ScanlineSpeed ("Scanline Speed", Float) = 1.8
        _PulseSpeed ("Pulse Speed", Float) = 2.4
        _PulseAmount ("Pulse Amount", Range(0.0, 0.5)) = 0.14
        _GlowBoost ("Core Glow Boost", Range(0.5, 4.0)) = 1.35
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "Transparent"
            "Queue" = "Transparent"
            "RenderPipeline" = "UniversalPipeline"
            "IgnoreProjector" = "True"
        }

        LOD 200

        Pass
        {
            Name "TrionHoloForward"
            Tags
            {
                "LightMode" = "UniversalForward"
            }

            Cull Off
            ZWrite Off
            ZTest LEqual
            Blend SrcAlpha OneMinusSrcAlpha

            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex HoloVert
            #pragma fragment HoloFrag

            #pragma multi_compile_fog
            #pragma multi_compile_instancing

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor;
                half _Opacity;
                half _FresnelPower;
                half _FresnelIntensity;
                float _ScanlineDensity;
                half _ScanlineStrength;
                float _ScanlineSpeed;
                float _PulseSpeed;
                half _PulseAmount;
                half _GlowBoost;
            CBUFFER_END

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                float2 uv : TEXCOORD0;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 positionWS : TEXCOORD0;
                half3 normalWS : TEXCOORD1;
                float2 uv : TEXCOORD2;
                half fogFactor : TEXCOORD3;
                UNITY_VERTEX_INPUT_INSTANCE_ID
                UNITY_VERTEX_OUTPUT_STEREO
            };

            Varyings HoloVert(Attributes input)
            {
                Varyings output = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_TRANSFER_INSTANCE_ID(input, output);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(output);

                VertexPositionInputs posInputs = GetVertexPositionInputs(input.positionOS.xyz);
                output.positionCS = posInputs.positionCS;
                output.positionWS = posInputs.positionWS;
                // A degenerate procedural vertex can have no normal. Avoid normalize(0) in the vertex stage.
                float3 normalWS = TransformObjectToWorldNormal(input.normalOS, false);
                output.normalWS = normalWS * rsqrt(max(dot(normalWS, normalWS), 1e-8));
                output.uv = input.uv;
                output.fogFactor = ComputeFogFactor(posInputs.positionCS.z);

                return output;
            }

            half4 HoloFrag(Varyings input) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(input);

                float3 normalWS = SafeNormalize((float3)input.normalWS);
                half3 viewDirWS = SafeNormalize(GetWorldSpaceViewDir(input.positionWS));

                // Double-sided Fresnel rim glow so Cull Off cubes, shields, and portals glow cleanly on both faces.
                half ndv = abs(dot(normalWS, viewDirWS));
                half fresnel = pow(saturate(1.0h - ndv), _FresnelPower);

                // Subtle world-aligned horizontal Trion holographic scanlines.
                float scanPhase = input.positionWS.y * _ScanlineDensity - _Time.y * _ScanlineSpeed * 6.2831853;
                half scanWave = (half)(sin(scanPhase) * 0.5 + 0.5);
                half scanBand = smoothstep(0.35h, 0.85h, scanWave);
                half scanMod = lerp(1.0h - _ScanlineStrength, 1.0h + _ScanlineStrength * 0.65h, scanBand);

                // Gentle energy pulse.
                half pulse = 1.0h + (half)sin(_Time.y * _PulseSpeed) * _PulseAmount;

                half3 rimHighlight = _BaseColor.rgb * 1.35h + half3(0.14h, 0.24h, 0.28h);
                half3 holoColor = lerp(_BaseColor.rgb * _GlowBoost, rimHighlight * (1.0h + _FresnelIntensity), fresnel);
                holoColor *= scanMod * pulse;

                half alphaScan = lerp(1.0h - _ScanlineStrength * 0.5h, 1.0h + _ScanlineStrength * 0.25h, scanBand);
                half alpha = saturate(_Opacity * _BaseColor.a * (0.45h + fresnel * 0.80h) * alphaScan);

                holoColor = MixFog(holoColor, input.fogFactor);
                return half4(holoColor, alpha);
            }
            ENDHLSL
        }
    }

    FallBack Off
}
