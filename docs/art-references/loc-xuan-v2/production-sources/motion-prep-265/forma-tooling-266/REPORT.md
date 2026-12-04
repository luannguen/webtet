# LX-FORMA-01 — Báo Cáo Tích Hợp & Kiểm Thử Công Cụ 3D Ngoại Tuyến Forma

- **Task ID**: `LX-FORMA-01`
- **Ngày thực hiện**: `2026-12-04`
- **Repository dự án**: `https://github.com/luannguen/webtet`
- **Nhánh làm việc**: `prep/265-visual-verified` (Baseline HEAD: `26c4f3a97d5117633328fcd140c67ddd68cbe167`)
- **Đề xuất quyết định**: **`ADOPT_OFFLINE_TOOLING`** *(giới hạn nghiêm ngặt trong phạm vi hình học tĩnh, collision fixture và kiểm định static QA ngoại tuyến)*
- **Trạng thái cổng kiểm soát (Immutable Gates)**:
  - `SOURCE_COMPLETE=false`
  - `ART_COMPLETE=false`
  - `PRODUCTION_READY=false`
  - `EXECUTION=HOLD`

---

## 1. Phiên Bản Forma, Supply-Chain & Cài Đặt (Phase 1)

### 1.1 Nguồn Upstream & Giấy Phép
- **Upstream Repository**: `https://github.com/wrong-nebula/forma`
- **Phiên bản khai báo (`Cargo.toml` / `package.json`)**: `v0.4.4`
- **Commit SHA cố định (pinned)**: `f5cb42d815fbd62818d0bb5935a55d00fd4b772e`
  - *Ghi chú đối chiếu*: Tag `v0.4.4` trên remote trỏ tới commit `2634f25098eb0bb8e44aa1da95f8e48b66496e2b` (trước PR #109 bổ sung Layer A `forma lint`, `--critique`, và `def` macros). Nhánh chính tại `f5cb42d8` vẫn mang version `0.4.4` nhưng đầy đủ tính năng `lint`; đã cố định theo exact commit SHA.
- **Giấy phép (License)**: `GPL-3.0-or-later` (`LICENSE` đã kiểm tra trực tiếp).
- **Kiểm tra phụ thuộc & Build Scripts**:
  - `Cargo.lock`: Chỉ gồm **14 crate bên ngoài** (`half`, `libm`, `png`, `flate2`, `miniz_oxide`, `crc32fast`, `adler2`, `fdeflate`, `simd-adler32`, `bitflags`, `cfg-if`, `wasm-bindgen`, v.v.); **0 file `build.rs`** (không có arbitrary build script thực thi trong lúc biên dịch).
  - `package.json` của `forma-3d`: `"dependencies": {}` (không kéo runtime dependency bên thứ ba).
- **Ranh giới phân phối & bảo mật**:
  - Toàn bộ source upstream, portable Rust toolchain, crate vendor, binary `forma.exe`/`forma-mcp.exe`, và gói npm cố định được cô lập hoàn toàn trong sibling workspace ngoài repository dự án (`F:\code duan\forma-tooling-ws\`).
  - Không vendor, link hay bundle mã nguồn Forma vào runtime `webtet`. Không thay đổi `package.json`, `src/`, `animation/`, `asset/`. Không cấp production credentials và không cần GPU.

### 1.2 Kết Quả Cài Đặt Native CLI, WASM & Local Stdio MCP
- **Môi trường**: Windows x86_64, portable `rustc 1.100.1 (20ddd0171 2026-11-25) x86_64-pc-windows-msvc` + Visual Studio 2019 MSVC linker, vendored offline crates đã xác minh SHA-256 100% theo `Cargo.lock`.
- **Native Rust CLI (`cargo build --release --locked --offline`)**: **PASS**
  - `forma.exe`: `2,623,488` bytes — SHA-256 `b15ce406e0af8c1c69aab08ca68a993c7179e7145c33837e2f4837028330f923` *(không commit)*
  - `forma-mcp.exe`: `2,700,288` bytes — SHA-256 `54516573e5ac9668cd64d1926e7732efaaf26ff39d5b482d852e222026013428` *(không commit)*
  - Hỗ trợ đầy đủ `--strict`, `eval`, `lint`, `export`, `render` (4-view PNG/SVG CPU rasterizer), `load("*.glb")`.
- **Fallback npm/WASM cố định**: **VERIFIED (SECONDARY)**
  - `forma-3d@0.4.4` cài cô lập tại `F:\code duan\forma-tooling-ws\npm-pinned`:
    - npm integrity: `sha512-Z255kLMtvDoDUHlQnFrJuqhr0kQjpT5X6bWG9Lf/RbB72nWEL1jnlcehKLijW8lLwer8ji+UEmvMXxwyAGJqlQ==`
    - npm `forma.wasm`: `806,458` bytes — SHA-256 `23c322d87e1883920bd03116507a3695eed13efe6a478f6f3372c5778a9b7347` (tương ứng tag `2634f250`, chưa có PR #109 `lint`).
    - Repo prebuilt `wasm/forma.wasm` tại `f5cb42d8`: `1,002,345` bytes — SHA-256 `7dece9cf925a7bedf5a98f48c5b5afca0a5a768a53af1085748f44ccdd425766`.
  - Lưu ý: `forma-wasm` khóa filesystem import (`scene.allow_fs_import = false`), nên `load("*.glb")` chỉ hoạt động với native `forma.exe`.
- **Local Stdio MCP (`forma-mcp.exe`)**: **VERIFIED (OPTIONAL)**
  - Handshake JSON-RPC 2.0 qua stdio thành công: `initialize` → `tools/list` (`eval`, `inspect`, `tx`, `export`) → `eval` → `inspect(lint=true)` trả về `OK lint: 0 findings`.
  - Không thay đổi global settings của Antigravity; cung cấp mẫu cấu hình cục bộ tùy chọn tại `mcp-config.local.example.json`. Mặc định quy trình chạy qua CLI adapter (`scripts/forma-adapter.mjs`).

---

## 2. Ma Trận Kiểm Thử Năng Lực Thực Tế — 12 Hạng Mục (Phase 2)

Toàn bộ 12 hạng mục được chạy tự động qua `scripts/run-capability-suite.mjs` trên 6 file nguồn `.forma` thực tế, kiểm chứng độc lập bằng `scripts/glb-inspector.mjs` + Three.js `0.172.0` (`GLTFLoader`) + phân tích PNG header. Chi tiết máy đọc được lưu tại `evidence/capability-matrix.json`.

**Tổng hợp**: **`11 PASS` · `1 PARTIAL` · `0 FAIL`**

| # | Năng lực | Trạng thái | Kết quả đo thực tế & kiểm chứng độc lập |
|---|---|---|---|
| 1 | Primitive generation | **PASS** | `sources/capability-01-primitives.forma` sinh 5 mesh (`box`, `cylinder`, `sphere`, `cone`, `torus`), `1,496` tam giác trong `48.85 ms`; watertight; Three.js tải thành công 5 mesh. |
| 2 | Boolean operations | **PASS** | `sources/capability-02-booleans.forma` (CSG union/difference lỗ khoan trên mặt bích) chạy `68.05 ms`; thể tích đo độc lập `2.57571101` khớp giải tích `2.57571097` (sai số `3.71e-8`). |
| 3 | Bevel & subdivision | **PASS** | `sources/capability-03-bevel-subsurf.forma`: `bevel` + `subdivide` chạy `61.29 ms`, 2 mesh, `1,276` tam giác, watertight, đầy đủ `POSITION`/`NORMAL`/`TEXCOORD_0`. |
| 4 | Mesh topology validation | **PASS** | `forma` báo `genus = 5`; kiểm tra độc lập bằng `glb-inspector.mjs` xác nhận Euler $\chi = V - E + F = -8$ (khớp $2 - 2g = -8$), `boundaryEdges = 0`, `nonManifoldEdges = 0`, `flippedEdges = 0`. |
| 5 | Clearance query | **PASS** | `sources/capability-05-06-queries.forma`: khoảng cách `35 mm` và `50 mm` khớp tuyệt đối `0.00 mm` sai số; xuất GLB chuyển đơn vị mét chính xác (`0.235 m` span X). |
| 6 | Section query | **PASS** | Mặt cắt flange trả `6` loops, diện tích `6.4393` (sai số `2.26e-5` so với giải tích); mặt cắt khối hộp mm trả `10,000 mm²` chính xác tuyệt đối. |
| 7 | Geometry lint | **PASS** | Mô hình sạch cho `0` findings; `sources/capability-07-lint-contact.forma` phát hiện đúng `PART_INTERSECTION` (`base<->clash`, `kind: Intersecting`, `min_distance: 0`). |
| 8 | GLB export | **PASS** | Chuyển hệ tọa độ Z-up → glTF Y-up chuẩn, chuẩn hóa đơn vị mét, `0` non-unit normals, Three.js `0.172.0` `GLTFLoader` nạp sạch (`676` tris, `1` scene). |
| 9 | PNG rendering | **PASS** | CPU rasterizer không cần GPU: `512x512` 4-view (`21,916` bytes, `evidence/capability-smoke-quad.png`) và `384x384` iso (`25,104` bytes, `50.37 ms`) hợp lệ chuẩn PNG RGB 8-bit. |
| 10 | Mesh optimization | **PASS** | `sources/capability-10-11-opt-uv-pbr.forma`: QEM `decimate(0.35)` nén `16,384 -> 5,734` tam giác (tỷ lệ thực `0.350`); voxel `remesh` tạo `1,252` tam giác watertight (`evidence/capability-opt-uv-quad.png`). |
| 11 | PBR material & UV | **PARTIAL** | **Hỗ trợ**: `baseColorFactor`, `metallicFactor`, `roughnessFactor`, LSCM `unwrap()` (`TEXCOORD_0` chuẩn `[0, 1]`), triplanar fallback, smooth/flat normals. **Không hỗ trợ**: image texture maps (`baseColorTexture`/`normalTexture`/ORM), `alphaMode MASK/BLEND`, UV2 lightmap, vertex colors. |
| 12 | Reproducible procedural generation | **PASS** | Cùng nền tảng (Native=Native và WASM=WASM) cho kết quả **trùng khớp 100% từng byte** (`72377bcb...` và `5e9c9b0b...`). Giữa Native MSVC x64 và prebuilt WASM khác byte do rounding chéo ISA nhưng trùng khớp tuyệt đối số tam giác (`676`) và thể tích (`2.57571101`, sai số `<1e-6`). |

---

## 3. Ứng Dụng Thực Tế Trên Dự Án Lộc Xuân (Phase 3)

### 3A. Đình Làng — Ứng Viên Mái Đình Độc Lập (`pavilion-roof-candidate.glb`)
- **Nguồn tái tạo**: `scripts/build-pavilion-roof.mjs` → `sources/pavilion-roof-candidate.forma` → `candidates/pavilion-roof-candidate.glb` (`88,608` bytes, SHA-256 `727d23d59fdea174912a5bcf8f369b284abdb1c1ae8ed5f17671d27f9ad11487`).
- **Phân tách nguồn gốc kích thước (bắt buộc minh bạch)**:
  - **Đo đạc trực tiếp từ `fit.json` & `reliefPoint()`**: Đường sống mái 9 trạm và tọa độ đậu `perchWorld = [12.6522, 3.0454, -18.3533]`.
  - **Thông số kiến trúc TẠM THỜI (`PROVISIONAL`, chờ duyệt art)**: Độ dày sống mái (`0.08`), nửa độ sâu (`0.24`), độ xòe/sà tàu mái (`halfSpan=0.86`, `outerDrop=0.68`, `thick=0.09`), và kích thước hai đầu đao/kìm nóc (`ridge_ornament_left`, `ridge_ornament_center`).
- **Kết quả kiểm tra hình học & va chạm với Phượng (`evidence/pavilion-roof-comparison.json`)**:

| Chỉ số | Proxy hiện tại (`ridge-solid-candidate.json`) | Ứng viên Forma (`pavilion-roof-candidate.glb`) |
|---|---|---|
| Định dạng | JSON danh sách tam giác thô (không GLB/UV/PBR) | glTF 2.0 GLB đa node, LSCM UV, 3 scalar PBR material |
| Số phần / Đỉnh / Tam giác | `1` phần · `45` đỉnh · `86` tam giác | `4` phần · `2,159` đỉnh · `2,552` tam giác |
| Watertight / `forma lint` | Manifold đóng (không có lint/clearance tự động) | Watertight (`B=0, NM=0`, Euler `8` cho 4 vỏ genus-0), `forma lint`: **0 findings** |
| Sai số bám đường sống mái `fit.json` | Khớp theo trạm mẫu | Sai số cực đại **`4.71e-7`** (`0.00047 mm`; tại `perchWorld`: `4.00e-15`) |
| Tiếp xúc 8 móng phượng (`253` mẫu / `175` mẫu đậu) | `8/8` gần đỉnh, `0` xuyên khi đậu, `0` xuyên sau nhả | **`8/8` móng gần đỉnh** (`minPlantedGap: 1.73–2.24 mm`), **`0` móng xuyên khi đậu**, **`0` xuyên sau nhả** |
| Kiểm tra xuyên tam giác toàn clip (`241` tư thế) | `0` nhóm va chạm sau nhả | **`0` xuyên khi đậu**, **`0` xuyên sau nhả** trên cả 4 phần mái |
| Khoảng hở nội bộ (`clearance()`) | N/A | Sống mái↔tàu mái `7.0 mm`, sống mái↔đầu đao trái `8.0 mm`, sống mái↔kìm nóc giữa `12.8 mm` |

- **Bằng chứng trực quan**:
  - Render 4 góc CPU không cần GPU: `evidence/pavilion-roof-4view.png`.
  - Render overlay thực tế trên bối cảnh `HeroLandscapePass` (Three.js + Vite cục bộ + headless Chrome CDP cho cả 4 camera `center`, `left`, `right`, `elevated`): `evidence/pavilion-overlay-4cameras.png` (đã kiểm tra trực tiếp bằng mắt: mái đình Forma khớp chính xác đường sống mái phù điêu, tọa độ điểm đậu chữ thập đỏ trùng khớp hoàn toàn ở cả 4 góc máy).

### 3B. Phượng Hoàng — Kiểm Thử Roundtrip GLB & Fixture Đậu Tĩnh
- **Kết quả roundtrip trên bản sao dùng một lần của `phoenix-junction-corrected-266.glb`** (`scripts/audit-phoenix-roundtrip.mjs` → `evidence/phoenix-roundtrip-diff.json`):
  - Chế độ `--strict`: **FAIL** ngay lập tức (`NM=3382, B=526` do lưới lông vũ nhiều lớp hở không phải solid khép kín).
  - Chế độ `--no-strict`: Xuất ra GLB `855,528` bytes (so với gốc `2,326,376` bytes) nhưng **MẤT HOÀN TOÀN 12 NHÓM DỮ LIỆU QUAN TRỌNG**:
    1. `skins`: `2 → 0`
    2. `inverseBindMatrices`: `2 → 0`
    3. `JOINTS_0`: mất hoàn toàn
    4. `WEIGHTS_0`: mất hoàn toàn
    5. `animations`: `3` clip (`108` channels) → `0`
    6. `textures`: `6 → 0`
    7. `images`: `6 → 0`
    8. `texturedMaterials`: `4 → 0`
    9. `doubleSidedMaterials`: `5 → 0`
    10. `nodeHierarchy`: `36` node → `1` node phẳng
    11. `TEXCOORD_0`: bị ghi đè bằng triplanar UV (`[0..1] → [-1.362..2.147]`)
    12. `meshTopology`: đỉnh bị tách/đóng gói lại (`11,353 → 24,479` đỉnh)
  - **Kết luận**: **`RIG_ROUNDTRIP_UNSUPPORTED_KEEP_CANONICAL_GLB`**. Tuyệt đối không đưa GLB có rig/animation/texture đi qua Forma. File chuẩn `phoenix-junction-corrected-266.glb` (`gitBlob: 3555e91150ac94ece0b6d8e888fb2a3d6996a62b`) được bảo toàn nguyên vẹn 100%.
- **Thử nghiệm static collision/perch fixture**: Tạo thành công `sources/phoenix-static-fixture.forma` → `candidates/phoenix-perch-collision-fixture.glb` (`37,072` bytes, `9` phần watertight gồm bệ đậu + 8 chốt hiệu chuẩn đúng tọa độ 8 đầu móng tại `t=0`, `500` tam giác, `forma lint` 0 findings).

### 3C. Rồng — Đánh Giá Chi Tiết Hình Học Tĩnh
- **Thử nghiệm**: `scripts/evaluate-dragon-details.mjs` → `sources/dragon-detail-trial.forma` → `candidates/dragon-horn-claw-trial.glb` (`54,780` bytes, `3` phần watertight: sừng nhánh `dragon_antler_horn`, móng vuốt cong `dragon_talon_claw`, vảy vát `dragon_scale_tile`; `1,530` tam giác, LSCM UV sạch, `forma lint` 0 findings) + `evidence/dragon-details-4view.png` + `evidence/dragon-details-eval.json`.
- **Đánh giá**: Hình học khối cứng đạt chuẩn cho blockout/reference 3D (`<40 ms` sinh lưới), nhưng thiếu texture hội họa sơn mài và không gắn được trực tiếp lên lưới biến dạng 2.5D hiện tại (`animation/creatures/dragonRigData.ts`).
- **Quyết định**: Giữ nguyên hoàn toàn mô hình rồng 2.5D và thuật toán chuyển động hiện có; chỉ dùng Forma làm công cụ tham chiếu/blockout nếu tương lai nâng cấp rồng lên 3D full-rig.

### 3D. Công Cụ Kiểm Tra Hình Học Tĩnh Độc Lập (`forma-static-qa.mjs`)
- Xây dựng CLI độc lập `scripts/forma-static-qa.mjs` xác minh 6 tiêu chí trên vật thể tĩnh: `--strict` manifold, `forma lint` sạch, kiểm tra watertight độc lập (Euler/boundary/non-manifold), `0` tọa độ NaN/Inf, `0` pháp tuyến không đơn vị, và tính lặp lại byte-level khi xuất GLB.
- Đã vượt qua **6/6** tiêu chí trên cả 3 ứng viên tĩnh (`pavilion-roof-candidate.forma`, `phoenix-static-fixture.forma`, `dragon-detail-trial.forma`; mẫu báo cáo lưu tại `evidence/static-qa-sample.json`). Cả 3 file GLB đều nạp sạch vào Three.js `0.172.0`.
- **Giới hạn phạm vi bắt buộc**: Báo cáo QA luôn gắn nhãn `scope: "STATIC_RIGID_GEOMETRY_ONLY"` và `animationValidationClaimed: false` — tuyệt đối không dùng kết quả static lint để khẳng định animation không có lỗi giao cắt.

---

## 4. Tiếp Tục Lộ Trình Hiện Có — Điều Tra Giao Cắt `leg.R|tail` Khi Bay (Phase 4)

Dựa trên `strain-full-test.json` (`3,841` tư thế, `0` severe/collapse) và `collision-screen-41.json` (`14/41` mẫu có `leg.R|tail`), script chẩn đoán `scripts/audit-phoenix-leg-tail.mjs` đã kiểm tra toàn clip ở mật độ **60 Hz (`481` tư thế)** trên bản sao bất biến trong bộ nhớ của `phoenix-junction-corrected-266.glb` (`evidence/phoenix-leg-tail-audit.json`).

### 4.1 Định Vị Chính Xác Component, Triangle Pair & Phân Loại
- **Phạm vi xảy ra**: **`155 / 481` tư thế** ở chân phải (`leg.R`), **`0 / 481`** ở chân trái (`leg.L`), gồm **`49` cặp tam giác duy nhất** trải trên **4 cửa sổ bay liên tục**:
  1. `t = 2.3333..3.6167s` (`78` mẫu, đỉnh `22` cặp, chiều dài cắt cực đại **`5.60 mm`** model / `3.36 mm` world tại `t = 2.4833s`)
  2. `t = 4.1667..4.6333s` (`29` mẫu, đỉnh `17` cặp, max `2.18 mm`)
  3. `t = 5.5833..6.1000s` (`32` mẫu, đỉnh `17` cặp, max `2.16 mm`)
  4. `t = 7.2333..7.4833s` (`16` mẫu, đỉnh `8` cặp, max `1.41 mm`)
- **Cặp component duy nhất gây giao cắt**:
  - **Chân phải**: Móng sau cứng màu sừng tối **`Toe4.R`** — component `35:93:95:96:445` (`Phoenix_ProceduralLegs_Candidate:1`, material `Phoenix_Talon_DarkHorn`, 42 đỉnh gắn trọng số **100% vào xương `Toe4.R`**).
  - **Đuôi**: Lông đuôi phải gần gốc — component `19:6:9:10:255` (`PhoenixMesh:1`, material `M_PhoenixTailPlume`, 51 đỉnh chịu ảnh hưởng `Body`/`TailR_2`/`TailR_1`/`TailC_0`).
- **Cặp tam giác cực đại tại `t = 2.4833s`**: `Phoenix_ProceduralLegs_Candidate:1 [428, 429, 438]` cắt qua `PhoenixMesh:1 [267, 271, 270]` (đoạn giao `5.60 mm`).
- **Bằng chứng hình ảnh cận cảnh**: `evidence/phoenix-leg-tail-closeup.png` (render Blender 5.3 Cycles CPU 4 khung hình: toàn cảnh góc phải, macro nghiêng phải, macro mặt bụng, và macro sau vá trên cùng một camera).
- **Phân loại chính thức**: **`CONFIRMED_REAL_GEOMETRIC_PENETRATION_NOT_INTENTIONAL_FEATHER_LAYERING`** — ảnh cận cảnh xác nhận rõ móng vuốt cứng `Toe4.R` chọc xuyên qua mặt dưới tấm lông đuôi phải `19:6:9:10:255` (nguyên nhân: khi thu chân bay `t >= 1.85s`, `grip-fit.mjs` xoay `Toe4` hướng về sau `Z(-0.46 rad)`, đúng lúc dải lông `TailR` dẫn nhịp võng xuống cắt ngang đầu móng).

### 4.2 Kiểm Chứng Bản Vá Tối Thiểu Trong Bộ Nhớ & Hồi Quy Toàn Phần 3.841 Tư Thế
Để không làm thay đổi GLB chuẩn khi chưa có bước duyệt art cuối cùng, bản vá tối thiểu đã được thử nghiệm và kiểm chứng toàn phần **trong bộ nhớ** (xoay đối xứng `Toe4.R` và `Toe4.L` thêm `-0.65 rad` theo đường chuyển $C^2$ trong `t = 1.85..2.20s`, **giữ nguyên tuyệt đối 0 byte thay đổi cho giai đoạn đậu và nhả `t <= 1.85s`**):

| Bài kiểm thử | Baseline (`3555e911...`) | Bản vá bay-chỉ-`Toe4` (`-0.65 rad`, in-memory) |
|---|---|---|
| Giao cắt `leg.R\|tail` dày đặc 60 Hz (`481` tư thế) | `155` tư thế · `49` cặp tam giác · max `5.60 mm` | **`0` tư thế · `0` cặp tam giác** |
| Sàng lọc 41 tư thế `selfCollisionAudit` (`leg.R\|tail`) | `14` mẫu · `206` cặp | **`0` mẫu · `0` cặp** |
| Sàng lọc 41 tư thế `body\|leg.R` / `wing\|tail` / `oppositeLeg` | `104` / `0` / `0` | **`70` (cải thiện) / `0` / `0`** |
| **Biến dạng toàn clip `fastStrain` (`3,841` tư thế · `30,075,030` face-samples)** | `0` severe · `0` collapse | **`0` severe · `0` collapse** (`minArea=0.5078`, `maxArea=1.8680`, `minEdge=0.6311`, `maxEdge=1.8228`) |
| Hồi quy đậu / nhả / mái / gập cánh (`t ∈ [0, 2.1s]`) | `8/8` móng gần đỉnh, `0` xuyên mái, `0` cánh-đuôi | **`8/8` móng gần đỉnh, `0` xuyên mái, `0` cánh-đuôi** |

- **Trạng thái file chuẩn trên đĩa**: `phoenix-junction-corrected-266.glb` **chưa bị ghi đè** (giữ nguyên Git blob `3555e91150ac94ece0b6d8e888fb2a3d6996a62b`). Khi nhóm art duyệt hình ảnh `evidence/phoenix-leg-tail-closeup.png` (Panel 4), bản vá có thể được xuất thành ứng viên GLB mới kế tiếp trong chuỗi prep bằng đúng hàm `patchFlightToe4()` đã kiểm chứng.

---

## 5. Lợi Ích Đo Được, Hạn Chế & Lưu Ý Môi Trường

### 5.1 Lợi Ích Đo Được So Với Pipeline Hiện Tại
1. **Tốc độ lặp kiến trúc & tĩnh nhanh hơn đáng kể**: Sinh 4 khối mái đình watertight kèm LSCM UV và kiểm tra khoảng hở trong **`99–181 ms`** (so với quy trình thủ công JSON proxy thô chỉ có 86 tam giác không có UV/GLB).
2. **Bảo chứng toán học tức thời cho vật thể tĩnh**: Chế độ `--strict` + `forma lint` + `clearance()` + `section()` tự động chặn non-manifold, tự giao vỏ và va chạm lắp ghép ngay ở bước tạo source (đã thực tế phát hiện và giúp hiệu chỉnh sạch lỗi cắt phần kìm nóc mái đình và chốt fixture móng phượng).
3. **Preview 4 góc không cần GPU / không cần mở Blender**: `forma render` xuất PNG 4 góc chuẩn xác trong `~50 ms` bằng CPU, rất phù hợp để kiểm duyệt nhanh tỷ lệ khối kiến trúc trong các phiên tự động.
4. **Tính tái tạo tuyệt đối từ mã nguồn text (`.forma`)**: File `.forma` nhẹ, đọc được diff Git rõ ràng, cho output GLB trùng khớp từng byte trên cùng nền tảng.

### 5.2 Tính Năng Không Hỗ Trợ (Hard Boundaries)
- **Không hỗ trợ skeletal rigging / skinning / animation** (`skins`, `JOINTS_0`, `WEIGHTS_0`, `inverseBindMatrices`, `animations` đều bị loại bỏ khi roundtrip).
- **Không hỗ trợ image textures & painterly shading** (không có `baseColorTexture`, `normalTexture`, ORM, `alphaMode MASK/BLEND`, `doubleSided`, UV2, vertex colors).
- **Không hỗ trợ kiểm định va chạm động (animated CCD / self-collision / skin strain)** và không phù hợp xử lý lưới hở dạng lông vũ nhiều lớp (bị `--strict` từ chối).
- **Lưu ý môi trường Windows (`core.autocrlf=true`)**: Trên Windows, Git checkout file `.mjs`/`.json` với CRLF khiến một số script `verify.mjs` cũ (tính Git blob SHA-1 trực tiếp trên file đĩa) báo lệch hash giả dù `git ls-tree HEAD` xác nhận toàn bộ blob gốc (`3555e911...`, `6b85d5fb...`, `f09c7561...`, `cb356f95...`) hoàn toàn khớp trên nhánh prep.

### 5.3 Kiểm Tra An Toàn Production Build
- `npm run typecheck`: **PASS**
- `npm run build`: **PASS** (`10.32s`), không có thay đổi nào ở `package.json`, `src/`, `animation/`, `asset/`.

---

## 6. Kết Luận & Đề Xuất

- **Quyết định đề xuất**: **`ADOPT_OFFLINE_TOOLING`**
- **Phạm vi áp dụng được khuyến nghị**:
  1. **Dùng Forma** làm công cụ ngoại tuyến tùy chọn (gọi tường minh qua `scripts/forma-adapter.mjs` hoặc `scripts/forma-static-qa.mjs`) cho **kiến trúc tĩnh** (khối mái đình làng, đầu đao, bệ đỡ, đạo cụ kiến trúc), **rigid collision/perch fixtures**, kiểm tra `clearance`/`section`/`lint`, và preview 4 góc không GPU.
  2. **Giữ nguyên pipeline Blender + Three.js + Node diagnostic hiện tại** cho **mọi nhân vật có rig/animation/texture hội họa** (Phượng hoàng, Rồng, Én) và cho toàn bộ bài kiểm tra biến dạng (`fast-strain.mjs`) cũng như va chạm tam giác động (`self-collision.mjs`, `audit-phoenix-leg-tail.mjs`).
  3. **Bước tiếp theo đề xuất trên nhánh prep** *(vẫn giữ `EXECUTION=HOLD`)*:
     - Duyệt thẩm mỹ Panel 4 trong `evidence/phoenix-leg-tail-closeup.png` để xuất GLB ứng viên Phượng kế tiếp có bản vá bay `-0.65 rad` trên `Toe4.R/L`.
     - Duyệt tỷ lệ kiến trúc tạm thời (`PROVISIONAL`) của `candidates/pavilion-roof-candidate.glb` trên `evidence/pavilion-overlay-4cameras.png` và phủ texture sơn mài bên ngoài (Blender/painterly map) nếu chọn dựng mái đình 3D thực.

---

```text
SOURCE_COMPLETE=false
ART_COMPLETE=false
PRODUCTION_READY=false
EXECUTION=HOLD
```
