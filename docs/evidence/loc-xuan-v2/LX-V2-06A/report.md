# LX-V2-06A — Product 3D Redesign: Luxury Gift Hampers & 12 Specialties (4 Editions) (v2.3.0)

- **ID / prompt version**: `LX-V2-06A` (P0) / `2.3.0`
- **Status**: `PASS` (technical + Asset Quality Gate + all 4 editions 6/8/10/12 visual inspection verified; owner aesthetic review & real-product photography approval remain separate)
- **Base SHA**: `c30da9c9cd44d0230205bb0721dd74f69a858fb7`
- **Skills read & applied**:
  - `.agents/skills/blender-core/SKILL.md`
  - `.agents/skills/blender-pbr-materials/SKILL.md`
  - `.agents/skills/blender-export-pipelines/SKILL.md`
  - `.agents/skills/blender-asset-qa/SKILL.md`
  - `.agents/skills/threejs-product-viewer/SKILL.md`
  - `.agents/skills/threejs-lighting/SKILL.md`
- **Tools & Scripts Used**:
  - Blender `5.3.0` CLI (`CYCLES` CPU + OpenImageDenoise), Pillow `12.1.1`
  - `scripts/blender/build_gift_boxes.py` (1 targeted QA polish pass fixing hinge opening direction `-98°`, linear color conversion on deep crimson/jade/amber/ebony lacquers, open-top visibility on ginger gift tray, lid roof clearance to eliminate z-fighting, and full handle framing)
  - Guarded legacy `scripts/generate-3d-models.mjs` so it never overwrites Blender production GLBs unless explicitly passed `--force-legacy`.
  - Updated `asset/models/manifest.json` with canonical node contracts (`BoxLidHinge`, `JadeConicalCharm`, `InnerGifts`, `Specialty__<id>`).
- **Produced Production Assets (License: Project-Original / Illustrative Design Models Created Locally in Blender 5.3)**:

| Edition | Catalog Price | Item Count | Tray Grid | Reference Size | GLB Path & Size | Mesh (Verts / Tris) | Opened Studio WebP |
|---|---:|---:|---|---|---|---|---|
| **Sơn Son Hồng Phúc** (`son-son`) | 1.850.000đ | 6 | 3 × 2 | 36 × 28 × 12 cm | `asset/models/gift-box-son-son.glb` (`1,224,036 B`, `sha256:9A16E8D7096F8A8E`) | 5,036 / 9,086 | `opened-son-son.webp` (`50,256 B`, `sha256:0596AAC85C45CD85`) |
| **Ngọc Bích An Khang** (`ngoc-bich`) | 2.250.000đ | 8 | 4 × 2 | 38 × 30 × 13 cm | `asset/models/gift-box-ngoc-bich.glb` (`1,235,832 B`, `sha256:288B1106480AF3A6`) | 5,136 / 9,278 | `opened-ngoc-bich.webp` (`47,490 B`, `sha256:6082E2F3A2D3C95C`) |
| **Hoàng Kim Thịnh Vượng** (`hoang-kim`) | 2.850.000đ | 10 | 5 × 2 | 40 × 31 × 13 cm | `asset/models/gift-box-hoang-kim.glb` (`1,307,784 B`, `sha256:0AA8CB1CE265D72F`) | 5,846 / 10,546 | `opened-hoang-kim.webp` (`49,070 B`, `sha256:65E2CC98FDBF41E8`) |
| **Trầm Hương Phú Quý** (`tram-huong`) | 3.650.000đ | 12 | 4 × 3 | 44 × 34 × 14 cm | `asset/models/gift-box-tram-huong.glb` (`1,269,680 B`, `sha256:D9E7826C3B6278B9`) | 6,058 / 10,934 | `opened-tram-huong.webp` (`43,976 B`, `sha256:CCE65D1B0F9799C3`) |

- **Craftsmanship & Packaging Fidelity (Zero V1 Primitives)**:
  - Hollow beveled lacquer-and-woven-bamboo outer casing with baked procedural herringbone rattan-weave Albedo/Normal/Roughness textures, brass corner guards, curved cast-brass top carry handle, front clasp, pleated crimson brocade bow, and gravity-hinged jade/gold medallion charm + tassel (`JadeConicalCharm`).
  - Recessed inner lid lined with champagne silk-brocade and embossed Đông Sơn sun-star medallion (zero blown-out specular hotspot).
  - Compartmentalized velvet tray sized per edition with 12 distinct specialty vessel types matching `src/services/catalogData.ts` IDs: cylindrical lacquered lotus-tea tin (`tra-sen-tay-ho`), faceted glass honey jar with linen cover & brass twine (`mat-ong-bac-ha`), glass apricot jar (`mo-rung-duong-phen`), green lacquer cốm canister (`com-moc-vong`), ceramic lotus-seed jar (`hat-sen-tinh-tam`), open-window crystalized ginger tray (`mut-gung-kim-long`), slatted wooden persimmon crate (`hong-treo-gio-da-lat`), wrapped sesame-candy box (`me-xung-hue`), red-ribbon cashew tin (`hat-dieu-binh-phuoc`), green ribbon young-coconut box (`mut-dua-non-ben-tre`), dark espresso coffee canister (`ca-phe-cau-dat`), and lacquer kumquat-preserve jar (`mut-tac-hoa-hong`).
- **Honest Visual Representation**:
  - Physical studio photographs of finished commercial hampers were not provided in the repo (`D asset/raw.zip` contains raw concept artwork only). All Blender 3D models and opened WebP renders are explicitly labeled in UI copy and `ASSET_MANIFEST` as **"Mô hình minh họa thiết kế"** (`illustrative-design-render`), never claiming to be real product photography.
- **Visual QA Evidence**:
  - `.staging/lx-v2/product/render_son-son_open.png`, `render_ngoc-bich_open.png`, `render_hoang-kim_open.png`, `render_tram-huong_open.png`, plus live WebGL Chapter 04 captures in `.staging/lx-v2/v2-qa-final/`.
- **Next ID**: `LX-V2-06`
