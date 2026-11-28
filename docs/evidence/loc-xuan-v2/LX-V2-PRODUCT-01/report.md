# LX-V2-PRODUCT-01 — High-Craft 3D Gift Hamper Production Report (v2.6.0)

- **Pipeline**: Blender `5.3.0` Cycles (`AgX - Medium High Contrast`) + `scripts/blender/build_gift_boxes.py` + `scripts/blender/pack_product_webp_assets.mjs`
- **Notice / Representation**: *Mô hình minh họa thiết kế* (Illustrative design visualization models matching exact catalog dimensions & `6/8/10/12` regional specialty counts; zero fabricated brands, certifications, or unverified specs).
- **Compact WebP Evidence Boards (`< 800 KB`)**:
  - [sheet-pilot-son-son.webp](./sheet-pilot-son-son.webp) (`144 KB`) — Sơn Son Hồng Phúc Pilot Gate (`0% / 50% / 100%` + 3 Macro Close-ups + Top-Down + Preserved Reference Art)
  - [sheet-all-4-editions-closed-open.webp](./sheet-all-4-editions-closed-open.webp) (`112 KB`) — All 4 Editions Same-Model Closed (`0%`) vs Open (`100%`)
  - [manifest_product01.json](./manifest_product01.json) — Complete node pivots, camera arcs, QA pass flags, byte counts & SHA-256 hashes.

---

## 1. Pilot-First Gate (`Sơn Son Hồng Phúc`) & Resolved Stage A Visual Defects

1. **White Grazing Sheen Washout Eliminated**: Replaced default white `KHR_materials_sheen` (`[1,1,1]`) with deep color-tinted low sheen (`0.08–0.14`) + micro-nap velvet normal map — restoring museum-grade deep burgundy/emerald velvet, rich crimson satin sash with brushed-gold piping, and deep crimson-gold brocade bow in BOTH Cycles and Three.js.
2. **Real-Time WebGL Bottleneck Removed**: Replaced `KHR_materials_transmission` (`0.88`) on `M_Spec_ClearGlass` (which forced a hidden second full-scene transmission render pass in Three.js every frame) with crystal-clear high-coat alpha glass (`alpha=0.14`, `coat=1.0`, `roughness=0.03`) exposing glowing amber honey & golden lotus seeds cleanly.
3. **Geometry & Craft Upgrades**:
   - Fine `22`-cell traditional Vietnamese twill rattan weave (`512px` albedo/normal/roughness).
   - True solid manifold double-lobed pleated brocade bow (`SilkBowRibbon`, `0` non-manifold edges) with draping swallowtail tails & wrapped silk knot.
   - Twist-free parametric golden torus bezel + continuous smooth inlaid golden nón-lá mountain arcs on domed translucent emerald jade (`Sơn Son`) and 12-ray engraved antique bronze Đông Sơn sun-star medallion (`Ngọc Bích`, `Hoàng Kim`, `Trầm Hương`).
   - Articulated two-part brass clasp (`BrassClaspLatch` pivoted independently for `0.00 → 0.18` unlatching), twin rear brass barrel hinges (`BoxLidHinge`), sculpted 5-petal golden apricot blossom pins (`Sơn Son`), and braided gold inner border (`Ngọc Bích`, `Hoàng Kim`, `Trầm Hương`).
   - Grounded tassel calibration (`worldMinZ = 0.000` across all 4 editions — zero plinth clipping!).
4. **Same-Model, Same-Camera, Same-Lighting Asset Continuity**:
   - All 4 editions render `studio-closed-{id}.webp` (`0%`), `unbox-strip-{id}.webp` (`12`-frame `4×3` continuous hinge sequence `0% → 100%`, `182–222 KB`), `opened-{id}.webp` (`100%`), and live interactive `gift-box-{id}.glb` from the **exact same model, camera arc, lighting, and `Z=0` base anchor**.
   - Original high-craft closed concept artworks (`edition-*.webp`) remain **100% preserved untouched** in `asset/seasonal/spring-2027/product/` with identical SHA-256 hashes.

---

## 2. All 4 Editions — Automated `blender-asset-qa` & Asset Manifest Summary

| Edition (`catalogData.ts`) | Dims / Tray / Items | QA Gate (`minZ`, Clips, Non-Manifold) | Old GLB | **New WebP-GLB** | Studio Closed / Open | 12-Frame Strip |
|---|---|---|---:|---:|---:|---:|
| **Sơn Son Hồng Phúc** (`son-son`) | `36×28×12 cm` · `3×2` · **6 món** | `PASS` (`0.0`, `0`, `0`) · `14,926 tris` | `1,224 KB` | **`632 KB`** (`-48%`) | `60 KB` / `57 KB` | `219 KB` |
| **Ngọc Bích An Khang** (`ngoc-bich`) | `38×30×13 cm` · `4×2` · **8 món** | `PASS` (`0.0`, `0`, `0`) · `14,802 tris` | `1,236 KB` | **`643 KB`** (`-48%`) | `57 KB` / `52 KB` | `204 KB` |
| **Hoàng Kim Thịnh Vượng** (`hoang-kim`) | `40×31×13 cm` · `5×2` · **10 món** | `PASS` (`0.0`, `0`, `0`) · `16,126 tris` | `1,308 KB` | **`697 KB`** (`-47%`) | `64 KB` / `56 KB` | `222 KB` |
| **Trầm Hương Phú Quý** (`tram-huong`) | `44×34×14 cm` · `4×3` · **12 món** | `PASS` (`0.0`, `0`, `0`) · `16,514 tris` | `1,270 KB` | **`692 KB`** (`-46%`) | `53 KB` / `48 KB` | `182 KB` |

- **Preserved Concept Artworks (Unchanged SHA-256)**:
  - `edition-son-son.webp` (`fe002cd8...`), `edition-ngoc-bich.webp` (`83054ca1...`), `edition-hoang-kim.webp` (`2df72ce3...`), `edition-tram-huong.webp` (`699b115b...`).
