import base64
import os
from playwright.sync_api import sync_playwright

REPO = "/home/antigravity/youhong2006/world-trigger"
OUT = os.path.join(REPO, "unity", "Assets", "Textures", "BORDER")
os.makedirs(OUT, exist_ok=True)

# Read the pure canvas drawing functions from src/hq-exterior-details.js and render real PNGs in Chromium!
with open(os.path.join(REPO, "src", "hq-exterior-details.js"), "r", encoding="utf-8") as f:
    src = f.read()

# Strip ESM import/export & keep only the texture generator helpers up to createInstanceCollector
cutoff = src.index("export function createInstanceCollector")
pure_js = src[:cutoff]
pure_js = pure_js.replace("import * as THREE from 'three';", "")
pure_js = pure_js.replace("export function ", "function ")
# Replace makeCanvasTexture to return the raw HTMLCanvasElement directly!
stub = """
function makeCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  return canvas;
}
"""
fn_start = pure_js.index("function makeCanvasTexture")
fn_end = pure_js.index("/**", fn_start)
pure_js = stub + pure_js[fn_end:]

html = f"""<!doctype html><html><body><script>
{pure_js}
window.renderAll = () => ({{
  BorderEmblem: makeOfficialBorderEmblemTexture().toDataURL('image/png'),
  ConcreteCladding: makeConcreteCladdingTexture().toDataURL('image/png'),
  CourtyardWall: makeCourtyardWallTexture().toDataURL('image/png'),
  RooftopDeck: makeRooftopDeckTexture().toDataURL('image/png'),
  Helipad: makeExteriorHelipadTexture('BORDER HQ · HELIPAD').toDataURL('image/png'),
  CourtyardGround: makeCourtyardGroundTexture().toDataURL('image/png'),
}});
</script></body></html>"""

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    page = browser.new_page()
    page.set_content(html)
    data = page.evaluate("() => window.renderAll()")
    for name, url in data.items():
        b64 = url.split(",", 1)[1]
        out_path = os.path.join(OUT, f"{name}.png")
        with open(out_path, "wb") as out_f:
            out_f.write(base64.b64decode(b64))
        print(f"  -> unity/Assets/Textures/BORDER/{name}.png ({os.path.getsize(out_path) / 1024:.1f} KB)")
    browser.close()
