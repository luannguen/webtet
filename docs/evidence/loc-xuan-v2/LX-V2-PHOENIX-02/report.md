# LX-V2-PHOENIX-02 — Báo cáo Chuyển động 2.5D Vỗ Cánh 3 Khớp & Độ Trễ Đuôi (HANDOFF-02 Stage C / v2.5.5)

- **Checkpoint**: `LX-V2-PHOENIX-02` (`HANDOFF-02.md` Stage C / `NEXT-CHECKPOINTS-252.md` / `DIRECT-MAIN-253.md` v2.5.5)
- **Trạng thái**: **`PASS`** *(đã triển khai rig 2.5D khớp vai–khuỷu–cổ tay–đầu lông sơ cấp & chuỗi đuôi trễ pha trên chính artwork nguồn cung cấp từ `PHOENIX-01`, chạy Pass 2 trong **cùng 1 WebGL context duy nhất** với Rồng `DRAGON-03`, Canvas2D nhẹ trên mobile, chuẩn bị sẵn interface `PhoenixEntranceOverride` cho `ENTRANCE-01`, vượt qua unit test, `typecheck`, `build` và Chrome GPU QA `0` lỗi)*
- **Base commit (sau Stage B `PHOENIX-01`)**: `3f8ca919ee2a392a62b9cac44976e654178da950`
- **Artwork bảo toàn 100% nguyên bản (không tạo lại, không dùng 4 pose khác góc nhìn để lật khung)**:
  - Desktop: `asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp` (`887×498`, SHA-256 `eb50fceccde3a4b73eebe0160405495b0578a24b0f7fec1d9df7ddcc6e35e477`)
  - Mobile: `asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-mobile.webp` (`640×359`, SHA-256 `d42d42a6bce6a55784dc453fc600c940041316e0696a6857f499de4ead652726`)

---

## 1. Kiến trúc Rigging 3 Khớp, Shared WebGL & Interface `ENTRANCE-01`

- **Hiệu chỉnh lưới giải phẫu (`38×22`, `515` đỉnh, `888` tam giác, làm mượt trọng số Graph-Laplacian 28 lượt)**:
  - Đầu/mắt/mỏ (`headNeck`) và thân/chân móng vàng (`torsoTalons`) được khóa cứng Euclid (`maxHeadStretchPct = 0.000077%`, `maxTorsoStretchPct = 0.000066%` — 0 biến dạng mắt, mỏ, móng).
  - Cánh xa (`farWing`, trái) & cánh gần (`nearWing`, phải) truyền động chuỗi động học thuận 3 khớp **Vai → Khuỷu → Cổ tay → Đầu lông sơ cấp** với độ trễ pha dọc theo sải cánh (`cShoulder` → `cElbow` trễ `-0.065` → `cWrist` trễ `-0.145`), tạo nhịp vỗ 5 pha bất đối xứng **Nâng cánh → Bung đỉnh → Đập mạnh xuống → Thu mềm → Lượn** (chu kỳ ~`2.14s`, khớp nguyên 14 chu kỳ trên vòng lặp 30s -> **`maxSeamErrPx = 0`** tại ranh giới `0s === 30s`).
  - Lông mào lửa (`crestSoft`) và chùm lông đuôi mắt ngọc bích (`tailPlumes`) dao động sóng trễ pha ăn khớp luồng gió đập cánh.
  - Không làm lật/gập tam giác trên toàn bộ biên độ (`minAreaRatio = 0.5867`).
- **1 WebGL Context dùng chung duy nhất (Desktop) + Canvas2D nhẹ (Mobile)**:
  - **Desktop (`>= 1024px`)**: `HeroCreatureStage.tsx` vẽ **Pass 1 Rồng (`DragonWebGLOverlay`) → `renderer.clearDepth()` → Pass 2 Phượng (`PhoenixWebGLOverlay`)** trong cùng 1 `THREE.WebGLRenderer` (`creatureWebglCanvases = 1`, không tạo context thứ 2, không tạo clock thứ 2, bám duy nhất `seasonalEngine`). Fragment shader unlit premultiplied sRGB bảo toàn màu gốc + dải ánh sáng phản chiếu nhẹ trên lông cánh/đuôi (`shimmerMask`, tắt ở mắt/mỏ/móng) chỉ xuất hiện trong pha *Phượng Vũ / Sum Vầy / Khai Lộc*.
  - **Mobile (`< 1024px`)**: `PhoenixMobileCanvas.tsx` dùng chung `PhoenixMeshDeformer` trên Canvas2D (tiết lưu ~30fps ở preset `low`), 0 WebGL thừa, 0 GLB sinh vật.
  - **Fallback an toàn tuyệt đối**: tách rạch ròi `layers.phoenix` (ẩn/hiện artwork) và `isAnimationActive` (tĩnh / tắt hiệu ứng / `prefers-reduced-motion` luôn hiển thị đúng artwork gốc, `fallbackPhoenixCount = 1`, `creatureWebglCanvases = 0`, không trùng poster với mesh).
- **Interface chuẩn bị cho `ENTRANCE-01`**: `PhoenixEntranceOverride` trong `animation/creatures/PhoenixMeshRig.ts` nhận sẵn `blendWeight`, `rootOffsetX/Y`, `scaleMultiplier`, `bankOffsetRad`, `flapFrequencyMultiplier`, `flapAmplitudeMultiplier`, `customFlapPhase` để sau khi hoàn thiện `LANDSCAPE-01` & `ZODIAC-01`, màn cất cánh từ mái đình truyền trực tiếp tọa độ, tỉ lệ lớn dần và nhịp đập cánh mạnh vào cùng một rig mà không viết lại renderer.

---

## 2. Bằng chứng chuyển động & Kiểm chứng biến dạng thật

### 2.1. Clip chuyển động thực tế từ trình duyệt (24 khung hình WebGL trực tiếp — trọn 1 chu kỳ vỗ cánh & uốn đuôi)
![Clip chuyển động thực tế Phượng hoàng 2.5D WebGL](03-phoenix-wing-dance-loop.gif)

### 2.2. Chứng minh vỗ cánh & độ trễ đuôi sau khi bù chuyển động gốc (Root-Compensated Proof)
> Sau khi căn chỉnh cứng vùng đầu giữa hai cực trị đập cánh (`dx = -6px, dy = +8px`), vùng đầu/mỏ/chân trong ảnh hiệu gần như tối hoàn toàn trong khi **cả hai cánh, mào lửa và đuôi mắt ngọc bích** sáng nổi rõ (`RMSE = 50.1`), chứng minh biến dạng khớp cánh thực sự chứ không dịch chuyển ảnh tĩnh.

![Chứng minh biến dạng cánh và đuôi sau khi bù chuyển động gốc](02-root-compensated-wing-proof.webp)

### 2.3. Chuỗi 6 khung hình WebGL thực trong Hero
![Chuỗi 6 khung hình WebGL vỗ cánh trong Hero](01-keyframes-wingbeat-sheet.webp)

### 2.4. Kiểm thử Desktop (Shared 1-Context WebGL) · Chế độ Tĩnh · Mobile (`canvas-mesh`)
![So sánh Desktop WebGL, chế độ tĩnh và Mobile canvas-mesh](04-desktop-mobile-and-static-fallback.webp)

### 2.5. Bản đồ hiệu chỉnh Rig `38×22` & Chuỗi 3 khớp vai–khuỷu–cổ tay–đuôi
![Bản đồ hiệu chỉnh rig 38x22 và các khớp Phượng hoàng](05-rig-calibration-overlay.webp)

---

## 3. Lệnh kiểm thử, Kết quả Unit Test & Hiệu năng phần cứng thực

| Lệnh / Kiểm thử | Exit Code | Kết quả thực đo |
|---|---|---|
| `node docs/evidence/loc-xuan-v2/LX-V2-DRAGON-03/rig/test-dragon-mesh-rig.mjs` | `0` | `DRAGON_MESH_RIG_UNIT_PASS` (`0` hồi quy trên Rồng) |
| `node docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-02/rig/test-phoenix-mesh-rig.mjs` | `0` | `PHOENIX_MESH_RIG_UNIT_PASS` (`515` verts, `888` tris, `maxSeamErrPx = 0`, `farWingSwingPx = 138.16`, `nearWingSwingPx = 78.71`, `tailSwingPx = 19.21`, `minAreaRatio = 0.5867`, `maxHeadStretchPct = 0.000077%`, `maxTorsoStretchPct = 0.000066%`, kiểm thử `ENTRANCE-01` override đạt) |
| `npm run typecheck` (`tsc --noEmit`) | `0` | `0` lỗi TypeScript |
| `npm run build` (`tsc --noEmit && vite build`) | `0` | Build `dist/` sạch (`HeroCreatureStage` `12.40 kB` / `3.65 kB` gzip; `index.js` `471.14 kB`) |
| Chrome Headless CDP QA (`vite preview`, phần cứng thực) | `0` | **`0` console errors, `0` page exceptions, `0` failed requests, `0` request GLB Rồng/Phượng**; Desktop `1440/1280/1024`: `dragonMode = webgl-mesh`, `phoenixMode = webgl-mesh`, `creatureWebglCanvases = 1`, `fallbackPhoenixCount = 0`; Static & Reduced Motion: `static-poster`, `creatureWebglCanvases = 0`, `fallbackPhoenixCount = 1`; Mobile `390×844`: `dragonMode = canvas-mesh`, `phoenixMode = canvas-mesh` |

### Đo hiệu năng phần cứng thực (Chrome Windows, `vite preview` production)
- **GPU thực (`WEBGL_debug_renderer_info`)**: `ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)`
- **Desktop `1440×900` (`high`, Rồng + Phượng 2.5D cùng chạy trên 1 WebGL context)**: `p50 = 16.8 ms` (`59.5 FPS` trung vị), `p95 = 33.3 ms`, `avg = 22.23 ms` (`45.0 FPS` trung bình trên iGPU UHD 620).
- **Mobile emulation `390×844` (`low`, DPR 2, Rồng + Phượng Canvas2D cùng chạy, `76` mẫu rAF)**: `p50 = 16.7 ms` (`59.9 FPS` trung vị), `p95 = 50.0 ms`, `avg = 26.32 ms` (`38.0 FPS` trung bình — tăng gấp đôi tốc độ so với lưới 1,784 tam giác ban đầu).

---

## 4. Giới hạn còn tồn tại (Báo cáo trung thực)

1. **Giới hạn 2.5D từ 1 góc nhìn nguồn duy nhất**: vì chưa có lớp mặt dưới cánh tách riêng hay bộ multi-pose đồng bộ góc nhìn, rig giới hạn góc khớp cánh trong dải an toàn không gập tam giác (`minAreaRatio = 0.5867`) thay vì ép gập cánh ngược 180° gây rách hình.
2. **Chưa kích hoạt cất cánh từ mái đình `ENTRANCE-01`**: đã chuẩn bị sẵn interface `PhoenixEntranceOverride`, nhưng chưa chạy hiệu ứng phóng từ mái đình vì phụ thuộc điểm neo thật từ `LANDSCAPE-01` và linh vật dê `ZODIAC-01`.
3. **Trình duyệt chưa kiểm thử**: mới xác thực trên Chrome Windows Direct3D11 + Chrome Mobile Emulation; Firefox, Safari/iOS WebKit và điện thoại vật lý chưa đo riêng (`NOT_VERIFIED`).
4. **Preload phụ khi reload trên mobile emulation**: trong lần chuyển từ desktop sang mobile reload của script QA, log mạng mobile ghi nhận 1 lần request `phoenix-hero.webp` trước khi media query `matchMedia` đổi sang `< 1024px` (không ảnh hưởng hiển thị, runtime mobile vẫn render đúng `phoenix-artwork-v255-mobile.webp`).

---

## 5. Danh mục tệp bằng chứng & Mã băm SHA-256

| Tệp (`docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-02/...`) | Kích thước | Dung lượng (bytes) | SHA-256 |
|---|---:|---:|---|
| `01-keyframes-wingbeat-sheet.webp` | `1292×586` | `216,678` | `599a17bac5712eabbcf97bc833d39a563d33e18d03087cb6c78fa7992d5dd2d4` |
| `02-root-compensated-wing-proof.webp` | `1622×374` | `125,840` | `6dfad78dccfd515ca848800641acb48f2b54eba071565e789381eda0c896194d` |
| `03-phoenix-wing-dance-loop.gif` | `480×290` (`24` frames) | `2,149,591` | `3570654302bbb989302a33e57cfef0906b70f186f5d936697075c3ed94246816` |
| `04-desktop-mobile-and-static-fallback.webp` | `1604×473` | `159,636` | `526181defe609d9cc2d559b4b872dce57194c95a0fc813aad30a146ebef7bf90` |
| `05-rig-calibration-overlay.webp` | `887×498` | `143,084` | `9c87607410cc178dba3b6dc05581d6cfa8bbc24d7970ca1320a1391196963dfb` |
