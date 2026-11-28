# LX-V2-PHOENIX-01 — Báo cáo Tích hợp Artwork Phượng Hoàng Từ Nguồn Cung Cấp (HANDOFF-02 Stage B / v2.5.5)

- **Checkpoint**: `LX-V2-PHOENIX-01` (`HANDOFF-02.md` Stage B / `ART-SOURCE-GATE-254.md` / `DIRECT-MAIN-253.md` v2.5.5)
- **Trạng thái**: **`PASS`** *(đã tách nền alpha thật từ ảnh nguồn do ChatGPT cung cấp `production-sources/phoenix/03-downstroke-crop.png` ở độ phân giải gốc không upscale, kiểm duyệt 200% trên 3 nền, tích hợp trực tiếp vào `assetRegistry`, `HeroCreatureStage`, `HeroScene`, gỡ hoàn toàn `vietnamese-phoenix.glb` khỏi Hero mặc định, và vượt qua toàn bộ kiểm thử build/Chrome CDP với `0` lỗi)*
- **Base commit (sau Stage A `SOURCE-INTAKE-01`)**: `a98f50581625dfec9eab6e334968ddeac2b04591`
- **Tái sử dụng kỹ thuật có chọn lọc từ bản local cô lập `ac7be924` (`webtet-handoff-253`)**: tái sử dụng cấu trúc gỡ GLB trong `HeroCreatureStage.tsx`, tích hợp `assetRegistry.ts`/`HeroScene.tsx` (bổ sung chặn preload chéo desktop/mobile bằng `isDesktopStage`) và khung kiểm thử CDP/compose. **KHÔNG sử dụng lại artwork tự sinh trước đó** — toàn bộ hình ảnh đến trực tiếp từ `docs/art-references/loc-xuan-v2/production-sources/phoenix/03-downstroke-crop.png`.

---

## 1. Lựa chọn tư thế, Nguồn gốc & Quy trình tách nền trắng bảo vệ lông vàng ngà

- **Nguồn cung cấp đã đối chiếu trực tiếp**:
  - `docs/art-references/loc-xuan-v2/production-sources/phoenix/01-flight-pose-source.png` (`1536×1024`) và các ảnh tách tư thế hướng trái `03-downstroke-crop.png` (`862×473`, SHA-256 `a4337544061d792a88636d757c3ef6bc60c8f3e8d2a2d79e9e6d16c00980dc03`) & `05-turn-crop.png` (`627×573`).
  - Đối chiếu trực tiếp với concept Hero chính thức `16-zodiac-hero-concept.png` và Rồng `DRAGON-03` đang chạy live.
- **Lý do chọn `03-downstroke-crop.png` (`862×473`) làm tư thế triển khai (áp dụng ngoại lệ thử nghiệm native-crop trong `HANDOFF-02.md`, 0% upscale)**:
  - Hướng bay sang **TRÁI** hài hòa đối xứng Long–Phụng với Rồng `DRAGON-03` và hộp quà trung tâm.
  - Độ phân giải ngang gốc **`862 px`** (chủ thể `839 × 450 px`, padded `887 × 498 px` hoàn toàn không phóng to), đạt mật độ điểm ảnh thực **`2.16×`** trên desktop `1440×900` (`410×230 CSS px`), **`2.43×`** trên `1280×720` (`365×205 CSS px`), **`3.04×`** trên `1024×768` (`292×164 CSS px`) và **`4.05×`** trên mobile `390×844` (`640×359` hiển thị ở `158×88 CSS px`).
  - Hai cánh, đầu/mào, chân móng và chùm đuôi chấm mắt ngọc bích tách bạch tự nhiên, không có mảnh lông thừa từ hình lân cận (`dropped = 3` hạt nhiễu nhỏ ngoài rìa) và sẵn sàng trực tiếp cho rig khớp vai–khuỷu–cổ tay trong `PHOENIX-02`.
- **Thuật toán tách nền trắng không hard-key ([source/matte_white_vfx.py](source/matte_white_vfx.py))**:
  - Flood-fill liên thông từ biên ngoài kết hợp nhận diện khe trắng trung tính kín giữa lông sơ cấp, chân móng và dải đuôi, đồng thời bảo vệ hoàn toàn sắc lông vàng ngà ấm (`warm_ivory`).
  - Mở rộng màu nội vùng đục ra dải biên 2px và giải phương trình tuyến tính Porter-Duff khử tràn nền trắng -> **0 viền trắng trên nền sơn son `#350507`, 0 viền tối trên nền kem ngà `#FFF1D6`, giữ 100% mắt ngọc bích và sợi mào mảnh** (xác nhận trực quan ở độ phóng đại 200%).

---

## 2. Thay đổi Runtime

| Tệp | Nội dung thay đổi |
|---|---|
| `asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp` | Asset Phượng hoàng desktop native-crop alpha thật (`887×498`, `123,494 B`, không upscale) |
| `asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-mobile.webp` | Asset Phượng hoàng mobile alpha thật (`640×359`, `80,636 B`) |
| `asset/assetRegistry.ts` | Đăng ký `ASSET_REGISTRY.phoenix.poster` & `mobile` cùng provenance minh bạch (`Supplied Native Crop / Alpha WebP`); `preloadDecorativeAssets()` chỉ preload đúng phiên bản theo breakpoint |
| `src/ui/scene/HeroCreatureStage.tsx` | Gỡ bỏ hoàn toàn tải `vietnamese-phoenix.glb`, `GLTFLoader`, `RoomEnvironment` khỏi Hero mặc định; giữ nguyên Pass 1 `DragonWebGLOverlay` trong 1 WebGL context duy nhất (`HeroCreatureStage` chunk giảm còn `7.41 kB` / `3.13 kB` gzip) |
| `src/ui/scene/HeroScene.tsx` | Gắn Phượng hoàng `PHOENIX-01` trên desktop (`isDesktopStage`, `right-[1.8%] top-[12.5%] w-[28.5vw] max-w-[425px]`) và mobile (`!isDesktopStage`, `-right-2 -top-2 w-[45%]`), chặn tải chéo ảnh giữa desktop & mobile, tuân thủ `layers.phoenix` & `phoenix.scale` kể cả khi pause/tĩnh |

---

## 3. Bằng chứng trực quan

### 3.1. Bảng duyệt Alpha 3 nền (Đỏ son · Xám trung tính · Kem ngà)
![Bảng duyệt alpha Phượng hoàng nguồn cung cấp trên 3 nền](prepared/alpha-review.webp)

### 3.2. Kiểm duyệt phóng đại 200% (Đầu/Mào · Lông cánh sơ cấp · Đuôi & Mắt ngọc bích)
![Kiểm duyệt phóng đại 200 phần trăm rìa alpha trên đỏ son và kem ngà](prepared/alpha-200-audit.webp)

### 3.3. So sánh Concept 16 · Nguồn cung cấp `03` RGB · Phượng GLB cũ · `PHOENIX-01` mới
![So sánh concept 16, nguồn 03, phượng cũ và phượng mới](01-reference-vs-old-vs-new.webp)

### 3.4. Toàn thân 1:1 gốc trên nền sơn son `#350507`
![Toàn thân Phượng hoàng 1:1 không upscale trên sơn son](02-phoenix-full-burgundy.webp)

### 3.5. Cận cảnh đầu, mỏ, cánh và đuôi mắt ngọc bích
![Cận cảnh đầu, cánh và đuôi Phượng hoàng](03-phoenix-head-wing-tail-detail.webp)

### 3.6. Ảnh chụp thực tế trong Hero Production (`1440×900`, `1280×720`, `390×844`) cùng Rồng `DRAGON-03`
![Ảnh chụp Hero thực tế desktop và mobile sau PHOENIX-01](04-hero-live-integration-desktop-mobile.webp)

---

## 4. Kết quả kiểm thử tự động & trình duyệt thực (Production `vite preview`)

| Lệnh / Kiểm thử | Exit Code | Kết quả thực đo |
|---|---|---|
| `matte_white_vfx.py` + `prepare_phoenix_supplied.py` | `0` | Subject `839×450`, `dropped = 3`, `upscaled = false`, tạo đủ master/hero/mobile/alpha-review/alpha-200-audit + `manifest.json` |
| `npm run typecheck` (`tsc --noEmit`) | `0` | `0` lỗi TypeScript |
| `npm run build` (`tsc --noEmit && vite build`) | `0` | Build `dist/` sạch (`HeroCreatureStage` `7.41 kB` / `3.13 kB` gzip) |
| Chrome Headless CDP QA (`1440×900`, `1280×720`, `1024×768`, `reduced-motion`, `390×844`) | `0` | **`0` console errors, `0` page exceptions, `0` failed requests**; **`0` request `vietnamese-phoenix*.glb` & `vietnamese-dragon*.glb`**; desktop CHỈ tải `phoenix-artwork-v255-hero.webp` (1 file), mobile CHỈ tải `phoenix-artwork-v255-mobile.webp` (1 file); toàn bộ 5 viewport `phoenixLoaded = true`, `clipped = false`, `navOverlap = 0`, `ctaOverlap = 0`; `DRAGON-03` giữ nguyên `webgl-mesh` trên desktop và `static-poster` khi reduced-motion |

---

## 5. Giới hạn còn tồn tại (Báo cáo trung thực)

1. **Nguồn là native crop `862×473` (dưới ngưỡng master độc lập lý tưởng `>=1200px`)**: tuân thủ ngoại lệ có giới hạn trong `HANDOFF-02.md` — tuyệt đối không upscale và giới hạn bề rộng hiển thị tối đa `425px` CSS để giữ mật độ `>= 2.08×` Retina. Khi có bản standalone master `>=1200px` từ ChatGPT/chủ sở hữu, có thể thay thế 1-1 ngay trên cùng pipeline.
2. **Chưa có chuyển động vỗ cánh / uốn đuôi thực tế trong Stage B**: ảnh hiện là artwork tĩnh chạy cùng parallax tổng của Hero; chuyển động vỗ cánh khớp vai–khuỷu–cổ tay và độ trễ đuôi được triển khai kế tiếp ở Stage C (`PHOENIX-02`).
3. **Trình duyệt chưa kiểm thử**: mới xác thực trên Chrome Windows; Firefox, Safari/iOS WebKit và thiết bị di động vật lý chưa kiểm thử riêng (`NOT_VERIFIED`).

---

## 6. Danh mục tệp & Mã băm SHA-256

| Tệp | Kích thước | Dung lượng (bytes) | SHA-256 |
|---|---:|---:|---|
| `asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp` | `887×498` | `123,494` | `eb50fceccde3a4b73eebe0160405495b0578a24b0f7fec1d9df7ddcc6e35e477` |
| `asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-mobile.webp` | `640×359` | `80,636` | `d42d42a6bce6a55784dc453fc600c940041316e0696a6857f499de4ead652726` |
| `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-01/prepared/phoenix-master.webp` | `887×498` | `305,002` | `9682fc4133c691c08f71b9b2552d4ea415df1c715af30f37c7d08a4dd0402255` |
| `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-01/prepared/alpha-review.webp` | `1560×456` | `92,026` | `db5e804cc117c78161b8fd1f742a6fb31757ff19697cca6b75cd2e056788c9c3` |
| `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-01/prepared/alpha-200-audit.webp` | `1320×710` | `218,998` | `0e3b6c8930d26896e64938f35e03d8ffbc023385b682dcd8b24c0c56b3c242ab` |
| `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-01/01-reference-vs-old-vs-new.webp` | `1760×414` | `112,866` | `ab0eb618a7521c486703d4572ad46ef9b653dde70887096b975aa19c87092d31` |
| `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-01/02-phoenix-full-burgundy.webp` | `967×594` | `101,408` | `c9cf2e3bfc0f86e1e427af77b01094b49b6f38f2e6c95fc5dc1956a5776f3ce2` |
| `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-01/03-phoenix-head-wing-tail-detail.webp` | `1380×414` | `105,948` | `13543ca72c8ffcffa9507756c5a958a5062a43337f15ddf6d15a7e18e51d23e4` |
| `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-01/04-hero-live-integration-desktop-mobile.webp` | `1072×1186` | `243,896` | `8f5f897a2a75a36c104eb2c741c17513ebe796fb36b11529279c7fce7cfafa5a` |
