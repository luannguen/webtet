# LX-V2-SWALLOW-01 — Báo cáo Đàn Chim Én Xuân Chân Thực & Phân tách Biểu tượng Chim Lạc (HANDOFF-02 Stage D / v2.5.5)

- **Checkpoint**: `LX-V2-SWALLOW-01` (`HANDOFF-02.md` Stage D / `NEXT-CHECKPOINTS-252.md` / `DIRECT-MAIN-253.md` v2.5.5)
- **Trạng thái**: **`PASS`** *(đã tách nền alpha thật bảo vệ 100% bụng trắng ngà từ bộ ảnh nguồn ChatGPT cung cấp `production-sources/swallow/02..05-*.png`, căn chỉnh đồng tâm theo trục mắt–thân–đuôi vào atlas `1280×640` (`4×2`, `320×320`/ô) gồm chu kỳ vỗ cánh 6 khung mượt + tư thế lượn + nghiêng cánh rẽ hướng, phân tầng chiều sâu 3D trong `SwallowFlock.ts`, giữ tách bạch hoàn toàn biểu tượng Chim Lạc Đông Sơn màu đồng cổ ở tầng trời xa, và vượt qua toàn bộ kiểm thử build/Chrome CDP `0` lỗi)*
- **Base commit (sau Stage C `PHOENIX-02`)**: `c366e01dcda395c897e6b0b61cef67745a755dcd`
- **Nguồn cung cấp đã dùng**: `docs/art-references/loc-xuan-v2/production-sources/swallow/02-upstroke-crop.png`, `03-downstroke-crop.png`, `04-glide-crop.png`, `05-bank-crop.png` (KHÔNG tự sáng tạo lại chim, KHÔNG dùng hình khối procedural sơ sài, KHÔNG lật ngẫu nhiên giữa các góc nhìn lệch trục).

---

## 1. Xử lý Alpha bảo vệ bụng trắng & Căn chỉnh Atlas 8 ô đồng trục

- **Bảo toàn bụng trắng ngà (`matte_white_vfx.py --subject swallow`)**: dùng flood-fill liên thông nghiêm ngặt từ biên ngoài trên vùng trắng trung tính thuần (`min_rgb > 0.966`, `sat < 0.026`), **không đục lỗ trắng bên trong thân**, kết hợp khử tràn màu Porter-Duff ở dải biên 2px -> **100% bụng trắng ngà được giữ nguyên vẹn**, **0 viền trắng trên sơn son `#350507`, 0 viền tối trên kem ngà `#FFF1D6`**.
- **Căn chỉnh đồng trục thân–mắt (`build_swallow_atlas_255.py`)**:
  - Chuẩn hóa cả 3 tư thế cùng góc nhìn hướng phải (`02` nâng cánh, `04` giang ngang lượn, `03` đập xuống) và tư thế nghiêng rẽ (`05`, đảo trục ngang sang phải theo quy ước atlas) về cùng độ dài thân (`88px`) và cùng tâm neo mắt `(198, 148)` trong mỗi ô `320×320`.
  - Bổ sung 3 ô trung gian biến dạng cánh mềm quanh khớp vai từ ô `04` (giữ cứng 100% đầu/họng đỏ/bụng trắng/đuôi chẻ) để chu kỳ vỗ 6 khung (`0 → 1 → 2 → 3 → 4 → 5`) mượt mà tự nhiên, tránh giật hình giữa các bước.
- **Nâng cấp `SwallowFlock.ts` & `BirdsAndPetalsLayer.tsx`**:
  - Phân tầng chiều sâu 3D (`depth ∈ [0.38..0.95]`, sắp xếp painter's order chim xa vẽ trước chim gần vẽ sau), tỉ lệ kích thước & độ mờ khí quyển biến đổi mượt theo cung bay và độ cao.
  - Nhịp bay thực tế của chim én (luân phiên vỗ cánh nhanh → lượn dài mềm mại → nghiêng cánh khi rẽ hướng), giới hạn `4` chim trên desktop và `2` chim trên mobile, khóa an toàn ngoài vùng chữ & CTA (`x < 43.5%`), hiển thị tư thế lượn thanh thoát trong chế độ `prefers-reduced-motion`.
  - **Phân biệt rõ Chim Én & Chim Lạc**: Chim Én tự nhiên có lưng xanh ánh thép, họng đỏ gạch, bụng trắng ngà, đuôi chẻ bay gần–trung cảnh; biểu tượng **Chim Lạc Đông Sơn** (`LacBirdFormation`) giữ nguyên dáng đồng cổ mờ nhẹ bay rất chậm ở tầng trời xa phía trên trống đồng.

---

## 2. Bằng chứng trực quan & Chuyển động thực tế

### 2.1. Bảng 8 ô Atlas Chim Én đã căn chỉnh đồng trục (`1280×640`, `320×320`/ô)
![Bảng 8 ô atlas chim én đã căn chỉnh đồng trục](01-swallow-atlas-contact-sheet.webp)

### 2.2. Duyệt Alpha 3 nền chứng minh bảo toàn 100% bụng trắng ngà
![Duyệt alpha chim én trên 3 nền bảo toàn bụng trắng](02-swallow-alpha-3grounds.webp)

### 2.3. Vòng lặp vỗ cánh 6 khung đồng trục (Animated GIF)
![Vòng lặp vỗ cánh 6 khung đồng trục của chim én](03-swallow-flap-loop.gif)

### 2.4. Clip đàn Chim Én bay lượn thực tế trong Hero cùng Rồng & Phượng (16 khung hình Chrome thực)
![Clip đàn chim én bay thực tế trên bầu trời Hero](05-hero-swallow-flight-clip.gif)

### 2.5. Ảnh chụp Hero thực tế Desktop (`1440×900`) · Reduced Motion · Mobile (`390×844`)
![Ảnh chụp Hero thực tế đàn chim én trên desktop, reduced motion và mobile](04-hero-swallow-flock-desktop-mobile.webp)

---

## 3. Kết quả kiểm thử & Danh mục SHA-256

- `npm run typecheck`: **`exit 0`** (`0` lỗi TS)
- `npm run build`: **`exit 0`** (`swallow-atlas-v255.webp` `85.72 kB`, `index.js` `471.68 kB`)
- Chrome Headless CDP QA (`vite preview`): **`exit 0`** — **`0` console errors, `0` page exceptions, `0` failed requests**, `swallow-atlas-v255.webp` tải thành công, **`0` request GLB sinh vật cũ (`vietnamese-swallow/phoenix/dragon.glb`)**, `DRAGON-03` & `PHOENIX-02` không hồi quy.

| Tệp | Kích thước | Dung lượng (bytes) | SHA-256 |
|---|---:|---:|---|
| `asset/seasonal/spring-2027/swallows/swallow-atlas-v255.webp` | `1280×640` | `85,718` | `0624618c90ab339e1ec9cf1d2fa959c2d87ac4939e4743e56cb9f4b585bd5bb6` |
| `docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/01-swallow-atlas-contact-sheet.webp` | `1280×696` | `56,570` | `c9ae9f69d015f1d203a44630a4711cc46100a97400bcc5d21b9f0279499c35bd` |
| `docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/02-swallow-alpha-3grounds.webp` | `1020×360` | `30,108` | `68e9f9adb1dcb3dc389a9765411050f27dc57500cc9405e21be8df09ebac726b` |
| `docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/03-swallow-flap-loop.gif` | `320×320` (`6` frames) | `67,714` | `a4cdaf282cac59945482bfccba9ac3200ac8afe1b64b97bd0c0cbd62244a2898` |
| `docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/04-hero-swallow-flock-desktop-mobile.webp` | `1604×473` | `158,860` | `81869c28ad9b6c8e19859f137d22d0e867c2ffd29baddfc7dfe22d7686698ef3` |
| `docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/05-hero-swallow-flight-clip.gif` | `520×384` (`16` frames) | `1,719,528` | `c68841b3dea2e2036187e3cd3534d297c9c8b977c8a4d8ae1ebfc74f9b6a6a96` |
