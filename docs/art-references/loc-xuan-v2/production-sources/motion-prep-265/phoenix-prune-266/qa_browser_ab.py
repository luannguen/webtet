#!/usr/bin/env python3
"""ART-07B prep-only A/B. Requires running repo Vite, playwright and Pillow.
No publish, no deployment. Run from repository root; output must be new.
"""
import argparse
import json
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

LAB = "/docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/index.html"
VARIANTS = ("textured266", "pruned266")
VIEWPORTS = {"desktop": (1440, 900), "mobile_emulated": (390, 844)}
TIMES = (0, 0.65, 1.45, 1.5, 2, 4.5, 8, 10.5)
CASES = [(v, a, t) for v, a in (("close", "side"), ("close", "underside"),
          ("close", "rear"), ("close", "talons"), ("roof", "side")) for t in TIMES]

def diff_png(a, b):
    with Image.open(a) as left, Image.open(b) as right:
        if left.size != right.size:
            raise ValueError("image size mismatch")
        d = ImageChops.difference(left.convert("RGB"), right.convert("RGB"))
        r, g, b = d.split()
        maximum = ImageChops.lighter(ImageChops.lighter(r, g), b)
        hist = maximum.histogram()
        n = left.width * left.height
        return {"pixels": n, "changed": n - hist[0],
                "maxChannelDelta": max(i for i, count in enumerate(hist) if count),
                "meanMaxChannelDelta": sum(i * count for i, count in enumerate(hist)) / n}

def configure(page, view, angle, t, mobile):
    page.evaluate("""([view, angle, t, mobile]) => {
        const set = (id, value) => {
            const el = document.getElementById(id);
            if (el.type === 'checkbox') el.checked = value;
            else el.value = String(value);
            el.dispatchEvent(new Event(id === 'time' ? 'input' : 'change', {bubbles:true}));
        };
        set('reduce', false); set('mobile', mobile);
        set('camera', 'camera-center'); set('combined', true);
        set('effects', true); set('cloudMode', 'prep265');
        set('view', view); set('closeAngle', angle); set('time', t);
    }""", [view, angle, t, mobile])
    page.wait_for_function("t => window.__LAB_QA__?.ready && Math.abs(window.__LAB_QA__.t-t)<0.00001", arg=t)
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")

def capture(browser, base_url, out, label, size, variant):
    mobile = label == "mobile_emulated"
    context = browser.new_context(viewport={"width": size[0], "height": size[1]},
                                  device_scale_factor=1, is_mobile=mobile,
                                  has_touch=mobile, reduced_motion="no-preference")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append("page: " + str(e)))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.on("requestfailed", lambda r: errors.append("request: " + r.url + " " + str(r.failure)))
    page.on("response", lambda r: errors.append("HTTP " + str(r.status) + ": " + r.url) if r.status >= 400 else None)
    files = {}
    try:
        page.goto(base_url + LAB + "?" + urlencode({"phoenix": variant}), wait_until="load")
        page.wait_for_function("() => window.__LAB_QA__?.ready || document.getElementById('status')?.textContent.startsWith('ERROR:')", timeout=90000)
        state = page.evaluate("window.__LAB_QA__")
        if not state or state.get("phoenixVariant") != variant:
            raise RuntimeError("lab variant did not load: " + page.locator("#status").inner_text())
        if state.get("material") != "embedded" or state.get("assetLoadMs") is None:
            raise RuntimeError("embedded PBR path not active")
        for view, angle, t in CASES:
            configure(page, view, angle, t, mobile)
            key = f"{view}_{angle}_{t:05.2f}"
            path = out / f"{label}_{variant}_{key}.png"
            # Stage includes the canvas + FX, not the controls or variant label.
            page.locator("#stage").screenshot(path=str(path), animations="disabled")
            qa = page.evaluate("window.__LAB_QA__")
            if qa["view"] != view or qa["closeAngle"] != angle or qa["phoenixVariant"] != variant:
                raise RuntimeError("wrong frame state")
            files[key] = {"path": path.name, "qa": qa}
        return {"assetLoadMs": state["assetLoadMs"], "frames": files, "errors": errors}
    finally:
        context.close()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:5173")
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--chromium", help="optional installed Chromium executable")
    args = parser.parse_args()
    u = urlsplit(args.base_url)
    if u.scheme != "http" or u.hostname not in ("127.0.0.1", "localhost") or u.path not in ("", "/") or u.query or u.fragment or u.username or u.password:
        parser.error("local Vite URL only")
    args.out.mkdir(parents=True, exist_ok=False)
    report = {"checkpoint": "ART-07B", "sourceComplete": False, "gate": "HOLD",
              "status": "NOT_RUN", "browser": None, "viewports": {},
              "scope": "Chromium desktop and emulated mobile; not physical mobile, not art approval",
              "assetTiming": "single loadAsync per context, includes fetch/decode; not a performance benchmark"}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=args.chromium)
            try:
                report["browser"] = browser.version
                for label, size in VIEWPORTS.items():
                    pair = {}
                    report["viewports"][label] = pair
                    for variant in VARIANTS:
                        pair[variant] = capture(browser, args.base_url.rstrip("/"), args.out, label, size, variant)
                    diffs = {}
                    pair["diffs"] = diffs
                    for key, left in pair[VARIANTS[0]]["frames"].items():
                        right = pair[VARIANTS[1]]["frames"][key]
                        metrics = diff_png(args.out / left["path"], args.out / right["path"])
                        comparable = ("t", "view", "closeAngle", "camera", "width", "height",
                                      "phoenixClipTime", "phoenixRootModel", "drawCalls", "triangles")
                        metrics["sameSceneState"] = all(left["qa"][k] == right["qa"][k] for k in comparable)
                        diffs[key] = metrics
            finally:
                browser.close()
        pairs = report["viewports"].values()
        clean = all(not pair[v]["errors"] for pair in pairs for v in VARIANTS)
        exact = all(m["changed"] == 0 and m["sameSceneState"] for pair in pairs for m in pair["diffs"].values())
        report["status"] = "AB_EXACT_PASS_VISUAL_HOLD" if clean and exact else "AB_DIFF_OR_BROWSER_ERROR_HOLD"
    except Exception as e:
        report["status"] = "AB_EXECUTION_ERROR_HOLD"
        report["error"] = repr(e)
    finally:
        (args.out / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(report["status"])
    return 0 if report["status"] == "AB_EXACT_PASS_VISUAL_HOLD" else 1

if __name__ == "__main__":
    raise SystemExit(main())
