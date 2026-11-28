# LX-V2-BRONZE-01 — Báo cáo Bệ Trống Đồng Đông Sơn 3D GLB & Bệ Đặt Hộp Quà Tĩnh Trong Hero (HANDOFF-02 Stage E / v2.5.5)

- **Checkpoint**: `LX-V2-BRONZE-01` (`HANDOFF-02.md` Stage E / `NEXT-CHECKPOINTS-252.md` / `DIRECT-MAIN-253.md` v2.5.5)
- **Trạng thái**: **`PASS`** *(đã thay đĩa trống đồng dựng đứng cũ sau hộp quà bằng bệ trống đồng Đông Sơn thấp đặt cố định ngay dưới đáy Hộp Quà đúng theo Concept chính thức `16-zodiac-hero-concept.png`, hoàn thiện đồng thời mô hình 3D GLB kín nước dựng bằng Blender 5.3 + bản đồ khắc nổi vector toán học (`11,472` tam giác, `0` lỗi manifold/degenerate) và bệ hiển thị Hero alpha thật không upscale từ nguồn cung cấp `bronze-drum/03-drum-three-quarter-crop.png`, giữ hộp quà đứng yên hoàn toàn tương tác mở/đóng/3D, không xoay nguyên bệ, thêm vệt ánh kim cục bộ ẩn dưới mặt nạ alpha, xuất hợp đồng neo `BRONZE_PLINTH_ANCHOR` cho `LANDSCAPE-01`, và vượt qua toàn bộ unit test / build / Chrome CDP QA với `0` lỗi và `60.0 FPS`)*
- **Base commit (sau Stage D `SWALLOW-01`)**: `db1938c2ed85f6a3c20128c4d343de111923c432`
- **Nguồn cung cấp đã đối chiếu**: `docs/art-references/loc-xuan-v2/production-sources/bronze-drum/01-material-and-view-source.png`, `02-drum-face-crop.png`, `03-drum-three-quarter-crop.png`, `04-drum-relief-crop.png` và concept chính thức `16-zodiac-hero-concept.png`.

---

## 1. Phân tách minh bạch: Mô hình 3D GLB thực tế vs. Bệ Hero Alpha Thật

Tuân thủ yêu cầu trung thực kỹ thuật của `HANDOFF-02.md` (không đánh tráo 2D thành 3D, không tạo normal map giả từ ảnh RGB có ánh sáng nướng sẵn, và ghi rõ thiết kế lấy cảm hứng văn hóa Đông Sơn chứ không phải bản sao khảo cổ hay bộ PBR quét bảo tàng):

1. **Mô hình 3D GLB kín nước dựng thực tế bằng Blender 5.3 (`asset/models/dong-son-bronze-plinth.glb`)**:
   - **Hình học thật (`source/build_bronze_plinth_255.py`)**: thân trống dáng thắt eo Đông Sơn thấp (`heightM = 0.752m`, `maxRadiusM = 1.044m`, `groundZ = 0.0`), mặt trống với sao 12 cánh vát cạnh nổi 3D, gờ viền đúc, hai quai vòng đầu sư tử đối xứng trái/phải (`0°` / `180°`).
   - **Bản đồ khắc nổi toán học (`source/generate_bronze_relief_maps.py`)**: sinh độc lập 2 height map vector toán học (`tympanum_height.png` `1024×1024` và `waist_height.png` `2048×768` với vòng chim Lạc, thuyền lễ hội, nhà sàn và răng cưa) đưa vào node Bump & PBR đồng cổ patina lục rỉ (`Principled BSDF` metallic/roughness) — **TUYỆT ĐỐI KHÔNG lấy ảnh RGB nguồn nướng sáng để làm normal/roughness**.
   - **Kết quả kiểm định hình học (`source/bronze_qa.json`)**: `5,744` đỉnh, `11,472` tam giác, **`0` non-manifold edges**, **`0` degenerate faces**, `uvLayers = 1`, `groundZ = 0.0`, **`pass = true`**, dung lượng `557,200` bytes. Đã đăng ký tại `ASSET_REGISTRY.models3D.bronzePlinth` sẵn sàng cho `LANDSCAPE-01` và trình xem 3D.
2. **Bệ trống đồng hiển thị trực tiếp trong Hero (`asset/seasonal/spring-2027/bronze-drum/drum-plinth-v255.webp`)**:
   - Tách nền alpha thật bằng Porter-Duff white-matte từ góc 3/4 cung cấp `production-sources/bronze-drum/03-drum-three-quarter-crop.png` (`593×475`, `140,262` bytes, `0%` upscale, `dropped = 0`, duyệt sạch trên 3 nền đỏ son / xám trung tính / kem ngà).
   - Đặt cố định ngay bên dưới hộp quà thông qua slot `pedestal` tích hợp trong `InteractiveGiftShowcase.tsx` (`w-[128%]`, hộp quà ngồi cân tâm trên mặt trống có bóng tiếp xúc mềm) -> **không tạo thêm WebGL context**, giữ Hero nhẹ đạt **`60.0 FPS`**, hộp quà không trôi/không xoay theo trống, và khi bấm *"Khám phá bên trong hộp quà"* bệ trống khóa cứng **`0px` dịch chuyển** ngay dưới đáy hộp.
   - **Chuyển động & ánh sáng tiết chế (`BronzeDrumMotion.ts`, `BronzeDrumArtifact.tsx`)**: khóa `outerRingDeg = 0`, `lacRingDeg = 0` (**0 xoay nguyên bệ**); chỉ có vệt sáng ánh kim mảnh (`14s`/chu kỳ) bị cắt gọn bên trong alpha mask của chính thân đồng + vầng ấm phản hồi khi hover/mở hộp/Sum Vầy, tự tắt ở chế độ tĩnh & `prefers-reduced-motion`.
   - **Hợp đồng neo sẵn cho `LANDSCAPE-01`**: xuất `BRONZE_PLINTH_ANCHOR` từ `animation/environment/BronzeDrumMotion.ts` (`animation/index.ts`) ghi rõ tọa độ chuẩn hóa, tỉ lệ hộp/bệ và kích thước mét thực (`height: 0.752`, `maxRadius: 1.044`, `groundZ: 0.0`).

---

## 2. Bằng chứng trực quan

### 2.1. Render Cycles thực từ mô hình 3D GLB (`11,472` tris, góc 3/4 · mặt trên 12 cánh · cận cảnh hoa văn thân)
![Render Cycles thực tế từ mô hình 3D GLB trống đồng Đông Sơn](01-3d-glb-cycles-and-relief-proof.webp)

### 2.2. Duyệt Alpha 3 nền bệ Hero nguồn cung cấp (`593×475`, không upscale)
![Duyệt alpha 3 nền bệ trống đồng Hero](02-bronze-plinth-alpha-3grounds.webp)

### 2.3. Ảnh chụp Hero thực tế Desktop Đóng · Desktop Mở Hộp (khóa cứng bệ `0px` trôi) · Mobile (`390×844`)
![Ảnh chụp Hero thực tế hộp quà đặt trên bệ trống đồng tĩnh ở trạng thái đóng, mở và mobile](03-hero-bronze-plinth-desktop-mobile.webp)

---

## 3. Kết quả kiểm thử tự động, hồi quy & hiệu năng thực tế

| Lệnh / Kiểm thử | Exit Code | Kết quả thực đo |
|---|---|---|
| `build_bronze_plinth_255.py` (Blender `5.3.0` Cycles + QA) | `0` | `SM_DongSonBronzePlinth`: `5,744` verts, `11,472` tris, `0` non-manifold, `0` degenerate, `groundZ = 0.0`, `pass = true` |
| `node docs/evidence/loc-xuan-v2/LX-V2-DRAGON-03/rig/test-dragon-mesh-rig.mjs` | `0` | `DRAGON_MESH_RIG_UNIT_PASS` (`0` hồi quy) |
| `node docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-02/rig/test-phoenix-mesh-rig.mjs` | `0` | `PHOENIX_MESH_RIG_UNIT_PASS` (`0` hồi quy) |
| `npm run typecheck` (`tsc --noEmit`) | `0` | `0` lỗi TypeScript |
| `npm run build` (`tsc --noEmit && vite build`) | `0` | Build `dist/` sạch (`drum-plinth-v255.webp` `140.26 kB`, `dong-son-bronze-plinth.glb` `557.20 kB`, `index.js` `472.28 kB`) |
| Chrome Headless CDP QA (`vite preview`, production) | `0` | **`0` console errors, `0` page exceptions, `0` failed requests, `0` request GLB sinh vật cũ**; `drum-plinth-v255.webp` (`593×475`) tải thành công trên tất cả 5 trạng thái (`desktop-1440-closed`, `desktop-1440-opened`, `desktop-1280`, `desktop-reduced-motion`, `mobile-390x844`); **`ctaOverlap = 0`**, **`controlsOverlap = 0`**, **`controlsGapY = 22px`** đồng nhất trên cả Desktop và Mobile; `plinthRect` khóa cứng **`0px` trôi** khi mở hộp (`t: 372..b: 714` ở cả đóng và mở); `plinthTransform = matrix(1, 0, 0, 1, 0, 0)` (**0 xoay**); `DRAGON-03` & `PHOENIX-02` giữ nguyên `webgl-mesh` trên desktop và `static-poster` khi reduced-motion |

### Hiệu năng Hero tổng hợp cuối Stage E (Rồng 2.5D WebGL + Phượng 2.5D WebGL + Chim Én Atlas + Bệ Trống Đồng)
- **Môi trường**: Chrome Windows Headless Production (`vite preview`, `1440×900`, `high`, `118` mẫu rAF liên tục)
- **Kết quả thực đo**: **`p50 = 16.7 ms`**, **`p95 = 16.8 ms`**, **`avg = 16.66 ms` (`60.0 FPS`)**

---

## 4. Giới hạn còn tồn tại (Báo cáo trung thực)

1. **Bệ Hero hiện dùng ảnh alpha 3/4 cung cấp thay vì nhúng thẳng `dong-son-bronze-plinth.glb` vào WebGL**: nhằm giữ nguyên `1` WebGL context duy nhất trên Hero, đảm bảo sắc đồng cổ giàu chi tiết khớp ảnh Concept 16 ngay trên FCP và giữ `60.0 FPS`. Mô hình 3D GLB thật (`dong-son-bronze-plinth.glb`) đã hoàn thiện, kiểm định kín nước và đăng ký sẵn cho tích hợp cảnh 3D `LANDSCAPE-01` hoặc chế độ xoay 3D sau này.
2. **Nền cảnh phía sau vẫn là lớp núi Sơn Thủy hiện có**: bờ sông, cầu đá, đình làng 3D, linh vật Dê Đinh Mùi và màn mở đầu `ENTRANCE-01` thuộc các chặng sau (`LANDSCAPE-01`, `ZODIAC-01`, `ATMOSPHERE-01`, `ENTRANCE-01`), chưa triển khai trong `HANDOFF-02`.
3. **Trình duyệt chưa kiểm thử**: mới xác thực trên Chrome Windows + Mobile Emulation; Firefox, Safari/iOS WebKit và điện thoại vật lý chưa đo riêng (`NOT_VERIFIED`).

---

## 5. Danh mục tệp & Mã băm SHA-256

| Tệp | Kích thước | Dung lượng (bytes) | SHA-256 |
|---|---:|---:|---|
| `asset/models/dong-son-bronze-plinth.glb` | 3D GLB (`11,472` tris) | `557,200` | `3f68f986a1f4541f18f9c6cbcd17dfd4f2e13dfe6d34409833119ec6f802f929` |
| `asset/seasonal/spring-2027/bronze-drum/drum-plinth-v255.webp` | `593×475` | `140,262` | `1f907b7418940766986bd8ffac10df54da6d42e3359e98a524853a92f35ef215` |
| `docs/evidence/loc-xuan-v2/LX-V2-BRONZE-01/01-3d-glb-cycles-and-relief-proof.webp` | `1440×414` | `113,284` | `80b874c768a02106078a47ea4aabae403049e6038583421c8c1ecf3a8f937c2b` |
| `docs/evidence/loc-xuan-v2/LX-V2-BRONZE-01/02-bronze-plinth-alpha-3grounds.webp` | `1380×414` | `180,614` | `2577b3c74e00aad5e92ec04991d21b59491a1e9c32e0a4ffa977c32c15fba9c9` |
| `docs/evidence/loc-xuan-v2/LX-V2-BRONZE-01/03-hero-bronze-plinth-desktop-mobile.webp` | `1604×473` | `150,234` | `7c85e4042a7bcb3c858ea17d78e06081966324eb90eb1d00a1ac42a2438e32fb` |
