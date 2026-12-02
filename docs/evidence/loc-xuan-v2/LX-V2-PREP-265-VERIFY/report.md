# LỘC XUÂN 2027 — BÁO CÁO HOÀN THIỆN & KIỂM THỬ TRỰC QUAN PREP-265

- **Phạm vi**: Preparation & Visual Verification (`docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/`).
- **Trạng thái cổng sản xuất (Production Gate)**: **`HOLD`** (`sourceComplete: false`). **Chưa** thay thế runtime sản xuất (`src/`, `animation/`, `asset/` giữ nguyên 100% — `git diff src/ animation/ asset/` rỗng hoàn toàn ngoại trừ `D asset/raw.zip` cục bộ có sẵn), **chưa** push/deploy, **chưa** thực hiện `HANDOFF-07`.
- **Baseline đầu vào**: `6b4735205bf494ba3ce5c7ad8ab3080ab5e11057` (đồng bộ từ `origin/main`, kiểm toán `13/13` hash trong `resource-handoff-265/inventory.json`).

---

## 1. Tóm tắt các hạng mục hoàn thiện trong phạm vi PREP-265

1. **Rồng (`visual-resource-lab-265/combined-motion.mjs`, `combined-creatures.mjs`)**:
   - Đưa điểm xuất phát về đúng vùng **bờ đất & sương mây bên trái làng** (kế thừa từ `HERO_WORLD_ANCHORS.groundLaunch`), chấm dứt lỗi rồng trồi lên từ giữa mặt sông ở baseline; kèm soft emergence feathering và sương mặt đất cục bộ (`0–2.6s`).
   - Nâng tỷ lệ hiển thị (`width: 5.8 → 8.2`), thêm góc **đầu dẫn hướng (`headingPitch`)** liên tục C¹ theo vận tốc tiếp tuyến, và bổ sung **chuyển động phụ có độ trễ pha** cho bờm (`rearManeSoft`), 4 chân (`frontLeft/RightLimb`, `hindLeft/RightLimb`) và râu đầu trên đúng mesh 22 đốt đã hiệu chuẩn (`dragonRigData.ts`) — giữ nguyên bảo toàn độ dài xương (`maxBoneLengthError = 7.105e-14`), **`0` triangle flips**, `minAreaRatio = 0.2932`.
   - Chuyển tiếp liên tục C¹ từ intro (`0–8s`) sang quỹ đạo bay tuần hoàn (`8–12s+`, `velocityDelta = 2.044e-6`).
2. **Phượng hoàng (`visual-resource-lab-265/lab.mjs`, `combined-motion.mjs`)**:
   - **Sửa lỗi camera cận cảnh bị lệch khung khi Phượng bay lên** (`lab.mjs` bản cũ gọi `lookAt` trước khi cộng `root.position`, khiến Phượng bị cắt mất nửa thân tại `t = 2.5s`).
   - Bổ sung **4 góc soi cận cảnh (`3/4 bên`, `Mặt dưới cánh`, `Đuôi & gập cánh`, `2 móng sau`)** cộng chế độ **`Cận móng & mái đình`** đặt trực tiếp trong scene 3D Đình Làng để soi trung thực 2 móng sau `Toe4.L`/`Toe4.R` tại `0; 0.65; 1.45; 1.48; 1.50; 1.55s` không dùng mây/khói che phủ.
   - Bổ sung **nối tiếp C¹ liên tục từ `8.0s` sang quỹ đạo ambient (`8–12s+`)** bằng cách giải ngược chính xác pha vỗ cánh `0.52 Hz` lên chu kỳ cuối `[6.246s, 8.0s)` của clip `Phoenix_Takeoff_Full_Candidate` kết hợp quỹ đạo `rootAt(t)` (`velocityDelta = 4.684e-6`, `maxWingbeatPhaseError = 1.776e-15`).
3. **Chim én (`visual-resource-lab-265/combined-motion.mjs`)**:
   - Dùng đúng atlas 32 frame `swallow-layered-cycle-32.webp` (half-texel guard, `0` đảo hình đột ngột).
   - Bổ sung hàm tích phân pha vỗ ↔ lượn **C² đơn điệu tăng ngặt (`swallowFlapGlidePhase`)** neo đúng vào **frame 24 (`phase = 0.75`)** — khung cánh dang ngang phẳng — cho phép mỗi con én vỗ `3–5` nhịp rồi dang cánh lượn êm theo nhịp riêng (`minPhaseStepAt120Hz = +0.00141`, phủ đủ `32/32` frame).
4. **Mặt sông, Mây Á Đông & Sương tự nhiên (`visual-resource-lab-265/lab.mjs`, `index.html`)**:
   - Thay thế mask `linearGradient` cứng bằng **mặt nạ chiếu trực tiếp bề mặt sông 3D thực (`worldAtUV` + `shorelineMask` từ `river-occlusion-reference.mjs`) qua chính `landscape.camera`** trên cả 4 góc máy (`center`, `left`, `right`, `elevated`), kèm chế độ **cache theo `(W, H, camera, view)`** giúp giữ nguyên **59.6–60.0 FPS** và có nút bật/tắt **Hiện mask mặt sông** để kiểm chứng trực quan 1:1.
   - Tách biệt rõ **Mây Á Đông tiền cảnh** (giữ sạch mặt nước, hỗ trợ đối chiếu `PREP-265 Master` vs `Painterly 264 (Ref)` vs `Legacy Cloud OFF`), **Sương thung lũng tự nhiên (`valley-mist-1024x192.png`)**, và bóng tiếp xúc/luồng khí/hạt sáng tiết chế.
   - Bổ sung điều khiển tốc độ **`1.0×` / `0.5×` / `0.25×`**, mốc nhảy nhanh `0; 0.65; 1.45; 1.5; 2; 4.5; 8; 10.5s`, và sửa lỗi Vite load `.ts?raw` + `.webp?url` trong sub-lab `preview-fitted.mjs` (đạt **`0` lỗi console / page / network** trên toàn bộ 4 trang lab).

---

## 2. Kết quả kiểm thử số học vs. trình duyệt (tách biệt rõ ràng)

### 2.1. Kiểm thử số học (Numeric Regression — không đồng nghĩa duyệt mỹ thuật)
- **9/9 script kiểm thử gốc trong `motion-prep-265/`**: PASS (`exit 0`, giữ nguyên 100% các file gốc pin hash trong `inventory.json`).
- **Kiểm thử kết hợp nâng cấp (`combined-test.json`)**:
  - Rồng secondary rig (`0.16 rad`, `181` bước): `flips = 0`, `minAreaRatio = 0.2932`, `maxAreaRatio = 1.8884`, `maxBoneLengthError = 7.105e-14`, `intro→ambient velocityDelta = 2.044e-6`.
  - Chim én 4 con (`7,684` mẫu @ 120 Hz): đủ `32/32` frame, `minPhaseStep = +0.00141`, `glideSamples = 1,697`, `flapSamples = 5,321`.
  - Phượng hoàng ambient C¹ (`t = 8..14s`): `positionDelta = 2.481e-6`, `velocityDelta = 4.684e-6`, `maxWingbeatPhaseError = 1.776e-15`.
- **Production Integrity**: `npx tsc --noEmit` PASS, `npm run build` PASS (`9.71s`), `git diff src/ animation/ asset/` rỗng 100% (chỉ giữ nguyên `D asset/raw.zip` cục bộ có sẵn).

### 2.2. Hiệu năng & Độ ổn định trên trình duyệt thực (Vite + Chrome WebGL)
| Cấu hình | Kích thước Canvas | Draw Calls | Triangles | Frame Time p50 / p95 | Mean FPS | Console / Page / Network Errors |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop `1440×900` | `1389×781` | `40` | `13,098` | `16.7 ms` / `16.9 ms` | **`59.6 FPS`** | `0 / 0 / 0` |
| Mobile `390×844` (`Mobile budget = ON`) | `370×240` | `36` | `13,090` | `16.7 ms` / `16.8 ms` | **`60.0 FPS`** | `0 / 0 / 0` |

### 2.3. Kiểm toán dung lượng & alpha texture ứng viên (`motion-prep-265/`)
- **Cảnh báo bộ nhớ GPU / tải trang (chưa tối ưu cho phân phối runtime)**:
  - `phoenix-lookdev-265/*.png` (9 file PNG chưa nén): tổng **`7.78 MB`** (`3× 1,729 KB` albedo `768×768` + `6× 432.5 KB` normal/ORM `384×384`). Cần chuyển sang WebP/KTX2 trước khi đưa vào runtime.
  - `ornamental-cloud-265/auspicious-cloud-master-1920x360.png`: **`2.70 MB`** PNG chưa nén (`RGBA`, `bMax = 0`).
  - `effects-resource-265/*.png` (5 file Palette PNG `tRNS`): tổng **`942 KB`** (`foreground-cloud` `601 KB` có `bMax = 194` ở mép vì tile X; `contact-shadow`, `golden-mote`, `wing-wake` có `bMax = 0`, alpha sạch).

---

## 3. Bằng chứng hình ảnh & Video chuyển động thực tế

### 3.1. Bảng ảnh chụp kiểm chứng (Screenshots & Close-Ups)
1. **7 mốc bắt buộc (`0; 0.65; 1.45; 1.5; 2; 4.5; 8s`) + chuyển tiếp Ambient (`10.5s`) tại Desktop `1440×900`**:
   - `01-desktop-timestamps-ambient.webp`
2. **Cận cảnh Phượng hoàng 3D (`PBR mới` vs `GLB gốc`, gập cánh `t=0`, bay trên không `t=2.5s`, mặt dưới cánh `Underside`, góc nhìn từ sau `Rear`)**:
   - `02-phoenix-closeup-pbr-underside.webp`
3. **Zoom cận mái Đình Làng & 2 móng sau `Toe4.L`/`Toe4.R` (`0; 0.65; 1.45; 1.48; 1.50; 1.55s`, không dùng khói/mây che lỗi)**:
   - `03-phoenix-claws-roof-zoom.webp`
4. **4 Camera presets (`Center`, `Left`, `Right`, `Elevated`) + Lớp mask chiếu mặt sông 3D + Đối chiếu Mây Á Đông (`PREP-265` vs `Painterly 264` vs `Legacy Cloud OFF`)**:
   - `04-cameras-river-mask-clouds.webp`
5. **Mobile `390×844` (`t=0; 1.5; 4.5s`), Reduced Motion fallback & 3 Sub-Labs (`preview-fitted.html` Rồng/Phượng + Mesh, `FX Texture Lab`, `Vector Valley SVG`)**:
   - `05-mobile-reduced-sublabs.webp`

### 3.2. Video chuyển động thực tế từ trình duyệt (VP9 WebM — tốc độ `1.0×` và `0.25×`)
- **Toàn cảnh `1.0×` (`0.0s → 11.01s`, intro → ambient C¹)**: `motion-1x-full-intro-ambient.webm` (`308.9 KB`, `70 frames @ 16fps`) · Strip: `06-strip-motion-1x-full-intro-ambient.webp`
- **Cận mái đình & nhả 2 móng sau `0.25×` (`0.60s → 2.27s`)**: `motion-025x-phoenix-takeoff-claws.webm` (`284.9 KB`, `47 frames @ 15fps`) · Strip: `06-strip-motion-025x-phoenix-takeoff-claws.webp`
- **Sóng truyền thân Rồng & Chim én vỗ-lượn `0.25×` (`1.35s → 3.31s`)**: `motion-025x-dragon-swallows-flight.webm` (`335.2 KB`, `65 frames @ 15fps`) · Strip: `06-strip-motion-025x-dragon-swallows-flight.webp`

---

## 4. Bảng phân loại trung thực PASS / HOLD cho từng Resource

| Resource / Hạng mục | Trạng thái | Đánh giá trực quan thực tế & Lý do cụ thể |
| --- | :---: | --- |
| **Visual Resource Lab 2.6.5 (`visual-resource-lab-265/`)** | **PASS (Prep QA)** | Chạy thực `59.6 FPS` Desktop / `60.0 FPS` Mobile, `0` console/page/network errors, đủ `1.0×/0.25×`, `0–12s` C¹ ambient, 4 góc máy, 4 góc cận cảnh, cache mask sông 3D. |
| **Rồng 2.5D Fitted Mesh + Choreography (`dragonRigData.ts` + `combined-creatures.mjs`)** | **PASS (Prep 2.5D)** / **HOLD (3D/Multi-angle)** | Xuất hiện mượt từ mây bờ đất trái, đầu dẫn hướng, sóng truyền bảo toàn độ dài (`0` flips, râu/bờm/chân có độ trễ phụ), chuyển tiếp ambient C¹ tốt. Vẫn là mesh 2D một góc nhìn (không xoay góc sâu 3D). |
| **Chim én 32-Frame Atlas + Pha vỗ-lượn (`swallow-layered-cycle-32.webp` + `combined-motion.mjs`)** | **PASS (Prep)** | Alpha sạch (`bMax=0`), đủ 32 frame, nhịp vỗ ↔ lượn C² tại frame 24 tự nhiên không nhảy hình/không lật hình. Ghi nhận nhẹ: góc đơn (single-view) và chồng mép nhỏ ở gốc vai khi cánh đập sâu nhất. |
| **Camera-Projected 3D River Mask (`river-occlusion-reference.mjs` trong lab)** | **PASS (Prep)** | Khớp trực quan 1:1 bờ sông thực ở cả 4 góc máy (`04-cameras-river-mask-clouds.webp`), loại bỏ hoàn toàn mây trang trí trên mặt nước (khắc phục lỗi `HeroLandscapePass` `isCloud` cũ). |
| **FX Accents (`valley-mist`, `contact-shadow`, `wing-wake`, `golden-mote`)** | **PASS (Prep, cần nén)** | Alpha sạch, hỗ trợ chuyển động nhẹ nhàng không over-bloom. Cần chuyển PNG palette sang WebP tối ưu dung lượng trước khi lên production. |
| **Phượng hoàng 3D PBR Materials (`phoenix-lookdev-265/*.png`)** | **HOLD** | Cải thiện rõ rệt so với vật liệu GLB gốc (lông ngực/cánh/mắt công nổi khối hơn), **nhưng**: (1) mặt dưới cánh còn tối dưới đèn bình minh thực (`02-phoenix-closeup-pbr-underside.webp`), (2) 9 file PNG thô chưa nén nặng tới `7.78 MB`. |
| **Phượng hoàng 3D Mesh, Dáng gập cánh & Mái đình (`phoenix-ankle-clearance.glb` + `fit.json`)** | **HOLD (P0)** | Động học hạ thân → mở cánh → đạp chân → nhả móng → bay lên & nối ambient C¹ hoạt động mượt; **tuy nhiên chưa đạt chất lượng mỹ thuật Concept 16**: (1) lông cánh khi gập duỗi thẳng rời như nan quạt cứng (`02`/`03`), (2) đuôi chỉ gồm 3 lá ngắn cứng, thiếu dải lông đuôi mềm dài lượn sóng của Concept 16, (3) **`Toe4.L`/`Toe4.R`** còn `15–16` mẫu overlap thoáng qua (`5.86–6.19 px`) tại `1.454–1.516s`, (4) Đình Làng vẫn là relief 2.5D không có mặt mái 3D khép kín nên zoom cận (`03`) thấy rõ bàn chân hơi tách mép mái. |
| **Phượng hoàng 2D Layered Glide (`phoenix-layered-265/`)** | **HOLD** | Artwork sơn mài bám sát Concept 16 cho pha lượn bay, nhưng chỉ có 1 góc bay ngang — chưa có bộ artwork/pose gập cánh đậu mái, chân và mặt dưới cánh. |
| **Mây Á Đông ứng viên (`ornamental-cloud-265/auspicious-cloud-master-1920x360.png`)** | **HOLD (P0)** | Dù mask sông đã chặn không cho đè lên mặt nước, chất lượng mỹ thuật của chính texture là procedural xoắn tròn nhựa kem-cam cứng (`01`/`04`), không đạt độ mềm sơn mài/vẽ tay của Concept 16 (và nặng `2.70 MB` PNG thô). |
| **Phong cảnh Vector ứng viên (`landscape-master-265/valley-master.svg`)** | **HOLD (P0 — Reject as Main Art)** | Vector mảng phẳng tối giản (`05-mobile-reduced-sublabs.webp`), hoàn toàn chưa đạt chiều sâu và chất liệu hội họa Tết Việt Nam cao cấp của Concept 16. Không sử dụng làm artwork chính. |

---

## 5. Tài nguyên mỹ thuật / mô hình cần hoàn thiện để mở cổng Production

1. **Master phong cảnh sơn mài / hội họa liền mạch (Painterly Continuous Valley Master)** không dính sinh vật/chữ/sản phẩm, tách lớp xa–trung–gần đăng ký đúng camera 3D (thay cho cả tấm cắt ghép cũ lẫn vector SVG `HOLD`), đồng thời xử lý vệt nền trắng phía sau thủy đình ở bộ plate hiện hành.
2. **Mô hình / artwork Phượng hoàng đạt chuẩn Concept 16**: sửa hình khối lông cánh gập uốn cong liền mạch, nâng cấp dải lông đuôi dài mềm mại theo quán tính, làm sáng ấm mặt dưới cánh, bổ sung khối bờ nóc mái Đình Làng 3D khép kín để chân/móng bám thật, và triệt tiêu nốt `5.86–6.19 px` overlap sau nhả móng của `Toe4.L`/`Toe4.R` tại `1.454–1.516s`.
3. **Master Mây Á Đông vẽ tay (Painterly Auspicious Cloud Band)** đồng nhất tông kem-vàng-sơn mài Concept 16, xuất WebP tối ưu dung lượng, thay cho bản procedural `2.70 MB` hiện tại.
4. **Tối ưu nén tài nguyên PBR/FX**: chuyển 9 map `phoenix-lookdev-265/*.png` (`7.78 MB`) và `effects-resource-265/*.png` sang WebP/KTX2 khi được phê duyệt tích hợp runtime.
