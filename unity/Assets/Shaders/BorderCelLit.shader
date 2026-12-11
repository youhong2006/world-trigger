Shader "BORDER/AnimeCelLit"
{
    Properties
    {
        [MainTexture] _BaseMap ("Base Map", 2D) = "white" {}
        [MainColor] _BaseColor ("Base Color", Color) = (1.0, 1.0, 1.0, 1.0)
        [Normal] _BumpMap ("Normal Map", 2D) = "bump" {}
        _BumpScale ("Normal Scale", Float) = 1.0

        [Header(Anime Cel Ramp)]
        _ShadowColor ("Shadow Color", Color) = (0.345, 0.431, 0.549, 1.0)
        _MidtoneColor ("Midtone Color", Color) = (0.710, 0.776, 0.863, 1.0)
        _BandSmoothness ("Band Smoothness", Range(0.001, 0.25)) = 0.035

        [Header(Fresnel Sky Rim)]
        _RimColor ("Rim Color", Color) = (0.918, 0.965, 1.0, 1.0)
        _RimPower ("Rim Power", Range(0.5, 12.0)) = 3.5
        _RimStrength ("Rim Strength", Range(0.0, 2.0)) = 0.45

        [Header(Surface and Emission)]
        _Smoothness ("Smoothness", Range(0.0, 1.0)) = 0.35
        _Metallic ("Metallic", Range(0.0, 1.0)) = 0.0
        [HDR] _EmissionColor ("Emission Color", Color) = (0.0, 0.0, 0.0, 1.0)
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "Opaque"
            "RenderPipeline" = "UniversalPipeline"
            "UniversalMaterialType" = "Lit"
            "Queue" = "Geometry"
        }

        LOD 300

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Packing.hlsl"

        TEXTURE2D(_BaseMap);
        SAMPLER(sampler_BaseMap);

        TEXTURE2D(_BumpMap);
        SAMPLER(sampler_BumpMap);

        CBUFFER_START(UnityPerMaterial)
            float4 _BaseMap_ST;
            half4 _BaseColor;
            half4 _ShadowColor;
            half4 _MidtoneColor;
            half4 _RimColor;
            half4 _EmissionColor;
            half _BumpScale;
            half _RimPower;
            half _RimStrength;
            half _BandSmoothness;
            half _Smoothness;
            half _Metallic;
        CBUFFER_END

        // Safely evaluates tangent-space normal maps while guarding procedural meshes without tangents.
        half3 SampleBorderNormalWS(float2 uv, half3 normalWS, half4 tangentWS)
        {
            half3 nWS = SafeNormalize(normalWS);
            half tangentLenSq = dot(tangentWS.xyz, tangentWS.xyz);
            if (tangentLenSq < 1e-4h || abs(_BumpScale) < 1e-4h)
            {
                return nWS;
            }

            half3 normalTS = UnpackNormalScale(SAMPLE_TEXTURE2D(_BumpMap, sampler_BumpMap, uv), _BumpScale);
            half3 tWS = tangentWS.xyz * rsqrt(tangentLenSq);
            half3 bWS = cross(nWS, tWS) * tangentWS.w;
            return SafeNormalize(tWS * normalTS.x + bWS * normalTS.y + nWS * normalTS.z);
        }
        ENDHLSL

        Pass
        {
            Name "ForwardLit"
            Tags
            {
                "LightMode" = "UniversalForward"
            }

            Cull Back
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex ForwardLitVert
            #pragma fragment ForwardLitFrag

            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile _ _FORWARD_PLUS _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fog
            #pragma multi_compile_instancing

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                float4 tangentOS : TANGENT;
                float2 uv : TEXCOORD0;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                float3 positionWS : TEXCOORD1;
                half3 normalWS : TEXCOORD2;
                half4 tangentWS : TEXCOORD3;
                half fogFactor : TEXCOORD4;
                #if defined(_MAIN_LIGHT_SHADOWS_SCREEN)
                float4 shadowCoord : TEXCOORD5;
                #endif
                #if defined(_ADDITIONAL_LIGHTS_VERTEX)
                half3 vertexLighting : TEXCOORD6;
                #endif
                UNITY_VERTEX_INPUT_INSTANCE_ID
                UNITY_VERTEX_OUTPUT_STEREO
            };

            half3 EvaluateAdditionalCelLight(Light light, half3 diffuseAlbedo, half3 specColor, half3 normalWS, half3 viewDirWS, half specPower, half specStrength)
            {
                half atten = light.distanceAttenuation * light.shadowAttenuation;
                half ndl = saturate(dot(normalWS, light.direction));
                half smooth = max(_BandSmoothness, 0.001h);

                half band1 = smoothstep(0.06h - smooth, 0.06h + smooth, ndl);
                half band2 = smoothstep(0.50h - smooth, 0.50h + smooth, ndl);
                half celRamp = band1 * 0.62h + band2 * 0.38h;

                half3 halfVec = SafeNormalize(light.direction + viewDirWS);
                half ndh = saturate(dot(normalWS, halfVec));
                half specRaw = pow(ndh, specPower) * saturate(ndl * 4.0h);
                half specGlint = smoothstep(0.55h - smooth, 0.55h + smooth, specRaw);

                return (diffuseAlbedo * celRamp + specColor * (specGlint * specStrength * 0.75h)) * light.color * atten;
            }

            Varyings ForwardLitVert(Attributes input)
            {
                Varyings output = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_TRANSFER_INSTANCE_ID(input, output);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(output);

                VertexPositionInputs posInputs = GetVertexPositionInputs(input.positionOS.xyz);
                output.positionCS = posInputs.positionCS;
                output.positionWS = posInputs.positionWS;
                output.normalWS = TransformObjectToWorldNormal(input.normalOS);

                float3 tangentWS = TransformObjectToWorldDir(input.tangentOS.xyz, false);
                output.tangentWS = half4(tangentWS, input.tangentOS.w * GetOddNegativeScale());

                output.uv = TRANSFORM_TEX(input.uv, _BaseMap);
                output.fogFactor = ComputeFogFactor(posInputs.positionCS.z);

                #if defined(_MAIN_LIGHT_SHADOWS_SCREEN)
                output.shadowCoord = ComputeScreenPos(posInputs.positionCS);
                #endif

                #if defined(_ADDITIONAL_LIGHTS_VERTEX)
                output.vertexLighting = VertexLighting(posInputs.positionWS, output.normalWS);
                #endif

                return output;
            }

            half4 ForwardLitFrag(Varyings input) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(input);

                half4 baseSample = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, input.uv);
                half3 albedo = baseSample.rgb * _BaseColor.rgb;
                half3 diffuseAlbedo = albedo * lerp(1.0h, 0.55h, _Metallic);

                half3 normalWS = SampleBorderNormalWS(input.uv, input.normalWS, input.tangentWS);
                half3 viewDirWS = SafeNormalize(GetWorldSpaceViewDir(input.positionWS));

                #if defined(_MAIN_LIGHT_SHADOWS_SCREEN)
                float4 shadowCoord = input.shadowCoord;
                #elif defined(MAIN_LIGHT_CALCULATE_SHADOWS)
                float4 shadowCoord = TransformWorldToShadowCoord(input.positionWS);
                #else
                float4 shadowCoord = float4(0.0, 0.0, 0.0, 0.0);
                #endif

                InputData inputData = (InputData)0;
                inputData.positionWS = input.positionWS;
                inputData.normalWS = normalWS;
                inputData.viewDirectionWS = viewDirWS;
                inputData.shadowCoord = shadowCoord;
                inputData.fogCoord = input.fogFactor;
                inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(input.positionCS.xy);
                inputData.bakedGI = SampleSH(normalWS);
                inputData.shadowMask = half4(1.0h, 1.0h, 1.0h, 1.0h);

                Light mainLight = GetMainLight(inputData.shadowCoord, inputData.positionWS, inputData.shadowMask);

                // 3-band stylized cel ramp: cool anime shadow -> crisp midtone -> warm sunlight highlight.
                half ndl = dot(normalWS, mainLight.direction);
                half shadowAtten = mainLight.shadowAttenuation * mainLight.distanceAttenuation;
                half litTerm = saturate(ndl) * shadowAtten;
                half smooth = max(_BandSmoothness, 0.001h);

                half midBand = smoothstep(0.08h - smooth, 0.08h + smooth, litTerm);
                half highBand = smoothstep(0.52h - smooth, 0.52h + smooth, litTerm);

                half3 warmHighlight = half3(1.04h, 1.01h, 0.96h);
                half3 rampTint = lerp(_ShadowColor.rgb, _MidtoneColor.rgb, midBand);
                rampTint = lerp(rampTint, warmHighlight, highBand);

                half3 mainDiffuse = diffuseAlbedo * rampTint * mainLight.color;
                half3 ambientFill = diffuseAlbedo * inputData.bakedGI * lerp(_ShadowColor.rgb, half3(1.0h, 1.0h, 1.0h), 0.45h) * 0.35h;

                // Stylized specular glint.
                half3 halfVec = SafeNormalize(mainLight.direction + viewDirWS);
                half ndh = saturate(dot(normalWS, halfVec));
                half specPower = exp2(lerp(3.0h, 9.0h, _Smoothness));
                half specRaw = pow(ndh, specPower) * shadowAtten * saturate(ndl * 4.0h);
                half specGlint = smoothstep(0.55h - smooth, 0.55h + smooth, specRaw);
                half3 specColor = lerp(half3(1.0h, 1.0h, 1.0h), albedo, _Metallic);
                half specStrength = lerp(0.16h, 0.85h, _Smoothness) * lerp(0.5h, 1.2h, _Metallic);
                half3 mainSpecular = specColor * (specGlint * specStrength) * mainLight.color;

                // Fresnel sky rim light weighted toward upward and sunlit silhouettes.
                half ndv = saturate(dot(normalWS, viewDirWS));
                half fresnel = pow(1.0h - ndv, _RimPower);
                half skyMask = saturate(normalWS.y * 0.45h + 0.55h);
                half litMask = lerp(0.35h, 1.0h, midBand);
                half rimBand = smoothstep(0.42h - smooth * 1.5h, 0.42h + smooth * 1.5h, fresnel);
                half3 rimLight = _RimColor.rgb * (rimBand * skyMask * litMask * _RimStrength);

                half3 color = mainDiffuse + ambientFill + mainSpecular + rimLight;

                #if defined(_ADDITIONAL_LIGHTS_VERTEX)
                color += diffuseAlbedo * input.vertexLighting;
                #endif

                #if defined(_ADDITIONAL_LIGHTS)
                uint pixelLightCount = GetAdditionalLightsCount();

                #if USE_CLUSTER_LIGHT_LOOP || USE_FORWARD_PLUS
                UNITY_LOOP for (uint dirLightIndex = 0u; dirLightIndex < min(URP_FP_DIRECTIONAL_LIGHTS_COUNT, MAX_VISIBLE_LIGHTS); dirLightIndex++)
                {
                    Light addLight = GetAdditionalLight(dirLightIndex, inputData.positionWS, inputData.shadowMask);
                    color += EvaluateAdditionalCelLight(addLight, diffuseAlbedo, specColor, normalWS, viewDirWS, specPower, specStrength);
                }
                #endif

                LIGHT_LOOP_BEGIN(pixelLightCount)
                    Light addLight = GetAdditionalLight(lightIndex, inputData.positionWS, inputData.shadowMask);
                    color += EvaluateAdditionalCelLight(addLight, diffuseAlbedo, specColor, normalWS, viewDirWS, specPower, specStrength);
                LIGHT_LOOP_END
                #endif

                color += _EmissionColor.rgb;
                color = MixFog(color, inputData.fogCoord);

                return half4(color, 1.0h);
            }
            ENDHLSL
        }

        Pass
        {
            Name "ShadowCaster"
            Tags
            {
                "LightMode" = "ShadowCaster"
            }

            ZWrite On
            ZTest LEqual
            ColorMask 0
            Cull Back

            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex ShadowPassVert
            #pragma fragment ShadowPassFrag

            #pragma multi_compile_instancing
            #pragma multi_compile_vertex _ _CASTING_PUNCTUAL_LIGHT_SHADOW

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"

            float3 _LightDirection;
            float3 _LightPosition;

            struct ShadowAttributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct ShadowVaryings
            {
                float4 positionCS : SV_POSITION;
                UNITY_VERTEX_INPUT_INSTANCE_ID
                UNITY_VERTEX_OUTPUT_STEREO
            };

            ShadowVaryings ShadowPassVert(ShadowAttributes input)
            {
                ShadowVaryings output = (ShadowVaryings)0;
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_TRANSFER_INSTANCE_ID(input, output);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(output);

                float3 positionWS = TransformObjectToWorld(input.positionOS.xyz);
                float3 normalWS = TransformObjectToWorldNormal(input.normalOS);

                #if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
                float3 lightDirectionWS = normalize(_LightPosition - positionWS);
                #else
                float3 lightDirectionWS = _LightDirection;
                #endif

                float4 positionCS = TransformWorldToHClip(ApplyShadowBias(positionWS, normalWS, lightDirectionWS));

                #if UNITY_REVERSED_Z
                positionCS.z = min(positionCS.z, UNITY_NEAR_CLIP_VALUE * positionCS.w);
                #else
                positionCS.z = max(positionCS.z, UNITY_NEAR_CLIP_VALUE * positionCS.w);
                #endif

                output.positionCS = positionCS;
                return output;
            }

            half4 ShadowPassFrag(ShadowVaryings input) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(input);
                return 0;
            }
            ENDHLSL
        }

        Pass
        {
            Name "DepthOnly"
            Tags
            {
                "LightMode" = "DepthOnly"
            }

            ZWrite On
            ColorMask R
            Cull Back

            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex DepthOnlyVert
            #pragma fragment DepthOnlyFrag

            #pragma multi_compile_instancing

            struct DepthAttributes
            {
                float4 positionOS : POSITION;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct DepthVaryings
            {
                float4 positionCS : SV_POSITION;
                UNITY_VERTEX_INPUT_INSTANCE_ID
                UNITY_VERTEX_OUTPUT_STEREO
            };

            DepthVaryings DepthOnlyVert(DepthAttributes input)
            {
                DepthVaryings output = (DepthVaryings)0;
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_TRANSFER_INSTANCE_ID(input, output);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(output);

                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                return output;
            }

            float DepthOnlyFrag(DepthVaryings input) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(input);
                return input.positionCS.z;
            }
            ENDHLSL
        }

        Pass
        {
            Name "DepthNormals"
            Tags
            {
                "LightMode" = "DepthNormals"
            }

            ZWrite On
            Cull Back

            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex DepthNormalsVert
            #pragma fragment DepthNormalsFrag

            #pragma multi_compile_instancing
            #pragma multi_compile_fragment _ _GBUFFER_NORMALS_OCT

            struct DepthNormalsAttributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                float4 tangentOS : TANGENT;
                float2 uv : TEXCOORD0;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct DepthNormalsVaryings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                half3 normalWS : TEXCOORD1;
                half4 tangentWS : TEXCOORD2;
                UNITY_VERTEX_INPUT_INSTANCE_ID
                UNITY_VERTEX_OUTPUT_STEREO
            };

            DepthNormalsVaryings DepthNormalsVert(DepthNormalsAttributes input)
            {
                DepthNormalsVaryings output = (DepthNormalsVaryings)0;
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_TRANSFER_INSTANCE_ID(input, output);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(output);

                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.uv = TRANSFORM_TEX(input.uv, _BaseMap);
                output.normalWS = TransformObjectToWorldNormal(input.normalOS);

                float3 tangentWS = TransformObjectToWorldDir(input.tangentOS.xyz, false);
                output.tangentWS = half4(tangentWS, input.tangentOS.w * GetOddNegativeScale());
                return output;
            }

            half4 DepthNormalsFrag(DepthNormalsVaryings input) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(input);

                half3 normalWS = SampleBorderNormalWS(input.uv, input.normalWS, input.tangentWS);

                #if defined(_GBUFFER_NORMALS_OCT)
                float2 octNormalWS = PackNormalOctQuadEncode(normalWS);
                float2 remappedOctNormalWS = saturate(octNormalWS * 0.5 + 0.5);
                half3 packedNormalWS = PackFloat2To888(remappedOctNormalWS);
                return half4(packedNormalWS, 0.0h);
                #else
                return half4(normalWS, 0.0h);
                #endif
            }
            ENDHLSL
        }
    }

    FallBack "Hidden/Universal Render Pipeline/FallbackError"
}
