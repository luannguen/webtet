# LX-V2-DRAGON-03 — Báo cáo Organic Mesh Deformation & Motion Pilot (Phiên bản 2.5.0)

- **Checkpoint**: `LX-V2-DRAGON-03` (`DRAGON-03.md` + `WORKFLOW-250.md` v2.5.0)
- **Trạng thái kỹ thuật / build / browser QA**: **`PASS (TECH)`**
- **Trạng thái thẩm định mỹ thuật & chuyển động**: **`AWAITING_CHATGPT_REVIEW`** *(không tự chấm điểm, không tự merge `main`, không tự deploy, dừng chờ ChatGPT & chủ sở hữu review)*
- **Base prompt commit**: `03bf85ec6bb9e75ed1d6a508ffc1aaa49c4e6755` (live baseline `f505e411a2a30e637db6719c1ddae144124118cf`)
- **Nhánh review cô lập**: `review/lx-v2-dragon-03` (worktree tách biệt `f:\code duan\webtet-dragon-motion-review`; `main`, `review/lx-v2-dragon-01`, `review/lx-v2-dragon-02` và xóa cục bộ `D asset/raw.zip` được bảo toàn nguyên vẹn)
- **Phạm vi**: **CHỈ chuyển động 2.5D cho Rồng DRAGON-02, ánh sáng vảy nhẹ, sửa lỗi hiển thị tĩnh/reduced-motion và tích hợp trực tiếp** — không tạo lại artwork rồng, không tải GLB rồng cũ, không sửa Phượng hoàng, Trống đồng, Mây, Núi, Đèn lồng, Hoa xuân hay Hộp quà.

---

## 1. Kiến trúc triển khai & Skills áp dụng

- **Skills đã đọc & áp dụng**:
  - `.agents/skills/threejs-shaders/SKILL.md` (ShaderMaterial unlit sRGB pass-through, premultiplied alpha chống viền tối trên râu/bờm, uniform ổn định không rebuild material mỗi frame)
  - `.agents/skills/threejs-geometry/SKILL.md` (indexed shared-vertex `BufferGeometry`, cấp phát sẵn `Float32Array` + `DynamicDrawUsage`, cập nhật in-place không tạo geometry mới mỗi frame, `dispose()` đầy đủ khi unmount)
- **Artwork nguồn bảo toàn 100% nguyên bản (không chỉnh màu, không tạo lại)**:
  - Hero: `asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp` (`1200 × 645`, SHA-256 `4203b666320b1437b06ab0b80efd06be6eb9c8152a9dac8222483328cdcb89d3`)
  - Mobile: `asset/seasonal/spring-2027/dragon/dragon-artwork-v243-mobile.webp` (`720 × 387`, SHA-256 `e0c924a5b67426d649cea3dbcd30ec5e0e7c676d27c92d8d588969b54943d9db`)
- **Rigging 2.5D & Hiệu chỉnh trên alpha thật** (xem [dragon-rig-calibrated.json](rig/dragon-rig-calibrated.json) và [calibrate_dragon_rig.py](rig/calibrate_dragon_rig.py)):
  - Hiệu chỉnh cột sống `22` nút đầu -> đuôi (`1471.64 px` chiều dài cung) dựa trên `tools/dragon-rig-seed.json` sau khi phủ trực tiếp lên ảnh alpha `1200 × 645`.
  - Lưới shared-vertex cắt theo alpha thật kích thước `48 × 26` (`570` đỉnh, `914` tam giác) — đủ mịn để loại bỏ hoàn toàn cầu nối khí ảo giữa vuốt chân sau xa với vòm bụng giữa thân.
  - Precompute sẵn trọng số `6` vùng giải phẫu (`headCore`, `rearManeSoft`, `frontLeftLimb`, `frontRightLimb`, `hindLeftLimb`, `hindRightLimb`) + tham số cột sống `u ∈ [0..1]` và `bodyMask` trực tiếp vào [animation/creatures/dragonRigData.ts](../../../../animation/creatures/dragonRigData.ts) (**0 nearest-neighbor runtime, 0 cấp phát mỗi frame**).
  - Đầu/sừng/mõm/mắt/hàm (`headCore`) và 4 chi có móng (`frontLeft/Right`, `hindLeft/Right`) biến đổi theo phép quay cứng Euclid quanh khớp giải phẫu (chống kéo giãn mắt, mõm, móng); cổ/thân/đuôi uốn sóng tuần hoàn 5 nhịp/30s (~6s/nhịp) theo kernel chuẩn `dragonWarpOffset` với biên độ đuôi lớn hơn đầu `4.73×`, khớp chính xác điểm đầu/cuối chu kỳ `0s === 30s`.
- **Chiến lược render (1 WebGL Context dùng chung duy nhất)**:
  - **Desktop (`>= 1024px`)**: `DragonWebGLOverlay` render lưới 2.5D orthographic (unlit, `toneMapped: false`, `NoColorSpace` + `premultiplyAlpha: true`) ngay trong `THREE.WebGLRenderer` duy nhất sẵn có của `HeroCreatureStage.tsx`: **Pass 1 Rồng -> `renderer.clearDepth()` -> Pass 2 Phượng hoàng 3D**. Giữ nguyên thứ tự DOM `z-[6]` (sau lớp mây occlusion `z-[7]` và kế thừa nguyên vẹn wrapper parallax `creaturesWrapRef`).
  - **Mobile (`< 1024px`)**: `DragonMobileCanvas` render lưới tam giác nhẹ trên Canvas2D bằng đúng `DragonMeshDeformer` dùng chung (tiết lưu ~30fps ở preset `low`), **không mount `HeroCreatureStage` trên mobile -> 0 WebGL context thừa và 0 request GLB rồng/phượng trên mobile**.
  - **Hiệu ứng ánh sáng vảy nhẹ (Dragon-only FX)**: dải ánh vàng cổ cục bộ chạy dọc cột sống `vSpineU` trong fragment shader, chỉ kích hoạt trong pha **Sum Vầy (17–22s)** & **Khai Lộc (22–25s)**, mask chặt theo `vBodyMask * goldCrest * texel.a` (không loe nền, tắt hoàn toàn khi tĩnh/low/reduced-motion).
  - **Sửa lỗi Rồng biến mất ở chế độ tĩnh**: tách rạch ròi `isLayerVisible = config.layers.dragon` khỏi `isAnimationActive = isLayerVisible && !isReducedMotion && config.enabled && config.dragon.enabled && config.quality !== 'static'`, kết hợp `seasonalEngine.subscribeConfig` để cập nhật ngay cả khi engine đang pause; đảm bảo **tuyệt đối không trùng lặp** giữa GPU mesh và ảnh dự phòng `<img>`.

---

## 2. Danh sách tệp thay đổi & Ghi chú cấu hình Editor

| Tệp | Vai trò |
|---|---|
| `animation/creatures/dragonRigData.ts` | Dữ liệu rig `48×26` (`570` đỉnh, `914` tam giác) & 6 khớp giải phẫu precomputed |
| `animation/creatures/DragonMeshRig.ts` | Kernel toán học thuần (`dragonWarpOffset`, `dragonRootPose`, `evaluateDragonMotionFrame`, `clampDragonRootOffset`, `DragonMeshDeformer`) |
| `animation/index.ts` | Export công khai các module rig mới (giữ nguyên `DragonKinematics` để không phá tương thích cũ) |
| `src/ui/scene/DragonWebGLOverlay.ts` | Scene orthographic WebGL unlit sRGB + masked scale shimmer cho Rồng desktop |
| `src/ui/scene/DragonMobileCanvas.tsx` | Canvas2D mesh nhẹ + fallback ảnh tĩnh cho cụm đỉnh di sản mobile (`< 1024px`) |
| `src/ui/scene/HeroCreatureStage.tsx` | Tích hợp Pass 1 Rồng -> `clearDepth()` -> Pass 2 Phượng trên 1 WebGL context duy nhất |
| `src/ui/scene/HeroScene.tsx` | Tách hiển thị layer khỏi bật/tắt chuyển động, chặn trùng poster+mesh, chỉ mount WebGL desktop ở `>= 1024px` |
| `asset/assetRegistry.ts` | `preloadDecorativeAssets()` chỉ preload bản mobile trên `< 1024px` |
| `src/ui/dev/VisualSceneEditor.tsx` | Thêm thanh kéo `Biên độ sóng Rồng (2.5D)` gắn trực tiếp vào `config.dragon.bodyWaveAmplitude` (giữ nguyên schema `2.3.0`) |

### Tương thích cấu hình `SeasonalSceneConfig.dragon` (Schema `2.3.0` không đổi)
- **Hỗ trợ đầy đủ**: `layers.dragon` (ẩn/hiện artwork cả khi pause/tĩnh), `dragon.enabled` (bật/tắt chuyển động mà không làm biến mất artwork), `dragon.scale` (`0.65×..1.35×`, có clamp safe-zone), `dragon.bodyWaveAmplitude` (`0..1.4`), `dragon.interactive` (gaze đầu tinh tế `<= ±1.6°` theo chuột trong vùng decor).
- **Tham số legacy không áp dụng cho lưới 2.5D mới**: `dragon.segmentCount` (trước đây dùng cho chuỗi 20 đốt spline hình học cũ; rig mới dùng topology cố định 570 đỉnh) và `dragon.flightDuration` (chu kỳ hiện đồng bộ trực tiếp theo `TimelineController` 30s của hệ thống).

---

## 3. Bằng chứng chuyển động, biến dạng & kiểm thử trực quan

### 3.1. Clip chuyển động thực tế từ trình duyệt (6s trọn 1 chu kỳ sóng — 24 khung hình WebGL thực)
> Ghi chú tốc độ phát: 24 khung hình chụp trực tiếp từ bản production `vite preview` trên Chrome (`t = 0.00s → 5.75s`, bước `0.25s`), phát lặp lại ở `125ms/khung` (tốc độ xem nhanh 2× để dễ quan sát sóng uốn liên tục trên đầu, cổ, thân, chân và đuôi).

![Clip chuyển động thực tế Rồng 2.5D WebGL](03-dragon-motion-loop.gif)

### 3.2. Chuỗi 9 Keyframe tất định (`0, 3, 6, 9, 12, 18, 23.5, 29.9, 30s`)
![Chuỗi 9 keyframe tất định trên 1440x900](01-keyframes-contact-sheet.webp)

### 3.3. Chứng minh biến dạng thật sau khi bù chuyển động gốc (Root-Compensated Proof) & Độ trung thực màu sắc
![Chứng minh biến dạng nội tại sau bù root và so sánh với artwork gốc](02-root-compensated-deformation-proof.webp)

### 3.4. Kiểm thử đa màn hình Desktop (`1440×900`, `1280×720`, `1024×768`) & Safe Zone
![Kiểm thử Desktop đa độ phân giải và vùng an toàn](04-desktop-multi-viewport.webp)

### 3.5. Kiểm thử Mobile (`390×844`, `430×932` & Reduced Motion) — 0 GLB sinh vật
![Kiểm thử Mobile 390x844 và 430x932](05-mobile-motion-and-reduced.webp)

### 3.6. Chứng minh sửa lỗi hiển thị ở chế độ Tĩnh / Hiệu ứng: Tắt / Reduced Motion
![Chứng minh rồng luôn hiển thị sạch ở chế độ tĩnh, tắt hiệu ứng và reduced motion](06-static-effects-off-reduced-motion.webp)

### 3.7. Bản đồ hiệu chỉnh Rig `48×26`, 22 nút cột sống & 6 vùng giải phẫu
![Bản đồ hiệu chỉnh rig 48x26 trên alpha thật](07-rig-calibration-overlay.webp)

---

## 4. Lệnh thực thi, Kiểm thử đơn vị & Đo lường hiệu năng thực tế

### 4.1. Lệnh & Exit Codes
| Lệnh | Exit Code | Kết quả chính |
|---|---|---|
| `node docs/prompts/loc-xuan-v2/tools/test-dragon-motion-reference.mjs` | `0` | `DRAGON_MOTION_REFERENCE_PASS` |
| `node docs/evidence/loc-xuan-v2/LX-V2-DRAGON-03/rig/test-dragon-mesh-rig.mjs` | `0` | `DRAGON_MESH_RIG_UNIT_PASS` (`570` verts, `914` tris, `maxSeamErrPx = 0`, `headDispPx = 5.19`, `tailDispPx = 24.57`, `minAreaRatio = 0.5331`, `maxHeadStretchPct = 0.000246%`) |
| `npm run typecheck` (`tsc --noEmit`) | `0` | `0` lỗi TypeScript |
| `npm run build` (`tsc --noEmit && vite build`) | `0` | Build production `dist/` thành công (`HeroCreatureStage` chunk `10.32 kB` / `4.45 kB` gzip; `0` rò rỉ `VisualSceneEditor` trong `dist/`) |
| `vite preview --port 4179` + Chrome Headless CDP QA | `0` | `0` console error, `0` page exception, `0` failed network request, `0` request `vietnamese-dragon*.glb`, `0` request `vietnamese-phoenix*.glb` trên mobile |

### 4.2. Kết quả đo hiệu năng thực tế (Phần cứng thực — không suy đoán)
- **Môi trường đo**: Google Chrome Headless (`--headless=new`, production `vite preview`, Windows x64)
- **GPU thực đo được qua `WEBGL_debug_renderer_info`**: `ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)` (WebGL 2.0 phần cứng thực, **không phải SwiftShader**)
- **Desktop `1440×900` (`high`, 3503ms, 153 mẫu rAF)**: `p50 = 16.8 ms` (`59.5 FPS` trung vị), `p95 = 33.5 ms`, `avg = 22.76 ms` (`43.9 FPS` trung bình trên iGPU UHD 620 có chạy đồng thời Phượng 3D + hạt + đèn lồng).
- **Mobile emulation `390×844` (`low`, DPR 2, 3001ms, 115 mẫu rAF)**: `p50 = 16.7 ms` (`59.9 FPS` trung vị), `p95 = 50.1 ms`, `avg = 26.07 ms` (`38.4 FPS` trung bình; lần đo trước đó trên cửa sổ 179 mẫu đạt `p50 = 16.7ms / p95 = 16.8ms / avg = 60.0 FPS`).
- **Kiểm chứng toán học & điểm ảnh trình duyệt (`manifest.json`)**:
  - Sai khác điểm ảnh ranh giới vòng lặp `0s` vs `30s` trên GPU cô lập: **`RMSE = 0.000`** (khớp tuyệt đối từng pixel).
  - Bù dịch chuyển gốc theo vùng đầu (`t = 1.5s` dịch `[-4, -1]px`, `t = 4.5s` dịch `[-10, +3]px` khớp chính xác quỹ đạo `dragonRootPose`): phần thân/đuôi còn lại lệch rõ rệt (`RMSE = 30.3`), chứng minh biến dạng uốn lượn nội tại thật.
  - Chuyển đổi chế độ (`high / balanced / low / static`), nút `Hiệu ứng: Bật/Tắt`, OS `prefers-reduced-motion: reduce`, scroll xuống/lên và mở/đóng hộp quà: **0 trùng lặp** (`fallbackImgCount = 0` khi `webgl-mesh`, `fallbackImgCount = 1` và `canvases = 1` khi `static-poster`), **0 tràn khung**, **0 che nút CTA / navbar** trên toàn bộ `1024 / 1280 / 1440 / 1920 / 390 / 430`.

---

## 5. Giới hạn còn tồn tại (Báo cáo trung thực)

1. **Râu mảnh (whiskers) không tách sợi chuyển động độc lập**: râu rồng mảnh 1.5–2px được gắn cứng chung với khối `headCore` (`stretch = 0.000246%`) để bảo toàn tuyệt đối độ sắc nét, tránh đứt gãy hay méo mõm; chỉ có mảng bờm gáy (`rearManeSoft`) có độ trễ xoay mềm độc lập nhẹ.
2. **Bản chất 2.5D một góc nhìn cố định**: không xoay camera 360° tự do và không tách lớp Z thật giữa từng ngón chân hay từng vòng cuộn thân.
3. **Môi trường chưa kiểm thử (`NOT_VERIFIED`)**: Firefox, Safari / iOS WebKit, và thiết bị di động vật lý thực tế (mới xác thực trên Chrome Windows Direct3D11 Intel UHD 620 và Chrome Mobile Device Emulation `390×844` / `430×932`).
4. **Mạng mobile cho các thành phần ngoài scope Rồng**: mobile đã đạt `0` request GLB rồng & phượng; `gift-box-son-son.glb` vẫn được tải bởi component hộp quà hiện hữu (nằm ngoài phạm vi `DRAGON-03`), và phần tử `<img>` desktop dự phòng nằm trong cây DOM `hidden lg:block` nên trình duyệt có thể tải trước ảnh hero webp dù không hiển thị trên mobile.
5. **Tương tác `h1` trên màn hình siêu rộng (`1920×1080`)**: phép đo hình chữ nhật bao tổng `<h1>` ghi nhận chồng nhẹ góc phải trống trên dòng *"Gói trọn"*, nhưng kiểm tra ảnh thực tế (`04-desktop-multi-viewport.webp`) xác nhận không che bất kỳ chữ cái hay nút CTA nào; trên `1024×768` trong lần chụp `04`, hộp quà đang ở trạng thái mở từ bài kiểm thử mở/đóng hộp ngay trước đó (cũng đồng thời chứng minh vị trí rồng ổn định khi mở hộp).

---

## 6. Danh mục tệp bằng chứng & Mã băm SHA-256

| Tệp (`docs/evidence/loc-xuan-v2/LX-V2-DRAGON-03/...`) | Kích thước | Dung lượng (bytes) | SHA-256 |
|---|---|---|---|
| `01-keyframes-contact-sheet.webp` | `1448 × 994` | `258,590` | `576e7a8b41931476e843e7ed01ff54981099b6587e3571924d23982bbb0078af` |
| `02-root-compensated-deformation-proof.webp` | `1628 × 758` | `166,830` | `b93ac6e0430b797c5cd01f964976d469bb51be823c003f1dcfce7370efd45dc9` |
| `03-dragon-motion-loop.gif` | `540 × 305` (`24` frames) | `1,818,713` | `86e074954f21360e75176d85ad09e033a74bb11ecbd05e1d296d4bc755c8727c` |
| `04-desktop-multi-viewport.webp` | `1574 × 1081` | `213,934` | `99cbefe5e6c6453bef8465e62d61d563cdbd9bc6f4ef68b13d0892c76fc88b1f` |
| `05-mobile-motion-and-reduced.webp` | `1442 × 876` | `187,824` | `fde10a1425312cc0bcf54a527702b36798e30cfb69a2dcebc96297f03b7dc355` |
| `06-static-effects-off-reduced-motion.webp` | `1748 × 496` | `168,746` | `5d21e5d0eb2126a869504e9326012bbbb9a4780ab0441e2a2efbe12ce74b5812` |
| `07-rig-calibration-overlay.webp` | `1200 × 645` | `172,704` | `b062317436d54afdf40e60dfa72ccc7a833a5855ca53897a5068332a143caa1c` |
| `manifest.json` | JSON | — | Xem trực tiếp trên nhánh review |
| `rig/dragon-rig-calibrated.json` | JSON | — | Công thức rig hiệu chỉnh đầy đủ |
| `rig/calibrate_dragon_rig.py` | Python | — | Script tái lập lưới & trọng số |
| `rig/test-dragon-mesh-rig.mjs` | Node ESM | — | Unit test xác thực rig & độ cứng vùng giải phẫu |

---

## 7. Trạng thái dừng
Dừng tại checkpoint **`LX-V2-DRAGON-03`** trên nhánh `review/lx-v2-dragon-03` để ChatGPT và chủ sở hữu review. Không tự merge `main`, không deploy, không chuyển sang `PHOENIX-01` hay bất kỳ đối tượng nào khác.
