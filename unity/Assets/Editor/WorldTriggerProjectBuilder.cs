#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;

namespace BorderFieldSystem.Editor
{
    /// <summary>
    /// One-click Unity 6 Editor project builder for World Trigger: Mikado City & 14-Floor BORDER HQ.
    /// Configures URP 17 + Anime Cel-Shading / Outline rendering, builds MikadoCity.unity and all 14
    /// isolated HQ floor scenes, registers Build Settings, and builds + zips WebGL for GitHub Pages / itch.io.
    /// </summary>
    [InitializeOnLoad]
    public static class WorldTriggerProjectBuilder
    {
        private const string FirstOpenSessionKey = "BORDER_FirstOpenBuildPromptShown_v1";

        private const string SettingsDir = "Assets/Settings";
        private const string MaterialsDir = "Assets/Materials";
        private const string GeneratedMaterialsDir = "Assets/Materials/Generated";
        private const string ScenesDir = "Assets/Scenes";
        private const string HQScenesDir = "Assets/Scenes/HQ";
        private const string TexturesDir = "Assets/Textures/BORDER";

        private const string RendererAssetPath = SettingsDir + "/BorderURPRenderer.asset";
        private const string UrpAssetPath = SettingsDir + "/BorderURPAsset.asset";
        private const string PostProcessProfilePath = SettingsDir + "/MikadoCityPostProcess.asset";
        private const string CityScenePath = ScenesDir + "/MikadoCity.unity";

        private const string AnimeCelShaderName = "BORDER/AnimeCelLit";
        private const string TrionHoloShaderName = "BORDER/TrionHolo";
        private const string OutlineShaderAssetPath = "Assets/Shaders/BorderAnimeOutline.shader";
        private const string OutlineShaderName = "Hidden/BORDER/AnimeOutline";

        private const string TerrainGlbPath = "Assets/Models/City/MikadoTerrain.glb";
        private const string HQExteriorGlbPath = "Assets/Models/City/BorderHQ_Exterior.glb";
        private const string AvatarGlbPath = "Assets/Models/Avatar/adult-explorer.glb";

        private struct BorderMaterialLibrary
        {
            public Shader AnimeCelShader;
            public Shader TrionHoloShader;
            public Material BorderEmblem;
            public Material ConcreteCladding;
            public Material CourtyardWall;
            public Material RooftopDeck;
            public Material Helipad;
            public Material CourtyardGround;
            public Material TrionPortal;
            public Material DarkFrame;
            public Material CyanTrim;
        }

        static WorldTriggerProjectBuilder()
        {
            EditorApplication.delayCall += MaybePromptFirstOpenBuild;
        }

        private static void MaybePromptFirstOpenBuild()
        {
            if (Application.isBatchMode || EditorApplication.isPlayingOrWillChangePlaymode) return;
            if (SessionState.GetBool(FirstOpenSessionKey, false)) return;

            string fullCityScenePath = Path.Combine(Application.dataPath, "Scenes", "MikadoCity.unity");
            if (File.Exists(fullCityScenePath)) return;

            SessionState.SetBool(FirstOpenSessionKey, true);

            bool proceed = EditorUtility.DisplayDialog(
                "BORDER 戰術專案初次初始化",
                "偵測到尚未組裝三門市（MikadoCity）與 BORDER 14 層總部場景。\n\n" +
                "是否立即執行「一鍵自動組裝全場景與 URP 動漫渲染」？\n" +
                "（將自動建立 URP 動漫描邊管線、材質庫、MikadoCity 與全部 14 層 HQ 場景並登錄 Build Settings）",
                "立即一鍵組裝",
                "稍後手動執行"
            );

            if (proceed)
            {
                BuildAllScenes();
            }
        }

        [MenuItem("BORDER/1. 一鍵自動組裝全場景與 URP 動漫渲染 (Build All Scenes)", false, 1)]
        public static void BuildAllScenes()
        {
            try
            {
                EditorUtility.DisplayProgressBar("BORDER 專案組裝", "正在建立資料夾與 URP 動漫渲染管線...", 0.05f);

                EnsureFolderExists(SettingsDir);
                EnsureFolderExists(MaterialsDir);
                EnsureFolderExists(ScenesDir);
                EnsureFolderExists(HQScenesDir);

                SetupURPAndAnimeOutline();

                EditorUtility.DisplayProgressBar("BORDER 專案組裝", "正在建立 BORDER 動漫材質庫與後處理設定...", 0.14f);
                VolumeProfile postProfile = CreateOrUpdatePostProcessProfile();
                BorderMaterialLibrary mats = CreateOrUpdateMaterials();

                HQManifestRoot manifest = LoadManifestForEditor();
                var builtScenePaths = new List<string>();

                EditorUtility.DisplayProgressBar("BORDER 專案組裝", "正在組裝三門市主場景 (MikadoCity.unity)...", 0.24f);
                BuildMikadoCityScene(manifest, mats, postProfile);
                builtScenePaths.Add(CityScenePath);

                int floorCount = manifest.floors != null ? manifest.floors.Count : 0;
                for (int i = 0; i < floorCount; i++)
                {
                    HQFloorMetaData floor = manifest.floors[i];
                    if (floor == null) continue;

                    float progress = 0.30f + 0.62f * ((i + 1f) / Mathf.Max(1f, floorCount));
                    EditorUtility.DisplayProgressBar(
                        "BORDER 專案組裝",
                        $"正在組裝 BORDER {floor.id} · {floor.name} ({i + 1}/{floorCount})...",
                        progress
                    );

                    string floorScenePath = BuildHQFloorScene(manifest, floor, mats, postProfile);
                    builtScenePaths.Add(floorScenePath);
                }

                EditorUtility.DisplayProgressBar("BORDER 專案組裝", "正在登錄全部 15 個場景至 Build Settings...", 0.95f);
                RegisterBuildSettingsScenes(builtScenePaths);

                AssetDatabase.SaveAssets();
                AssetDatabase.Refresh();

                EditorSceneManager.OpenScene(CityScenePath, OpenSceneMode.Single);

                Debug.Log($"[BORDER] BuildAllScenes complete! Assembled {builtScenePaths.Count} scenes (MikadoCity + {floorCount} HQ floors) with URP Anime CelLit & Outline.");

                if (!Application.isBatchMode)
                {
                    EditorUtility.DisplayDialog(
                        "BORDER 全場景組裝完成",
                        $"已成功建立並登錄全部 {builtScenePaths.Count} 個場景：\n" +
                        $"• 主場景：MikadoCity.unity（含三門市、BORDER 外部基地、350 m 真實頂樓、玩家與戰術 UI）\n" +
                        $"• 總部內部：{floorCount} 層獨立場景（HQ_1F ～ HQ_B3）\n" +
                        $"• 渲染管線：URP + BorderAnimeOutlineFeature + ACES / Bloom\n\n" +
                        "現在可直接按下 Play 開始探索，或使用「BORDER / 2. 一鍵建置網頁版」匯出 WebGL。",
                        "確定"
                    );
                }
            }
            catch (Exception ex)
            {
                Debug.LogError($"[BORDER] BuildAllScenes failed: {ex}");
                if (!Application.isBatchMode)
                {
                    EditorUtility.DisplayDialog("BORDER 組裝失敗", ex.Message, "確定");
                }
            }
            finally
            {
                EditorUtility.ClearProgressBar();
            }
        }

        [MenuItem("BORDER/2. 一鍵建置網頁版並同步至 GitHub Pages + itch.io ZIP (Build WebGL)", false, 2)]
        public static void BuildWebGL()
        {
            string fullCityPath = Path.Combine(Application.dataPath, "Scenes", "MikadoCity.unity");
            if (!File.Exists(fullCityPath))
            {
                Debug.Log("[BORDER] MikadoCity.unity not found yet; running BuildAllScenes() first...");
                BuildAllScenes();
            }

            // Configure optimal Unity 6 WebGL settings
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
            PlayerSettings.WebGL.decompressionFallback = true;
            PlayerSettings.WebGL.dataCaching = true;
            PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.ExplicitlyThrownExceptionsOnly;
            ConfigureWebGLMemorySafely();

            EditorBuildSettingsScene[] editorScenes = EditorBuildSettings.scenes;
            var enabledScenes = new List<string>();
            for (int i = 0; i < editorScenes.Length; i++)
            {
                if (editorScenes[i] != null && editorScenes[i].enabled && File.Exists(editorScenes[i].path))
                {
                    enabledScenes.Add(editorScenes[i].path);
                }
            }

            if (enabledScenes.Count == 0)
            {
                Debug.LogError("[BORDER] No enabled scenes found in EditorBuildSettings. Run '1. Build All Scenes' first.");
                return;
            }

            string projectRoot = Path.GetFullPath(Path.Combine(Application.dataPath, ".."));
            string outputDir = Path.Combine(projectRoot, "WebGLBuild");
            string zipPath = Path.Combine(projectRoot, "WebGLBuild_itch.zip");

            if (Directory.Exists(outputDir))
            {
                Directory.Delete(outputDir, true);
            }
            Directory.CreateDirectory(outputDir);

            var buildOptions = new BuildPlayerOptions
            {
                scenes = enabledScenes.ToArray(),
                locationPathName = outputDir,
                target = BuildTarget.WebGL,
                options = BuildOptions.None
            };

            Debug.Log($"[BORDER] Starting WebGL build ({enabledScenes.Count} scenes) -> {outputDir}");
            BuildReport report = BuildPipeline.BuildPlayer(buildOptions);
            BuildSummary summary = report.summary;

            if (summary.result != BuildResult.Succeeded)
            {
                string err = $"WebGL build ended with status: {summary.result} (errors: {summary.totalErrors}). Check Console for details.";
                Debug.LogError("[BORDER] " + err);
                if (!Application.isBatchMode)
                {
                    EditorUtility.DisplayDialog("WebGL 建置失敗", err, "確定");
                }
                return;
            }

            try
            {
                if (File.Exists(zipPath))
                {
                    File.Delete(zipPath);
                }

                ZipFile.CreateFromDirectory(outputDir, zipPath, System.IO.Compression.CompressionLevel.Optimal, false);
                long zipBytes = new FileInfo(zipPath).Length;
                string sizeMb = (zipBytes / (1024f * 1024f)).ToString("F2");

                Debug.Log($"[BORDER] WebGL build succeeded ({summary.totalSize / (1024f * 1024f):F2} MB) and packaged itch.io ZIP: {zipPath} ({sizeMb} MB)");

                if (!Application.isBatchMode)
                {
                    EditorUtility.DisplayDialog(
                        "WebGL 建置與打包完成",
                        $"已成功建置全部 {enabledScenes.Count} 個場景！\n\n" +
                        $"• 網頁版輸出目錄：\n  {outputDir}\n" +
                        $"• itch.io 上傳壓縮檔（{sizeMb} MB）：\n  {zipPath}\n\n" +
                        "可使用 butler 推送：\n  butler push WebGLBuild_itch.zip youhong2006/world-trigger:html5\n" +
                        "或將 WebGLBuild 同步至 GitHub Pages。",
                        "確定"
                    );
                }
            }
            catch (Exception ex)
            {
                Debug.LogError($"[BORDER] WebGL build succeeded, but ZIP packaging failed: {ex}");
            }
        }

        [MenuItem("BORDER/3. 將選取物件材質升級為動漫 Cel 著色器 (Apply Anime CelLit)", false, 3)]
        public static void ApplyAnimeCelLitToSelection()
        {
            Shader celShader = Shader.Find(AnimeCelShaderName);
            if (celShader == null)
            {
                EditorUtility.DisplayDialog(
                    "找不到動漫著色器",
                    $"找不到著色器 '{AnimeCelShaderName}'，請確認 Assets/Shaders/BorderCelLit.shader 已正確匯入編譯。",
                    "確定"
                );
                return;
            }

            GameObject[] selected = Selection.gameObjects;
            if (selected == null || selected.Length == 0)
            {
                EditorUtility.DisplayDialog("未選取物件", "請先在 Hierarchy 或 Scene 視窗中選取至少一個物件。", "確定");
                return;
            }

            int upgradedCount = 0;
            var processed = new HashSet<Material>();

            for (int i = 0; i < selected.Length; i++)
            {
                Renderer[] renderers = selected[i].GetComponentsInChildren<Renderer>(true);
                for (int r = 0; r < renderers.Length; r++)
                {
                    MeshFilter mf = renderers[r].GetComponent<MeshFilter>();
                    if (mf != null && mf.sharedMesh != null && mf.sharedMesh.HasVertexAttribute(VertexAttribute.Color))
                    {
                        continue;
                    }

                    Material[] sharedMats = renderers[r].sharedMaterials;
                    bool changedRenderer = false;

                    for (int m = 0; m < sharedMats.Length; m++)
                    {
                        Material mat = sharedMats[m];
                        if (mat == null || mat.shader == celShader) continue;
                        if (IsTransparentMaterial(mat) || IsAlphaCutoutMaterial(mat)) continue;

                        if (AssetDatabase.IsMainAsset(mat) || AssetDatabase.IsSubAsset(mat))
                        {
                            string assetPath = AssetDatabase.GetAssetPath(mat);
                            // Do not mutate read-only GLB sub-assets directly; clone to Assets/Materials
                            if (!string.IsNullOrEmpty(assetPath) &&
                                (assetPath.EndsWith(".glb", StringComparison.OrdinalIgnoreCase) ||
                                 assetPath.EndsWith(".gltf", StringComparison.OrdinalIgnoreCase)))
                            {
                                Material cloned = CloneAndUpgradeMaterialToCel(mat, celShader);
                                sharedMats[m] = cloned;
                                changedRenderer = true;
                                upgradedCount++;
                                continue;
                            }
                        }

                        if (!processed.Add(mat)) continue;

                        Undo.RecordObject(mat, "Upgrade Material to BORDER AnimeCelLit");
                        UpgradeMaterialInPlaceToCel(mat, celShader);
                        EditorUtility.SetDirty(mat);
                        upgradedCount++;
                    }

                    if (changedRenderer)
                    {
                        Undo.RecordObject(renderers[r], "Assign Upgraded AnimeCelLit Materials");
                        renderers[r].sharedMaterials = sharedMats;
                        EditorUtility.SetDirty(renderers[r]);
                    }
                }
            }

            AssetDatabase.SaveAssets();
            Debug.Log($"[BORDER] Upgraded {upgradedCount} material(s) to {AnimeCelShaderName}.");
        }

        #region URP & Materials Setup

        private static void SetupURPAndAnimeOutline()
        {
            UniversalRendererData rendererData = AssetDatabase.LoadAssetAtPath<UniversalRendererData>(RendererAssetPath);
            if (rendererData == null)
            {
                rendererData = ScriptableObject.CreateInstance<UniversalRendererData>();
                rendererData.name = "BorderURPRenderer";
                AssetDatabase.CreateAsset(rendererData, RendererAssetPath);
            }

            // Safely bind PostProcessData if the URP version exposes it on UniversalRendererData
            var rendererSo = new SerializedObject(rendererData);
            SerializedProperty ppProp = rendererSo.FindProperty("postProcessData");
            if (ppProp != null && ppProp.objectReferenceValue == null)
            {
                string[] ppGuids = AssetDatabase.FindAssets("t:PostProcessData");
                if (ppGuids != null && ppGuids.Length > 0)
                {
                    string ppPath = AssetDatabase.GUIDToAssetPath(ppGuids[0]);
                    UnityEngine.Object ppObj = AssetDatabase.LoadAssetAtPath<UnityEngine.Object>(ppPath);
                    if (ppObj != null)
                    {
                        ppProp.objectReferenceValue = ppObj;
                        rendererSo.ApplyModifiedPropertiesWithoutUndo();
                    }
                }
            }

            AttachBorderAnimeOutlineFeature(rendererData);
            EditorUtility.SetDirty(rendererData);
            AssetDatabase.SaveAssets();

            UniversalRenderPipelineAsset urpAsset = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(UrpAssetPath);
            if (urpAsset == null)
            {
                urpAsset = UniversalRenderPipelineAsset.Create(rendererData);
                urpAsset.name = "BorderURPAsset";
                AssetDatabase.CreateAsset(urpAsset, UrpAssetPath);
            }
            else
            {
                // Ensure rendererData is bound as default renderer index 0
                var so = new SerializedObject(urpAsset);
                SerializedProperty listProp = so.FindProperty("m_RendererDataList");
                if (listProp != null)
                {
                    if (listProp.arraySize == 0) listProp.InsertArrayElementAtIndex(0);
                    listProp.GetArrayElementAtIndex(0).objectReferenceValue = rendererData;
                }
                SerializedProperty defaultIdxProp = so.FindProperty("m_DefaultRendererIndex");
                if (defaultIdxProp != null) defaultIdxProp.intValue = 0;
                so.ApplyModifiedPropertiesWithoutUndo();
            }

            urpAsset.supportsHDR = true;
            urpAsset.msaaSampleCount = 4;
            urpAsset.shadowDistance = 220f;
            urpAsset.shadowCascadeCount = 4;
            urpAsset.supportsCameraDepthTexture = true;
            urpAsset.supportsCameraOpaqueTexture = true;
            EditorUtility.SetDirty(urpAsset);

            GraphicsSettings.defaultRenderPipeline = urpAsset;

            int originalQuality = QualitySettings.GetQualityLevel();
            int qualityCount = QualitySettings.names != null ? QualitySettings.names.Length : 1;
            for (int q = 0; q < qualityCount; q++)
            {
                QualitySettings.SetQualityLevel(q, false);
                QualitySettings.renderPipeline = urpAsset;
            }
            QualitySettings.SetQualityLevel(originalQuality, false);
            QualitySettings.renderPipeline = urpAsset;

            AssetDatabase.SaveAssets();
        }

        private static void AttachBorderAnimeOutlineFeature(UniversalRendererData rendererData)
        {
            Type outlineType = FindTypeByFullName("BorderFieldSystem.Rendering.BorderAnimeOutlineFeature");
            if (outlineType == null)
            {
                Debug.LogWarning("[BORDER] BorderAnimeOutlineFeature type not found yet; skipping outline feature attachment.");
                return;
            }

            // Check if already attached
            ScriptableRendererFeature existing = null;
            if (rendererData.rendererFeatures != null)
            {
                for (int i = 0; i < rendererData.rendererFeatures.Count; i++)
                {
                    if (rendererData.rendererFeatures[i] != null && rendererData.rendererFeatures[i].GetType() == outlineType)
                    {
                        existing = rendererData.rendererFeatures[i];
                        break;
                    }
                }
            }

            ScriptableRendererFeature feature = existing;
            if (feature == null)
            {
                feature = ScriptableObject.CreateInstance(outlineType) as ScriptableRendererFeature;
                if (feature == null) return;
                feature.name = "BorderAnimeOutlineFeature";
                AssetDatabase.AddObjectToAsset(feature, rendererData);
                AssetDatabase.SaveAssets();

                long localId = 0;
                AssetDatabase.TryGetGUIDAndLocalFileIdentifier(feature, out _, out localId);

                var so = new SerializedObject(rendererData);
                SerializedProperty featuresProp = so.FindProperty("m_RendererFeatures");
                SerializedProperty mapProp = so.FindProperty("m_RendererFeatureMap");

                if (featuresProp != null)
                {
                    int idx = featuresProp.arraySize;
                    featuresProp.InsertArrayElementAtIndex(idx);
                    featuresProp.GetArrayElementAtIndex(idx).objectReferenceValue = feature;
                }

                if (mapProp != null)
                {
                    int mapIdx = mapProp.arraySize;
                    mapProp.InsertArrayElementAtIndex(mapIdx);
                    mapProp.GetArrayElementAtIndex(mapIdx).longValue = localId;
                }

                so.ApplyModifiedPropertiesWithoutUndo();
            }

            // Bind outlineShader explicitly so WebGL builds never strip Hidden/BORDER/AnimeOutline
            Shader outlineShader = AssetDatabase.LoadAssetAtPath<Shader>(OutlineShaderAssetPath) ?? Shader.Find(OutlineShaderName);
            FieldInfo settingsField = outlineType.GetField("settings", BindingFlags.Public | BindingFlags.Instance);
            if (settingsField != null)
            {
                object settingsObj = settingsField.GetValue(feature);
                if (settingsObj != null)
                {
                    FieldInfo shaderField = settingsObj.GetType().GetField("outlineShader", BindingFlags.Public | BindingFlags.Instance);
                    if (shaderField != null && outlineShader != null)
                    {
                        shaderField.SetValue(settingsObj, outlineShader);
                    }
                    FieldInfo enabledField = settingsObj.GetType().GetField("enabled", BindingFlags.Public | BindingFlags.Instance);
                    if (enabledField != null)
                    {
                        enabledField.SetValue(settingsObj, true);
                    }
                }
            }

            EditorUtility.SetDirty(feature);
            rendererData.SetDirty();
        }

        private static VolumeProfile CreateOrUpdatePostProcessProfile()
        {
            VolumeProfile profile = AssetDatabase.LoadAssetAtPath<VolumeProfile>(PostProcessProfilePath);
            if (profile == null)
            {
                profile = ScriptableObject.CreateInstance<VolumeProfile>();
                profile.name = "MikadoCityPostProcess";
                AssetDatabase.CreateAsset(profile, PostProcessProfilePath);
            }

            if (!profile.TryGet(out Tonemapping tonemapping))
            {
                tonemapping = profile.Add<Tonemapping>(true);
                tonemapping.name = "Tonemapping";
                AssetDatabase.AddObjectToAsset(tonemapping, profile);
            }
            tonemapping.active = true;
            tonemapping.mode.Override(TonemappingMode.ACES);

            if (!profile.TryGet(out Bloom bloom))
            {
                bloom = profile.Add<Bloom>(true);
                bloom.name = "Bloom";
                AssetDatabase.AddObjectToAsset(bloom, profile);
            }
            bloom.active = true;
            bloom.clamp.Override(4f);
            bloom.threshold.Override(1.12f);
            bloom.intensity.Override(0.42f);
            bloom.scatter.Override(0.62f);

            EditorUtility.SetDirty(profile);
            AssetDatabase.SaveAssets();
            return profile;
        }

        private static BorderMaterialLibrary CreateOrUpdateMaterials()
        {
            Shader celShader = Shader.Find(AnimeCelShaderName)
                               ?? Shader.Find("Universal Render Pipeline/Lit")
                               ?? Shader.Find("Standard");
            Shader holoShader = Shader.Find(TrionHoloShaderName)
                                ?? Shader.Find("Universal Render Pipeline/Unlit")
                                ?? celShader;

            Shader urpLitShader = Shader.Find("Universal Render Pipeline/Lit")
                                  ?? Shader.Find("Standard")
                                  ?? celShader;

            var lib = new BorderMaterialLibrary
            {
                AnimeCelShader = celShader,
                TrionHoloShader = holoShader,
                BorderEmblem = CreateOrUpdateCutoutDecalMaterial(
                    "BorderEmblemMat.mat", urpLitShader, LoadBorderTexture("BorderEmblem"),
                    Color.white, 0.35f, 0.08f, 0.25f),
                ConcreteCladding = CreateOrUpdateTexturedMaterial(
                    "ConcreteCladdingMat.mat", celShader, LoadBorderTexture("ConcreteCladding"),
                    new Color(0.94f, 0.96f, 0.98f, 1f), 0.24f, 0.05f, new Vector2(4f, 4f)),
                CourtyardWall = CreateOrUpdateTexturedMaterial(
                    "CourtyardWallMat.mat", celShader, LoadBorderTexture("CourtyardWall"),
                    new Color(0.92f, 0.94f, 0.96f, 1f), 0.25f, 0.06f, new Vector2(3f, 2f)),
                RooftopDeck = CreateOrUpdateTexturedMaterial(
                    "RooftopDeckMat.mat", celShader, LoadBorderTexture("RooftopDeck"),
                    new Color(0.90f, 0.92f, 0.95f, 1f), 0.28f, 0.08f, new Vector2(6f, 6f)),
                Helipad = CreateOrUpdateCutoutDecalMaterial(
                    "HelipadMat.mat", urpLitShader, LoadBorderTexture("Helipad"),
                    Color.white, 0.30f, 0.05f, 0.25f),
                CourtyardGround = CreateOrUpdateTexturedMaterial(
                    "CourtyardGroundMat.mat", celShader, LoadBorderTexture("CourtyardGround"),
                    new Color(0.92f, 0.94f, 0.96f, 1f), 0.22f, 0.02f, new Vector2(8f, 8f)),
                TrionPortal = CreateOrUpdatePortalMaterial("TrionPortalMat.mat", holoShader),
                DarkFrame = CreateOrUpdateTexturedMaterial(
                    "BorderSteelFrameMat.mat", celShader, null,
                    new Color(0.11f, 0.16f, 0.23f, 1f), 0.45f, 0.32f, Vector2.one),
                CyanTrim = CreateOrUpdateEmissiveMaterial(
                    "BorderCyanTrimMat.mat", celShader, GameConfig.TacticalCyan, GameConfig.TacticalCyan * 1.65f)
            };

            AssetDatabase.SaveAssets();
            return lib;
        }

        private static Texture2D LoadBorderTexture(string baseName)
        {
            string exactPng = $"{TexturesDir}/{baseName}.png";
            Texture2D tex = AssetDatabase.LoadAssetAtPath<Texture2D>(exactPng);
            if (tex != null) return tex;

            string[] guids = AssetDatabase.FindAssets($"{baseName} t:Texture2D", new[] { TexturesDir });
            if (guids != null && guids.Length > 0)
            {
                return AssetDatabase.LoadAssetAtPath<Texture2D>(AssetDatabase.GUIDToAssetPath(guids[0]));
            }

            return null;
        }

        private static Material CreateOrUpdateTexturedMaterial(
            string fileName,
            Shader shader,
            Texture2D mainTex,
            Color baseColor,
            float smoothness,
            float metallic,
            Vector2 tiling)
        {
            string path = $"{MaterialsDir}/{fileName}";
            Material mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null)
            {
                mat = new Material(shader);
                AssetDatabase.CreateAsset(mat, path);
            }
            else if (mat.shader != shader)
            {
                mat.shader = shader;
            }

            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", baseColor);
            if (mat.HasProperty("_Color")) mat.SetColor("_Color", baseColor);
            if (mainTex != null)
            {
                if (mat.HasProperty("_BaseMap"))
                {
                    mat.SetTexture("_BaseMap", mainTex);
                    mat.SetTextureScale("_BaseMap", tiling);
                }
                if (mat.HasProperty("_MainTex"))
                {
                    mat.SetTexture("_MainTex", mainTex);
                    mat.SetTextureScale("_MainTex", tiling);
                }
            }
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", smoothness);
            if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", metallic);

            EditorUtility.SetDirty(mat);
            return mat;
        }

        private static Material CreateOrUpdateCutoutDecalMaterial(
            string fileName,
            Shader shader,
            Texture2D mainTex,
            Color baseColor,
            float smoothness,
            float metallic,
            float alphaCutoff)
        {
            Material mat = CreateOrUpdateTexturedMaterial(fileName, shader, mainTex, baseColor, smoothness, metallic, Vector2.one);
            if (mat.HasProperty("_Surface")) mat.SetFloat("_Surface", 0f);
            if (mat.HasProperty("_AlphaClip")) mat.SetFloat("_AlphaClip", 1f);
            if (mat.HasProperty("_Cutoff")) mat.SetFloat("_Cutoff", alphaCutoff);
            if (mat.HasProperty("_Cull")) mat.SetFloat("_Cull", 0f);
            mat.EnableKeyword("_ALPHATEST_ON");
            mat.DisableKeyword("_SURFACE_TYPE_TRANSPARENT");
            mat.SetOverrideTag("RenderType", "TransparentCutout");
            mat.renderQueue = (int)RenderQueue.AlphaTest;
            EditorUtility.SetDirty(mat);
            return mat;
        }

        private static Material CreateOrUpdateEmissiveMaterial(string fileName, Shader shader, Color baseColor, Color emissionColor)
        {
            Material mat = CreateOrUpdateTexturedMaterial(fileName, shader, null, baseColor, 0.55f, 0.1f, Vector2.one);
            if (mat.HasProperty("_EmissionColor"))
            {
                mat.EnableKeyword("_EMISSION");
                mat.SetColor("_EmissionColor", emissionColor);
            }
            EditorUtility.SetDirty(mat);
            return mat;
        }

        private static Material CreateOrUpdatePortalMaterial(string fileName, Shader holoShader)
        {
            string path = $"{MaterialsDir}/{fileName}";
            Material mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null)
            {
                mat = new Material(holoShader);
                AssetDatabase.CreateAsset(mat, path);
            }
            else if (mat.shader != holoShader)
            {
                mat.shader = holoShader;
            }

            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", GameConfig.TacticalCyan);
            if (mat.HasProperty("_Opacity")) mat.SetFloat("_Opacity", 0.54f);
            if (mat.HasProperty("_FresnelPower")) mat.SetFloat("_FresnelPower", 2.4f);
            if (mat.HasProperty("_FresnelIntensity")) mat.SetFloat("_FresnelIntensity", 1.75f);
            if (mat.HasProperty("_ScanlineDensity")) mat.SetFloat("_ScanlineDensity", 30f);
            if (mat.HasProperty("_ScanlineStrength")) mat.SetFloat("_ScanlineStrength", 0.24f);
            if (mat.HasProperty("_ScanlineSpeed")) mat.SetFloat("_ScanlineSpeed", 2.0f);
            if (mat.HasProperty("_PulseSpeed")) mat.SetFloat("_PulseSpeed", 2.2f);
            if (mat.HasProperty("_PulseAmount")) mat.SetFloat("_PulseAmount", 0.16f);
            if (mat.HasProperty("_GlowBoost")) mat.SetFloat("_GlowBoost", 1.45f);

            EditorUtility.SetDirty(mat);
            return mat;
        }

        #endregion

        #region MikadoCity Scene Assembly

        private static void BuildMikadoCityScene(HQManifestRoot manifest, BorderMaterialLibrary mats, VolumeProfile postProfile)
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // Directional Sun Light (#FFF4DD, intensity 2.2, Soft Shadows)
            var sunGo = new GameObject("DirectionalSunLight");
            sunGo.transform.rotation = Quaternion.Euler(48f, -32f, 0f);
            Light sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(1.0f, 0.957f, 0.867f, 1f); // #FFF4DD
            sun.intensity = 2.2f;
            sun.shadows = LightShadows.Soft;
            sun.shadowStrength = 0.72f;

            // Sky gradient ambient + atmospheric height-feel fog (#ACCDD9)
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.71f, 0.83f, 0.92f, 1f);
            RenderSettings.ambientEquatorColor = new Color(0.57f, 0.67f, 0.75f, 1f);
            RenderSettings.ambientGroundColor = new Color(0.35f, 0.40f, 0.46f, 1f);
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = new Color(0.675f, 0.804f, 0.851f, 1f); // #ACCDD9
            RenderSettings.fogDensity = 0.00055f;

            // Global URP Post Processing Volume
            CreateGlobalPostVolume("GlobalPostProcessVolume", postProfile);

            // World geometry container
            var worldRoot = new GameObject("MikadoCityWorld");

            GameObject terrainInstance = InstantiateModelAsset(TerrainGlbPath, "MikadoTerrain", worldRoot.transform);
            if (terrainInstance != null)
            {
                ProcessImportedArchitecture(terrainInstance, mats, applyBorderExteriorMaterials: false, addColliders: true);
            }
            else
            {
                Debug.LogWarning($"[BORDER] {TerrainGlbPath} not yet imported; creating temporary ground plane.");
                GameObject fallbackGround = GameObject.CreatePrimitive(PrimitiveType.Plane);
                fallbackGround.name = "MikadoFallbackGround";
                fallbackGround.transform.SetParent(worldRoot.transform, false);
                fallbackGround.transform.localScale = new Vector3(400f, 1f, 400f);
                fallbackGround.GetComponent<Renderer>().sharedMaterial = mats.CourtyardGround;
            }

            GameObject exteriorInstance = InstantiateModelAsset(HQExteriorGlbPath, "BorderHQ_Exterior", worldRoot.transform);
            if (exteriorInstance != null)
            {
                ProcessImportedArchitecture(exteriorInstance, mats, applyBorderExteriorMaterials: true, addColliders: true);
            }
            else
            {
                Debug.LogWarning($"[BORDER] {HQExteriorGlbPath} not yet imported; HQ exterior can be re-built after glTFast import completes.");
            }

            // Bidirectional glowing portals (CityMainGate & CityExteriorRoof)
            var portalsRoot = new GameObject("HQPortals");
            Vector3 mainGatePos = manifest.cityMainGatePortal.ToVector3();
            if (mainGatePos == Vector3.zero) mainGatePos = GameConfig.CityMainGatePortal;
            CreatePortalObject(
                portalsRoot.transform,
                "CityMainGate",
                mainGatePos,
                HQPortalKind.CityMainGate,
                "1F",
                width: 16f,
                height: 14f,
                depth: 3.4f,
                mats: mats
            );

            Vector3 roofPortalPos = manifest.cityRoofPortal.ToVector3();
            if (roofPortalPos.y < 100f) roofPortalPos = GameConfig.CityRoofPortal;
            CreatePortalObject(
                portalsRoot.transform,
                "CityExteriorRoof",
                roofPortalPos,
                HQPortalKind.CityExteriorRoof,
                "RF",
                width: 11f,
                height: 6.5f,
                depth: 3.2f,
                mats: mats
            );

            // Persistent PlayerRig
            Vector3 spawnPos = manifest.cityGroundReturn.ToVector3();
            if (spawnPos == Vector3.zero) spawnPos = GameConfig.CityGroundReturn;
            GameObject playerRig = CreatePlayerRig(spawnPos, mats);

            // Persistent BorderSystems
            CreateBorderSystems(sun, playerRig);

            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene, CityScenePath);
        }

        private static GameObject CreatePlayerRig(Vector3 spawnPosition, BorderMaterialLibrary mats)
        {
            var rig = new GameObject("PlayerRig");
            rig.transform.position = spawnPosition;

            CharacterController cc = rig.AddComponent<CharacterController>();
            cc.height = GameConfig.PlayerHeight;
            cc.radius = GameConfig.PlayerRadius;
            cc.center = new Vector3(0f, GameConfig.PlayerHeight * 0.5f, 0f);
            cc.stepOffset = 0.45f;
            cc.slopeLimit = 50f;

            BorderPlayerMotor motor = rig.AddComponent<BorderPlayerMotor>();
            TrionCore trion = rig.AddComponent<TrionCore>();
            BattleBody body = rig.AddComponent<BattleBody>();
            TriggerArmory armory = rig.AddComponent<TriggerArmory>();
            ShootingSystem shooting = rig.AddComponent<ShootingSystem>();
            MeleeCombat melee = rig.AddComponent<MeleeCombat>();
            GrasshopperTrigger grasshopper = rig.AddComponent<GrasshopperTrigger>();
            BorderCameraRig cameraRig = rig.AddComponent<BorderCameraRig>();

            // VisualRoot with adult-explorer.glb
            var visualRoot = new GameObject("VisualRoot");
            visualRoot.transform.SetParent(rig.transform, false);
            visualRoot.transform.localPosition = Vector3.zero;

            GameObject avatar = InstantiateModelAsset(AvatarGlbPath, "AdultExplorerAvatar", visualRoot.transform);
            if (avatar != null)
            {
                avatar.transform.localPosition = Vector3.zero;
                avatar.transform.localRotation = Quaternion.identity;
                ProcessImportedArchitecture(avatar, mats, applyBorderExteriorMaterials: false, addColliders: false);
            }
            else
            {
                GameObject placeholder = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                placeholder.name = "AvatarPlaceholder";
                placeholder.transform.SetParent(visualRoot.transform, false);
                placeholder.transform.localPosition = new Vector3(0f, 0.9f, 0f);
                placeholder.transform.localScale = new Vector3(0.55f, 0.9f, 0.55f);
                UnityEngine.Object.DestroyImmediate(placeholder.GetComponent<Collider>());
                placeholder.GetComponent<Renderer>().sharedMaterial = mats.DarkFrame;
            }

            // Main Camera configured for URP PostProcessing & Depth/Opaque textures (required by Anime Outline)
            var camGo = new GameObject("MainCamera");
            camGo.tag = "MainCamera";
            camGo.transform.SetParent(rig.transform, false);
            camGo.transform.localPosition = new Vector3(0f, GameConfig.EyeHeight, -4.2f);
            Camera cam = camGo.AddComponent<Camera>();
            cam.nearClipPlane = 0.08f;
            cam.farClipPlane = 12000f;
            cam.fieldOfView = 60f;
            cam.allowHDR = true;
            camGo.AddComponent<AudioListener>();

            UniversalAdditionalCameraData camData = camGo.AddComponent<UniversalAdditionalCameraData>();
            camData.renderPostProcessing = true;
            camData.requiresDepthOption = CameraOverrideOption.On;
            camData.requiresColorOption = CameraOverrideOption.On;

            // Wire serialized component fields cleanly
            SetObjectReference(motor, "visualRoot", visualRoot.transform);
            SetObjectReference(cameraRig, "mainCamera", cam);
            SetObjectReference(cameraRig, "playerMotor", motor);
            SetObjectReference(body, "trionCore", trion);
            SetObjectReference(armory, "battleBody", body);
            SetObjectReference(grasshopper, "playerMotor", motor);
            SetObjectReference(grasshopper, "cameraRig", cameraRig);
            SetObjectReference(grasshopper, "trionCore", trion);
            SetObjectReference(grasshopper, "triggerArmory", armory);

            // Prevent unused warnings
            _ = shooting;
            _ = melee;

            return rig;
        }

        private static GameObject CreateBorderSystems(Light sunLight, GameObject playerRig)
        {
            var systems = new GameObject("BorderSystems");

            GameManager gm = systems.AddComponent<GameManager>();
            systems.AddComponent<HQWorldManager>();
            BattleSessionManager battleSession = systems.AddComponent<BattleSessionManager>();
            systems.AddComponent<BorderTacticalHUD>();

            // Enable persistence across multi-scene HQ transitions and bind all references
            SetBoolProperty(gm, "dontDestroyOnLoad", true);
            SetObjectReference(gm, "sunLight", sunLight);
            SetObjectReference(gm, "battleSessionManager", battleSession);

            if (playerRig != null)
            {
                SetObjectReference(gm, "playerMotor", playerRig.GetComponent<BorderPlayerMotor>());
                SetObjectReference(gm, "cameraRig", playerRig.GetComponent<BorderCameraRig>());
                SetObjectReference(gm, "trionCore", playerRig.GetComponent<TrionCore>());
                SetObjectReference(gm, "battleBody", playerRig.GetComponent<BattleBody>());
                SetObjectReference(gm, "triggerArmory", playerRig.GetComponent<TriggerArmory>());
                SetObjectReference(gm, "shootingSystem", playerRig.GetComponent<ShootingSystem>());
                SetObjectReference(gm, "meleeCombat", playerRig.GetComponent<MeleeCombat>());
                SetObjectReference(gm, "grasshopperTrigger", playerRig.GetComponent<GrasshopperTrigger>());
            }

            return systems;
        }

        #endregion

        #region 14 Isolated HQ Floor Scenes

        private static string BuildHQFloorScene(
            HQManifestRoot manifest,
            HQFloorMetaData floor,
            BorderMaterialLibrary mats,
            VolumeProfile postProfile)
        {
            string sceneName = string.IsNullOrEmpty(floor.sceneName) ? $"HQ_{floor.id}" : floor.sceneName;
            string scenePath = $"{HQScenesDir}/{sceneName}.unity";

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            ConfigureFloorLighting(floor.id);
            CreateGlobalPostVolume("FloorPostProcessVolume", postProfile);

            var floorRoot = new GameObject($"HQFloor_{floor.id}");
            string glbPath = string.IsNullOrEmpty(floor.glbResourcePath)
                ? $"Assets/Models/HQ/Floor_{floor.id}.glb"
                : floor.glbResourcePath;

            GameObject floorModel = InstantiateModelAsset(glbPath, $"Floor_{floor.id}_Geometry", floorRoot.transform);
            if (floorModel != null)
            {
                ProcessImportedArchitecture(floorModel, mats, applyBorderExteriorMaterials: false, addColliders: true);
            }
            else
            {
                Debug.LogWarning($"[BORDER] {glbPath} not yet imported; creating walkable placeholder slab for {floor.id}.");
                BuildPlaceholderFloorSlab(floorRoot.transform, floor, mats);
            }

            // Spawn interactables from hq_manifest.json
            var interactablesRoot = new GameObject("HQInteractables");
            bool hasElevatorInteractable = false;

            if (floor.interactables != null)
            {
                for (int i = 0; i < floor.interactables.Count; i++)
                {
                    HQInteractableData data = floor.interactables[i];
                    if (data == null) continue;
                    if (string.Equals(data.type, "door", StringComparison.OrdinalIgnoreCase)) continue;

                    string objName = string.IsNullOrEmpty(data.id) ? $"{floor.id}_Interactable_{i}" : data.id;
                    var go = new GameObject(objName);
                    go.transform.SetParent(interactablesRoot.transform, false);
                    go.transform.position = data.position.ToVector3();

                    BoxCollider col = go.AddComponent<BoxCollider>();
                    col.isTrigger = true;
                    col.size = new Vector3(1.4f, 2.0f, 1.4f);

                    HQInteractable interactable = go.AddComponent<HQInteractable>();
                    interactable.ConfigureFromManifest(data);
                    if (interactable.kind == HQInteractableKind.Elevator)
                    {
                        hasElevatorInteractable = true;
                    }
                }
            }

            // Guarantee an accessible elevator panel on every floor
            if (!hasElevatorInteractable)
            {
                var elevGo = new GameObject($"{floor.id}_MainElevatorPanel");
                elevGo.transform.SetParent(interactablesRoot.transform, false);
                Vector3 elevPos = floor.elevatorSpawn.ToVector3();
                elevGo.transform.position = elevPos + new Vector3(1.8f, 1.3f, 0f);

                BoxCollider col = elevGo.AddComponent<BoxCollider>();
                col.isTrigger = true;
                col.size = new Vector3(1.5f, 2.0f, 1.5f);

                HQInteractable elev = elevGo.AddComponent<HQInteractable>();
                elev.interactableId = $"{floor.id}_elevator_fallback";
                elev.displayName = "電梯樓層選擇面板（前往其他樓層）";
                elev.kind = HQInteractableKind.Elevator;
                elev.descriptionText = $"BORDER {floor.id} · {floor.name}";
            }

            // Spawn sliding doors metadata controllers
            if (floor.doors != null && floor.doors.Count > 0)
            {
                var doorsRoot = new GameObject("HQSlidingDoors");
                for (int i = 0; i < floor.doors.Count; i++)
                {
                    HQDoorData doorData = floor.doors[i];
                    if (doorData == null) continue;

                    var doorGo = new GameObject(string.IsNullOrEmpty(doorData.name) ? $"SlidingDoor_{i}" : doorData.name);
                    doorGo.transform.SetParent(doorsRoot.transform, false);
                    doorGo.transform.position = doorData.position.ToVector3();

                    HQSlidingDoor door = doorGo.AddComponent<HQSlidingDoor>();
                    door.alongX = doorData.alongX;
                    door.slideDistance = Mathf.Clamp(doorData.width * 0.45f, 0.9f, 2.4f);
                }
            }

            // Spawn exit portals on 1F (back to City Ground) and RF (out to 350 m Real Exterior Rooftop)
            if (string.Equals(floor.id, "1F", StringComparison.OrdinalIgnoreCase))
            {
                Vector3 exitPos = manifest.hq1FExitPortal.ToVector3();
                if (exitPos == Vector3.zero) exitPos = GameConfig.HQ1FExitPortal;
                CreatePortalObject(
                    floorRoot.transform,
                    "HQ1FExit",
                    exitPos,
                    HQPortalKind.HQ1FExit,
                    "",
                    width: 12f,
                    height: 6.5f,
                    depth: 3.0f,
                    mats: mats
                );
            }
            else if (string.Equals(floor.id, "RF", StringComparison.OrdinalIgnoreCase))
            {
                Vector3 rfExitPos = manifest.hqRFRoofPortal.ToVector3();
                if (rfExitPos == Vector3.zero) rfExitPos = GameConfig.HQRFRoofPortal;
                CreatePortalObject(
                    floorRoot.transform,
                    "HQRFRoofExit",
                    rfExitPos,
                    HQPortalKind.HQRFRoofExit,
                    "",
                    width: 6.8f,
                    height: 4.8f,
                    depth: 2.8f,
                    mats: mats
                );
            }

            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene, scenePath);
            return scenePath;
        }

        private static void ConfigureFloorLighting(string floorId)
        {
            var keyLightGo = new GameObject("FloorKeyLight");
            Light keyLight = keyLightGo.AddComponent<Light>();
            keyLight.type = LightType.Directional;
            keyLight.shadows = LightShadows.Soft;

            if (string.Equals(floorId, "RF", StringComparison.OrdinalIgnoreCase))
            {
                // Open-air daylight rooftop platform
                keyLightGo.transform.rotation = Quaternion.Euler(46f, -35f, 0f);
                keyLight.color = new Color(1.0f, 0.96f, 0.88f, 1f);
                keyLight.intensity = 2.15f;

                RenderSettings.ambientMode = AmbientMode.Trilight;
                RenderSettings.ambientSkyColor = new Color(0.72f, 0.84f, 0.93f, 1f);
                RenderSettings.ambientEquatorColor = new Color(0.58f, 0.68f, 0.77f, 1f);
                RenderSettings.ambientGroundColor = new Color(0.36f, 0.42f, 0.48f, 1f);

                RenderSettings.fog = true;
                RenderSettings.fogMode = FogMode.ExponentialSquared;
                RenderSettings.fogColor = new Color(0.70f, 0.83f, 0.89f, 1f);
                RenderSettings.fogDensity = 0.0007f;
            }
            else if (string.Equals(floorId, "B2", StringComparison.OrdinalIgnoreCase) ||
                     string.Equals(floorId, "B3", StringComparison.OrdinalIgnoreCase))
            {
                // Atmospheric subterranean cool hangar / Mother Trigger vault lighting
                keyLightGo.transform.rotation = Quaternion.Euler(62f, -20f, 0f);
                keyLight.color = new Color(0.62f, 0.80f, 0.96f, 1f);
                keyLight.intensity = 1.15f;

                RenderSettings.ambientMode = AmbientMode.Trilight;
                RenderSettings.ambientSkyColor = new Color(0.16f, 0.27f, 0.38f, 1f);
                RenderSettings.ambientEquatorColor = new Color(0.10f, 0.18f, 0.27f, 1f);
                RenderSettings.ambientGroundColor = new Color(0.06f, 0.10f, 0.16f, 1f);

                RenderSettings.fog = true;
                RenderSettings.fogMode = FogMode.ExponentialSquared;
                RenderSettings.fogColor = new Color(0.055f, 0.105f, 0.165f, 1f);
                RenderSettings.fogDensity = 0.0042f;

                // Cool cyan tactical overhead fill light
                var fillGo = new GameObject("SubterraneanTrionFill");
                fillGo.transform.position = new Vector3(0f, 10f, 0f);
                Light fill = fillGo.AddComponent<Light>();
                fill.type = LightType.Point;
                fill.color = GameConfig.TacticalCyan;
                fill.range = 65f;
                fill.intensity = 3.2f;
            }
            else
            {
                // Bright crisp anime indoor HQ lighting (1F .. 57F)
                keyLightGo.transform.rotation = Quaternion.Euler(55f, -28f, 0f);
                keyLight.color = new Color(0.96f, 0.98f, 1.0f, 1f);
                keyLight.intensity = 1.55f;

                RenderSettings.ambientMode = AmbientMode.Trilight;
                RenderSettings.ambientSkyColor = new Color(0.66f, 0.72f, 0.79f, 1f);
                RenderSettings.ambientEquatorColor = new Color(0.54f, 0.60f, 0.67f, 1f);
                RenderSettings.ambientGroundColor = new Color(0.36f, 0.41f, 0.47f, 1f);

                RenderSettings.fog = true;
                RenderSettings.fogMode = FogMode.ExponentialSquared;
                RenderSettings.fogColor = new Color(0.84f, 0.89f, 0.94f, 1f);
                RenderSettings.fogDensity = 0.0016f;
            }
        }

        private static void BuildPlaceholderFloorSlab(Transform parent, HQFloorMetaData floor, BorderMaterialLibrary mats)
        {
            float width = Mathf.Clamp(floor.mapXMax - floor.mapXMin, 24f, 100f);
            float depth = Mathf.Clamp(floor.mapZMax - floor.mapZMin, 24f, 100f);
            float cx = (floor.mapXMin + floor.mapXMax) * 0.5f;
            float cz = (floor.mapZMin + floor.mapZMax) * 0.5f;

            GameObject slab = GameObject.CreatePrimitive(PrimitiveType.Cube);
            slab.name = $"PlaceholderSlab_{floor.id}";
            slab.transform.SetParent(parent, false);
            slab.transform.position = new Vector3(cx, floor.spawn.y - 0.5f, cz);
            slab.transform.localScale = new Vector3(width + 4f, 1f, depth + 4f);
            slab.GetComponent<Renderer>().sharedMaterial = mats.CourtyardGround;
        }

        #endregion

        #region Shared Scene Helpers

        private static void CreateGlobalPostVolume(string name, VolumeProfile profile)
        {
            var volumeGo = new GameObject(name);
            Volume vol = volumeGo.AddComponent<Volume>();
            vol.isGlobal = true;
            vol.priority = 1f;
            vol.sharedProfile = profile;
        }

        private static GameObject InstantiateModelAsset(string assetPath, string instanceName, Transform parent)
        {
            GameObject prefab = AssetDatabase.LoadAssetAtPath<GameObject>(assetPath);
            if (prefab == null) return null;

            GameObject instance = PrefabUtility.InstantiatePrefab(prefab) as GameObject;
            if (instance == null)
            {
                instance = UnityEngine.Object.Instantiate(prefab);
            }

            instance.name = instanceName;
            instance.transform.SetParent(parent, false);
            instance.transform.localPosition = Vector3.zero;
            instance.transform.localRotation = Quaternion.identity;
            instance.transform.localScale = Vector3.one;
            return instance;
        }

        private static void ProcessImportedArchitecture(
            GameObject root,
            BorderMaterialLibrary mats,
            bool applyBorderExteriorMaterials,
            bool addColliders)
        {
            if (root == null) return;

            MeshFilter[] filters = root.GetComponentsInChildren<MeshFilter>(true);
            for (int i = 0; i < filters.Length; i++)
            {
                MeshFilter mf = filters[i];
                if (mf == null || mf.sharedMesh == null) continue;

                GameObject go = mf.gameObject;
                string lowerName = go.name.ToLowerInvariant();
                MeshRenderer mr = go.GetComponent<MeshRenderer>();

                // Detect decal-only meshes (emblem, helipad, courtground overlays) so we don't generate colliders on decals
                string firstMatLower = (mr != null && mr.sharedMaterial != null)
                    ? mr.sharedMaterial.name.ToLowerInvariant()
                    : string.Empty;
                bool isDecalMesh =
                    lowerName.Contains("emblem") ||
                    lowerName.Contains("helipad") ||
                    lowerName.Contains("decal") ||
                    firstMatLower.Contains("emblem") ||
                    firstMatLower.Contains("helipad") ||
                    firstMatLower.Contains("courtground");

                // Add MeshCollider to static solid walkable / architectural meshes
                if (addColliders &&
                    !isDecalMesh &&
                    mf.sharedMesh.vertexCount >= 3 &&
                    !lowerName.Contains("trigger") &&
                    !lowerName.Contains("portal") &&
                    !lowerName.Contains("holo") &&
                    !lowerName.Contains("beam") &&
                    !lowerName.Contains("glow") &&
                    go.GetComponent<Collider>() == null)
                {
                    bool skipTransparent = mr != null && mr.sharedMaterial != null && IsTransparentMaterial(mr.sharedMaterial);
                    if (!skipTransparent)
                    {
                        MeshCollider mc = go.AddComponent<MeshCollider>();
                        mc.sharedMesh = mf.sharedMesh;
                    }
                }

                if (mr == null) continue;

                // Preserve glTFast's native URP Lit vertex-color shader on vertex-colored meshes
                // (e.g., MikadoTerrain hills, river, and instanced city blocks) so vertex colors remain vivid.
                bool hasVertexColor = mf.sharedMesh.HasVertexAttribute(VertexAttribute.Color);

                Material[] sharedMats = mr.sharedMaterials;
                bool modified = false;

                for (int m = 0; m < sharedMats.Length; m++)
                {
                    Material mat = sharedMats[m];
                    if (mat == null) continue;

                    if (applyBorderExteriorMaterials)
                    {
                        Material matched = MatchBorderTextureMaterial(lowerName, mat.name.ToLowerInvariant(), mats);
                        if (matched != null)
                        {
                            sharedMats[m] = matched;
                            modified = true;
                            continue;
                        }
                    }

                    if (!hasVertexColor && mats.AnimeCelShader != null && mat.shader != mats.AnimeCelShader && !IsTransparentMaterial(mat) && !IsAlphaCutoutMaterial(mat))
                    {
                        sharedMats[m] = CloneAndUpgradeMaterialToCel(mat, mats.AnimeCelShader);
                        modified = true;
                    }
                }

                if (modified)
                {
                    mr.sharedMaterials = sharedMats;
                }
            }
        }

        private static Material MatchBorderTextureMaterial(string objNameLower, string matNameLower, BorderMaterialLibrary mats)
        {
            string combined = objNameLower + " " + matNameLower;

            if (combined.Contains("mat_border_emblem") || combined.Contains("emblem") || combined.Contains("border_logo") || combined.Contains("crest"))
                return mats.BorderEmblem;
            if (combined.Contains("mat_border_helipad") || combined.Contains("helipad") || combined.Contains("heli_pad"))
                return mats.Helipad;
            if (combined.Contains("mat_border_roofdeck") || combined.Contains("rooftop_deck") || combined.Contains("roof_deck") || combined.Contains("roofdeck"))
                return mats.RooftopDeck;
            // Must check courtground BEFORE courtyard so MAT_BORDER_COURTGROUND never matches CourtyardWall
            if (combined.Contains("mat_border_courtground") || combined.Contains("courtground") || combined.Contains("courtyard_ground") || combined.Contains("courtyardground"))
                return mats.CourtyardGround;
            if (combined.Contains("mat_border_courtyard") || combined.Contains("border_courtyard") || combined.Contains("courtyard_wall") || combined.Contains("courtyardwall"))
                return mats.CourtyardWall;
            if (combined.Contains("mat_border_concrete") || combined.Contains("border_concrete") || combined.Contains("concrete_cladding") || combined.Contains("concretecladding"))
                return mats.ConcreteCladding;
            if (combined.Contains("mat_trion_cyan") || combined.Contains("trion_cyan"))
                return mats.CyanTrim;

            return null;
        }

        private static void CreatePortalObject(
            Transform parent,
            string portalName,
            Vector3 worldPos,
            HQPortalKind kind,
            string targetFloorId,
            float width,
            float height,
            float depth,
            BorderMaterialLibrary mats)
        {
            var portalGo = new GameObject(portalName);
            portalGo.transform.SetParent(parent, false);
            portalGo.transform.position = worldPos;

            BoxCollider trigger = portalGo.AddComponent<BoxCollider>();
            trigger.isTrigger = true;
            trigger.center = new Vector3(0f, height * 0.5f, 0f);
            trigger.size = new Vector3(width, height, depth);

            HQPortalTrigger portal = portalGo.AddComponent<HQPortalTrigger>();
            portal.portalKind = kind;
            portal.targetFloorId = targetFloorId;
            portal.halfWidth = width * 0.5f;
            portal.interactRadius = Mathf.Max(3.2f, depth);

            // Glowing BORDER/TrionHolo energy curtain
            GameObject curtain = GameObject.CreatePrimitive(PrimitiveType.Cube);
            curtain.name = "TrionHoloCurtain";
            curtain.transform.SetParent(portalGo.transform, false);
            curtain.transform.localPosition = new Vector3(0f, height * 0.5f, 0f);
            curtain.transform.localScale = new Vector3(width - 0.5f, height - 0.2f, 0.16f);
            UnityEngine.Object.DestroyImmediate(curtain.GetComponent<Collider>());
            curtain.GetComponent<Renderer>().sharedMaterial = mats.TrionPortal;

            // Flanking tactical cyan beacons
            float halfW = width * 0.5f;
            for (int side = -1; side <= 1; side += 2)
            {
                GameObject pillar = GameObject.CreatePrimitive(PrimitiveType.Cube);
                pillar.name = side < 0 ? "PortalFrameLeft" : "PortalFrameRight";
                pillar.transform.SetParent(portalGo.transform, false);
                pillar.transform.localPosition = new Vector3(side * (halfW + 0.25f), height * 0.5f, 0f);
                pillar.transform.localScale = new Vector3(0.42f, height + 0.2f, 0.55f);
                UnityEngine.Object.DestroyImmediate(pillar.GetComponent<Collider>());
                pillar.GetComponent<Renderer>().sharedMaterial = mats.DarkFrame;

                GameObject strip = GameObject.CreatePrimitive(PrimitiveType.Cube);
                strip.name = side < 0 ? "PortalStripLeft" : "PortalStripRight";
                strip.transform.SetParent(portalGo.transform, false);
                strip.transform.localPosition = new Vector3(side * halfW, height * 0.5f, 0f);
                strip.transform.localScale = new Vector3(0.12f, height - 0.4f, 0.62f);
                UnityEngine.Object.DestroyImmediate(strip.GetComponent<Collider>());
                strip.GetComponent<Renderer>().sharedMaterial = mats.CyanTrim;
            }

            // Top lintel bar
            GameObject lintel = GameObject.CreatePrimitive(PrimitiveType.Cube);
            lintel.name = "PortalLintel";
            lintel.transform.SetParent(portalGo.transform, false);
            lintel.transform.localPosition = new Vector3(0f, height + 0.18f, 0f);
            lintel.transform.localScale = new Vector3(width + 1.0f, 0.36f, 0.65f);
            UnityEngine.Object.DestroyImmediate(lintel.GetComponent<Collider>());
            lintel.GetComponent<Renderer>().sharedMaterial = mats.DarkFrame;
        }

        private static Material CloneAndUpgradeMaterialToCel(Material source, Shader celShader)
        {
            EnsureFolderExists(GeneratedMaterialsDir);

            Color baseColor = source.HasProperty("_BaseColor") ? source.GetColor("_BaseColor")
                            : (source.HasProperty("_Color") ? source.GetColor("_Color") : Color.white);
            Texture baseMap = source.HasProperty("_BaseMap") ? source.GetTexture("_BaseMap")
                            : (source.HasProperty("_MainTex") ? source.GetTexture("_MainTex") : null);
            Color emission = source.HasProperty("_EmissionColor") ? source.GetColor("_EmissionColor") : Color.black;

            string safeBase = SanitizeAssetName(string.IsNullOrEmpty(source.name) ? "Mat" : source.name);
            string colorTag = ColorUtility.ToHtmlStringRGBA(baseColor);
            string emissTag = emission.maxColorComponent > 0.01f ? ("_E" + ColorUtility.ToHtmlStringRGB(emission)) : string.Empty;
            string texTag = baseMap != null ? ("_" + SanitizeAssetName(baseMap.name)) : string.Empty;
            string assetPath = $"{GeneratedMaterialsDir}/{safeBase}_{colorTag}{emissTag}{texTag}_Cel.mat";

            Material existing = AssetDatabase.LoadAssetAtPath<Material>(assetPath);
            if (existing != null)
            {
                if (existing.shader != celShader)
                {
                    UpgradeMaterialInPlaceToCel(existing, celShader);
                    EditorUtility.SetDirty(existing);
                }
                return existing;
            }

            var copy = new Material(source);
            copy.name = Path.GetFileNameWithoutExtension(assetPath);
            UpgradeMaterialInPlaceToCel(copy, celShader);
            AssetDatabase.CreateAsset(copy, assetPath);
            EditorUtility.SetDirty(copy);
            return copy;
        }

        private static string SanitizeAssetName(string raw)
        {
            if (string.IsNullOrEmpty(raw)) return "Mat";
            char[] chars = raw.ToCharArray();
            var sb = new System.Text.StringBuilder(chars.Length);
            for (int i = 0; i < chars.Length && sb.Length < 40; i++)
            {
                char c = chars[i];
                if (char.IsLetterOrDigit(c) || c == '_' || c == '-')
                    sb.Append(c);
                else
                    sb.Append('_');
            }
            return sb.Length > 0 ? sb.ToString() : "Mat";
        }

        private static void UpgradeMaterialInPlaceToCel(Material mat, Shader celShader)
        {
            Texture baseMap = mat.HasProperty("_BaseMap") ? mat.GetTexture("_BaseMap")
                            : (mat.HasProperty("_MainTex") ? mat.GetTexture("_MainTex") : null);
            Vector2 scale = mat.HasProperty("_BaseMap") ? mat.GetTextureScale("_BaseMap")
                          : (mat.HasProperty("_MainTex") ? mat.GetTextureScale("_MainTex") : Vector2.one);
            Vector2 offset = mat.HasProperty("_BaseMap") ? mat.GetTextureOffset("_BaseMap")
                           : (mat.HasProperty("_MainTex") ? mat.GetTextureOffset("_MainTex") : Vector2.zero);

            Color baseColor = mat.HasProperty("_BaseColor") ? mat.GetColor("_BaseColor")
                            : (mat.HasProperty("_Color") ? mat.GetColor("_Color") : Color.white);
            Texture bumpMap = mat.HasProperty("_BumpMap") ? mat.GetTexture("_BumpMap") : null;
            float smoothness = mat.HasProperty("_Smoothness") ? mat.GetFloat("_Smoothness") : 0.32f;
            float metallic = mat.HasProperty("_Metallic") ? mat.GetFloat("_Metallic") : 0.0f;
            Color emission = mat.HasProperty("_EmissionColor") ? mat.GetColor("_EmissionColor") : Color.black;

            mat.shader = celShader;

            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", baseColor);
            if (mat.HasProperty("_BaseMap") && baseMap != null)
            {
                mat.SetTexture("_BaseMap", baseMap);
                mat.SetTextureScale("_BaseMap", scale);
                mat.SetTextureOffset("_BaseMap", offset);
            }
            if (mat.HasProperty("_BumpMap") && bumpMap != null) mat.SetTexture("_BumpMap", bumpMap);
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", smoothness);
            if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", metallic);
            if (mat.HasProperty("_EmissionColor")) mat.SetColor("_EmissionColor", emission);
        }

        private static bool IsTransparentMaterial(Material mat)
        {
            if (mat == null) return false;
            if (mat.renderQueue >= (int)RenderQueue.Transparent) return true;
            if (mat.HasProperty("_Surface") && mat.GetFloat("_Surface") > 0.5f) return true;
            if (mat.shader != null && mat.shader.name.IndexOf("Holo", StringComparison.OrdinalIgnoreCase) >= 0) return true;
            string tag = mat.GetTag("RenderType", false, "");
            return string.Equals(tag, "Transparent", StringComparison.OrdinalIgnoreCase);
        }

        private static bool IsAlphaCutoutMaterial(Material mat)
        {
            if (mat == null) return false;
            if (mat.HasProperty("_AlphaClip") && mat.GetFloat("_AlphaClip") > 0.5f) return true;
            string tag = mat.GetTag("RenderType", false, "");
            return string.Equals(tag, "TransparentCutout", StringComparison.OrdinalIgnoreCase);
        }

        private static void RegisterBuildSettingsScenes(List<string> scenePaths)
        {
            var list = new List<EditorBuildSettingsScene>(scenePaths.Count);
            for (int i = 0; i < scenePaths.Count; i++)
            {
                if (!string.IsNullOrEmpty(scenePaths[i]) && File.Exists(scenePaths[i]))
                {
                    list.Add(new EditorBuildSettingsScene(scenePaths[i], true));
                }
            }
            EditorBuildSettings.scenes = list.ToArray();
        }

        private static HQManifestRoot LoadManifestForEditor()
        {
            string directJsonPath = Path.Combine(Application.dataPath, "Resources", "Data", "hq_manifest.json");
            if (File.Exists(directJsonPath))
            {
                try
                {
                    string json = File.ReadAllText(directJsonPath);
                    HQManifestRoot parsed = JsonUtility.FromJson<HQManifestRoot>(json);
                    if (parsed != null && parsed.floors != null && parsed.floors.Count > 0)
                    {
                        return parsed;
                    }
                }
                catch (Exception ex)
                {
                    Debug.LogWarning($"[BORDER] Failed to parse {directJsonPath}: {ex.Message}");
                }
            }

            return HQManifestRoot.Load();
        }

        private static void ConfigureWebGLMemorySafely()
        {
            Type webglType = typeof(PlayerSettings.WebGL);
            PropertyInfo initialMem = webglType.GetProperty("initialMemorySize", BindingFlags.Public | BindingFlags.Static);
            if (initialMem != null && initialMem.CanWrite)
            {
                initialMem.SetValue(null, 64);
            }
            PropertyInfo maxMem = webglType.GetProperty("maximumMemorySize", BindingFlags.Public | BindingFlags.Static);
            if (maxMem != null && maxMem.CanWrite)
            {
                maxMem.SetValue(null, 2048);
            }
        }

        private static void EnsureFolderExists(string assetFolderPath)
        {
            if (AssetDatabase.IsValidFolder(assetFolderPath)) return;
            string[] parts = assetFolderPath.Split('/');
            string current = parts[0];
            for (int i = 1; i < parts.Length; i++)
            {
                string next = current + "/" + parts[i];
                if (!AssetDatabase.IsValidFolder(next))
                {
                    AssetDatabase.CreateFolder(current, parts[i]);
                }
                current = next;
            }
        }

        private static void SetObjectReference(UnityEngine.Object target, string propertyName, UnityEngine.Object value)
        {
            if (target == null || value == null) return;
            var so = new SerializedObject(target);
            SerializedProperty prop = so.FindProperty(propertyName);
            if (prop != null)
            {
                prop.objectReferenceValue = value;
                so.ApplyModifiedPropertiesWithoutUndo();
            }
        }

        private static void SetBoolProperty(UnityEngine.Object target, string propertyName, bool value)
        {
            if (target == null) return;
            var so = new SerializedObject(target);
            SerializedProperty prop = so.FindProperty(propertyName);
            if (prop != null)
            {
                prop.boolValue = value;
                so.ApplyModifiedPropertiesWithoutUndo();
            }
        }

        private static Type FindTypeByFullName(string fullName)
        {
            Assembly[] assemblies = AppDomain.CurrentDomain.GetAssemblies();
            for (int i = 0; i < assemblies.Length; i++)
            {
                Type t = assemblies[i].GetType(fullName, false);
                if (t != null) return t;
            }
            return null;
        }

        #endregion
    }
}
#endif
