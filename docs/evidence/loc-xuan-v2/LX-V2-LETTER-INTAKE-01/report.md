# LX-V2-LETTER-INTAKE-01 — Báo cáo Nhập kho, Kiểm duyệt Nguồn & QA Prototype Độc Lập Bộ Thư Tay (`letter-257` + `letter-ui-258`)

- **Checkpoint**: `LX-V2-LETTER-INTAKE-01` (v2.5.8 — `LETTER-INTAKE-01.md` / `LETTER-SOURCE-01.md` / `ART-SOURCE-GATE-254.md` / `DIRECT-MAIN-253.md`)
- **Trạng thái**: **`SOURCE_INTAKE_PASS`** *(chỉ hoàn tất nhập kho chuẩn hóa tài nguyên nguồn, kiểm duyệt SHA-256/alpha/SVG/font và kiểm thử prototype độc lập trên trình duyệt; **KHÔNG phải** hoàn thành tính năng đặt quà bằng thư tay `LETTER-IMPLEMENT-01` / `LETTER-01`, **0 chỉnh sửa runtime**, chưa thay thế form đặt hàng hiện tại, chưa triển khai `HANDOFF-03`)*
- **Base commit (`origin/main`)**: `6338c0c7d4f7e9271e985b51776651dd5797dab0`
- **Hai thư mục nguồn chuẩn hóa trên Git (giữ nguyên 100% byte & SHA-256 gốc)**:
  1. `docs/art-references/loc-xuan-v2/production-sources/letter-257/` (`15` asset nguồn: `11` PNG + `4` SVG, cộng `manifest.json` + `README.md` = **`17` tệp**)
  2. `docs/art-references/loc-xuan-v2/production-sources/letter-ui-258/` (`10` bản ghi manifest gồm `README.md`, cộng `manifest.json` = **`11` tệp**)
- **Công cụ kiểm chứng có thể tái lập**: [tools/audit_letter_intake_258.py](tools/audit_letter_intake_258.py) & [tools/qa_prototype_258_cdp.mjs](tools/qa_prototype_258_cdp.mjs) (chỉ đọc nguồn, không sửa bất kỳ tệp gốc hay runtime nào).

---

## 1. Kết quả kiểm tra Manifest, SHA-256 & Toàn vẹn Thư viện trước đó

- **Lệnh kiểm định**: `python docs/evidence/loc-xuan-v2/LX-V2-LETTER-INTAKE-01/tools/audit_letter_intake_258.py` (`exit 0`)
- **Kết quả**: **`VERIFIED_LETTER_257_17FILES_OK | VERIFIED_LETTER_UI_258_11FILES_OK | VERIFIED_PRIOR_16_19_10_FONTS_OK`**
  - `letter-257/`: khớp 100% `17/17` tệp (`15/15` bản ghi manifest về dung lượng byte, SHA-256, kích thước `W×H`, mode màu, `alpha_extrema`, giải mã PNG và parse XML SVG), `0` tệp ZIP / wrapper lồng nhau / font nhân bản.
  - `letter-ui-258/`: khớp 100% `11/11` tệp (`10/10` bản ghi manifest về dung lượng byte, SHA-256, kích thước `W×H`, mode, `alpha_extrema`, parse JSON `layout.json`, parse XML SVG), `node --check prototype/demo.js` **`exit 0`**, toàn bộ **`20/20`** đường dẫn tương đối giữa `letter-ui-258` và thư mục anh em `../letter-257/` & `asset/fonts/letter/letter-fonts.css` phân giải tồn tại chính xác.
  - **Thư viện trước đó & tài nguyên đang chạy giữ nguyên 100% byte-for-byte**:
    - `16` ảnh concept (`docs/art-references/loc-xuan-v2/manifest.json`, xác nhận `15-handwritten-order-concept.png` SHA-256 `3f11aa9757823dfd355b575bd5c15036de76b1e2f2fd0a822cfda2ac14dbfb81`)
    - `19` ảnh nguồn 2.5.4 (`production-sources/manifest.json`)
    - `10` ảnh supplement 2.5.6 (`production-sources/supplement-256/manifest.json`)
    - Artwork runtime hiện hữu: Rồng (`dragon-artwork-v243-hero.webp`), Phượng (`phoenix-artwork-v255-hero.webp`), Chim én (`swallow-atlas-v255.webp`), Bệ trống đồng (`drum-plinth-v255.webp` + `dong-son-bronze-plinth.glb`) đều nguyên vẹn.
    - **Bằng chứng runtime không bị thay đổi**: `git diff origin/main -- src/ animation/ asset/ package.json package-lock.json vite.config.ts tsconfig.json` trả về **rỗng (`0` dòng thay đổi)**; `git ls-files --others --exclude-standard src/ animation/ asset/` trả về **rỗng**.

---

## 2. Danh sách đầy đủ Tài nguyên & Phân loại chính thức (`0` Production-Certified Asset)

### 2.1. Bộ `letter-257/` (`15` asset nguồn + `manifest.json` + `README.md`)

| Đường dẫn (`letter-257/...`) | Định dạng & Kích thước | Dung lượng (B) | SHA-256 | Phân loại chính thức |
|---|---|---:|---|---|
| `reference/01-artwork-sheet.png` | PNG `RGBA` `1536×1024` | `2,848,375` | `86002ed8c262de8bc2a87416a580369aa9549459ae201c8ffa0b632405396d3d` | **Artwork nguồn gốc / Provenance** (tuyệt đối không runtime) |
| `paper/01-blank-letter-reference.png` | PNG `RGBA` `479×377` | `357,298` | `526b32a928a1d8962f1e364bf712e36e937b74b9d61966ca65eb10ecd9b53a4b` | **Ảnh tham chiếu** (giấy vuông cố định, không làm nền form) |
| `paper/02-paper-fiber-tile.png` | PNG `RGB` `520×244` | `184,192` | `3197f22f089d55b0d0f6eb0a2892ac69ec2d8a3a4fe34bf497c3ed1809c85386` | **Artwork ứng viên** (tile sợi giấy lặp; không upscale) |
| `envelope/01-open-reference.png` | PNG `RGBA` `288×359` | `207,353` | `2adf6ab9ab4e49db07e19faca22509576b440b57b40066141d5c1ec6875b0cbe` | **Ảnh tham chiếu** (có mảnh tua vàng rơi góc trái-dưới & cắt biên trái `27px`) |
| `envelope/02-closed-reference.png` | PNG `RGBA` `321×277` | `187,829` | `1f2db964bd7e51a68d30235e3e9838cb80b62a8794c1291b9dda41965c6a86e3` | **Ảnh tham chiếu** (đã có sẵn dấu "Lộc" & tua đỏ nướng trong ảnh) |
| `envelope/03-back.svg` | SVG `viewBox 0 0 800 480` | `915` | `ba58733037a9064de3535cb592cc63f0801bdac4e9a1a74c866bd2dc7aa631ce` | **Layer kỹ thuật vector ứng viên** (mặt lưng phong bì) |
| `envelope/04-front-pocket.svg` | SVG `viewBox 0 0 800 480` | `947` | `53ef2826545b7448acee3e98cb996333264114ae35c4542c5c835e845f3b2e84` | **Layer kỹ thuật vector ứng viên** (túi trước phong bì) |
| `envelope/05-flap.svg` | SVG `viewBox 0 0 800 300` | `896` | `a6ea4466ffdedc9755ea4655fd477620e07ee30122cc8c93ae240af6c0fd6da1` | **Layer kỹ thuật vector ứng viên** (nắp phong bì, bản lề `y=9`) |
| `pen/01-fountain-pen-nib.png` | PNG `RGBA` `553×93` | `98,314` | `9f65b97132b41a8dc8d2205c6e9cc3eb926411dc2b44af7d8f7bea90435bd1e9` | **Artwork ứng viên** (bút máy mở nắp; cần hiệu chuẩn ngòi chính xác) |
| `pen/02-cap.png` | PNG `RGBA` `250×79` | `44,101` | `2fd387cd4d3b2791dc282daa5f92dac5f1eeb03149e3a8c2363143a5d60d4047` | **Artwork ứng viên tùy chọn** (nắp bút rời) |
| `decor/01-peach-branch.png` | PNG `RGBA` `283×92` | `52,604` | `d9721f863bc1491fad70a42dcc6f489d6009d18f35b9b6c13c770ebc41d530cb` | **Artwork ứng viên** (cành đào; sạch trên kem, có quầng sáng nhẹ trên nền tối) |
| `decor/02-apricot-branch.png` | PNG `RGBA` `320×99` | `55,879` | `e868243dcf68aaab864df1bd7337358cec9b7c5ec9c53f93a98ed3f01cdcaf29` | **Artwork ứng viên** (cành mai; có cánh rời, chạm biên trái `12px`) |
| `decor/03-gold-cloud-ornament.png` | PNG `RGBA` `164×82` | `27,580` | `cb65881595d7e18f6749f1e0c08731468784db73c3946e84334954654aca0ed6` | **Artwork ứng viên** (mây vàng góc; quầng sáng nhẹ trên nền tối) |
| `seal/01-red-loc-stamp-reference.png` | PNG `RGBA` `126×110` | `22,501` | `c896215ef6a5d9d8ea21413eea31fe71baa3645f519c281020bb64ac6e340596` | **Ảnh tham chiếu** (triện mực chữ "Lộc", không phải dấu sáp dê) |
| `seal/02-goat-wax-seal.svg` | SVG `viewBox 0 0 160 160` | `1,300` | `37530e9ed1aeb8bdfa3f2273b4ab3bffbe2ad1a1011710c4e6bb09d7bcbeca0e` | **Layer kỹ thuật vector ứng viên** (dấu sáp linh vật dê quay trái cách điệu) |

### 2.2. Bộ `letter-ui-258/` (`10` bản ghi manifest + `manifest.json`)

| Đường dẫn (`letter-ui-258/...`) | Định dạng & Kích thước | Dung lượng (B) | SHA-256 | Phân loại chính thức |
|---|---|---:|---|---|
| `art/01-title-calligraphy.png` | PNG `RGBA` `554×146` | `45,913` | `8c184d0dc2e91037cd7bfc2290b136051013213f05634758074371c2e2446194` | **Artwork ứng viên tiêu đề** (tách từ Concept 15 `[426,112,980,258]`; buộc đi kèm semantic `<h2>` & fallback) |
| `art/02-product-preview-concept-only.webp` | WebP `RGBA` `347×244` | `30,970` | `771933ce965fd7ad67e855916dcb1ecbc7f702dfec202e2998cb75a18dadf2c6` | **KHÔNG ĐỦ ĐIỀU KIỆN PRODUCTION (Design-only)** — hộp chữ nhật bị khoét góc phải-trên, chỉ minh họa Sơn Son; runtime bắt buộc lấy ảnh catalog |
| `art/03-paper-corner.svg` | SVG `viewBox 0 0 140 140` | `456` | `5b649bb6803c2fa0a7163bbd25bdaa271e6c62cb7ebd58bea7aee4b1e073e908` | **Layer kỹ thuật vector ứng viên** (hoa văn góc giấy chỉnh sửa được) |
| `art/04-receipt-divider.svg` | SVG `viewBox 0 0 320 14` | `275` | `5527f6aad77f1d7189f9c8643733b619115a37624a68763a44d7558917f7d7bb` | **Layer kỹ thuật vector ứng viên** (đường phân cách phiếu đặt quà) |
| `previews/01-desktop-art-layout.jpg` | JPG `RGB` `1440×900` | `408,031` | `2866a4f885952ae858a94515565bcdfbea6475854dd77a935680952d2c09d20b` | **Ảnh tham chiếu bố cục (Design-only)** — ghép PIL, không phải screenshot runtime |
| `layout.json` | JSON | `1,662` | `40211853d9c5a8038061268233fb3e4cfcd37e4e95062ba6f11446b0743f7cc2` | **Tài liệu đặc tả bố cục (Documentation)** |
| `README.md` | Markdown | `2,618` | `c3bf9109a1c66a6d36c8a402155f879bc913cc93bb2475744db4bd225f5c26bc` | **Tài liệu hướng dẫn (Documentation)** |
| `prototype/index.html` | HTML | `4,966` | `2cf0d4ebe46d37dc1750172ea59fbba7353a4ec3097b573255a326d28262c1af` | **Prototype tương tác độc lập (KHÔNG phải production code)** |
| `prototype/style.css` | CSS | `6,831` | `0f3203666f5ebfbefd245ca54ed6e50666cb0c4ee3ada66e9c9fc71523311ce7` | **Prototype tương tác độc lập (KHÔNG phải production code)** |
| `prototype/demo.js` | JavaScript | `5,071` | `c37d800dc47c9ec0b6e535a6a7f8f14e1ae056974419c45a8d4624f6650744d3` | **Prototype tương tác độc lập (KHÔNG phải production code)** |

---

## 3. Kiểm duyệt Alpha 4 nền, Phóng đại 200%, Điểm Ngòi Bút 400% & Tile Giấy Dó

### 3.1. Duyệt Alpha 4 nền (`#350507`, `#153A36`, `#2A2A2A`, `#FFF1D6`) — Bộ `letter-257`
![Kiểm duyệt alpha 4 nền bộ letter-257](01-letter-257-alpha-4grounds-audit.webp)

### 3.2. Duyệt Alpha 4 nền — Tiêu đề thư pháp `letter-ui-258`, Thumbnail Concept & Giấy mẫu
![Kiểm duyệt alpha 4 nền tiêu đề thư pháp và tài nguyên letter-ui-258](02-letter-ui-258-title-and-art-4grounds-audit.webp)

### 3.3. Soi cận cảnh 200%, Điểm ngòi bút 400% & Thử lặp `2×2` Tile giấy dó
![Soi 200 phần trăm mép ảnh, hiệu chuẩn ngòi bút 400 phần trăm và thử lặp 2x2 giấy dó](03-edge-200pct-nib-and-tile-audit.webp)

### 3.4. Các phát hiện kỹ thuật then chốt từ kiểm duyệt trực quan & số liệu

1. **Tọa độ ngòi bút máy (`pen/01-fountain-pen-nib.png`, `553×93` RGBA)**:
   - Điểm ứng viên trong manifest `(8, 78)` nằm trên mép anti-alias cực mờ (`alpha = 2`).
   - Điểm đầu tiên nhìn thấy rõ (`a >= 16`) ở `(9, 76.5)`, `a >= 64` ở **`(10, 76)`**, và điểm kim loại đặc đầu ngòi (`a >= 128`) ở **`(13, 75)`** (chứng minh trực quan bằng vòng tròn xanh dương trên ảnh phóng đại `400%`). Khi tích hợp `LETTER-IMPLEMENT-01`, nên dùng tâm neo **`(10..12, 75.5..76)`** thay vì `(8, 78)` để mũi ngòi chạm sát baseline dòng chữ mà không bị hở 2–5px.
   - Bút rất sạch trên cả 4 nền (`edgeTouch = 0` cả 4 cạnh, `low_res = 1.94%`).
2. **Tiêu đề thư pháp `art/01-title-calligraphy.png` (`554×146` RGBA)**:
   - Xác minh chính tả & đủ toàn bộ dấu tiếng Việt: **`“Thư gửi Lộc Xuân”`** sắc nét, không đứt nét, đúng nguồn gốc tách từ Concept 15 (`3f11aa97...`).
   - Rất sạch trên nền giấy kem `#FFF1D6` (`low_res = 0.26%`, có `2–3` hạt nhiễu đỏ cực nhỏ sát rìa dưới-phải và chạm nhẹ `L=3, R=4`). **Chỉ đặt trên nền giấy kem**, không đặt lên nền đỏ tối vì tương phản thấp. Không phóng to vượt độ phân giải gốc `554×146`.
3. **Hoa đào, hoa mai & mây vàng (`decor/01..03`)**:
   - Trên nền giấy kem `#FFF1D6`: rất tự nhiên, hòa hợp.
   - Trên nền tối (`#350507`, `#153A36`, `#2A2A2A`): thấy rõ quầng sáng kem mỏng quanh cánh hoa/mây (`low_res = 1.58%..3.18%`), đồng thời `01-peach` chạm nhẹ cạnh trên (`5px`), `02-apricot` chạm cạnh trái (`12px`), `03-gold-cloud` chạm nhẹ trái (`5px`). Cần giữ chủ yếu trong vùng giấy sáng hoặc khử tràn viền sáng trước khi cho trồi ra nền đỏ tối.
4. **Texture giấy dó lặp (`paper/02-paper-fiber-tile.png`, `520×244` RGB)**:
   - Tiếp giáp biên toán học đạt **`LR_MAE = 0.0`**, **`TB_MAE = 0.0`** (không có vạch cắt cạnh).
   - Tuy nhiên do tạo bằng đối xứng gương (`mirror-extended`), khi ghép lưới `2×2` diện tích lớn có thể nhìn thấy vết phản chiếu đối xứng nhẹ ở trục giữa & 1 chấm sợi sẫm lặp đối xứng — phù hợp dùng làm lớp vân nhẹ có phủ màu kem đồng đều.
5. **Phong bì tham chiếu (`envelope/01-open-reference.png`)**: phát hiện có mảnh tua vàng nhỏ sót ở góc trái-dưới và chạm biên trái `27px` -> giữ nghiêm ngặt vai trò tham chiếu.

---

## 4. Kiểm tra 6 tệp SVG (`letter-257` × 4 + `letter-ui-258` × 2)

![Render thực tế cả 6 tệp SVG trong Chrome cùng tổ hợp 3 lớp phong bì](04-svg-6assets-render-audit.webp)

- **An toàn & khả năng chỉnh sửa**: cả **6/6 SVG** parse XML hợp lệ, **`0` `<script>`**, **`0` thuộc tính sự kiện `on*`**, **`0` liên kết ngoài `http(s)`**, cấu trúc vector gọn chỉnh sửa trực tiếp được.
- **Hệ tọa độ & bản lề nắp phong bì**:
  - `envelope/03-back.svg` (`viewBox 0 0 800 480`), `04-front-pocket.svg` (`0 0 800 480`), `05-flap.svg` (`0 0 800 300`, đường bản lề đỉnh `M9 9H791` -> **`y = 9`**) khớp khít 100% khi chồng 3 lớp trên cùng khung tọa độ `800px` (ô số 6 trên ảnh render Chrome).
  - **Cảnh báo tích hợp cho `LETTER-IMPLEMENT-01`**: cả 3 tệp SVG phong bì dùng **trùng `<defs>` ID (`#red`, `#gold`, `#motif`)** — hiển thị bình thường qua thẻ `<img>`, nhưng nếu nhúng inline `<svg>` vào cùng DOM thì **bắt buộc đổi tên ID** để tránh xung đột gradient/pattern.
  - Về mỹ thuật: 3 lớp SVG phong bì là lớp kỹ thuật tối giản (gấm chìm nhẹ, viền vàng phẳng), chưa giàu chi tiết thêu nổi như ảnh tham chiếu `01/02-reference.png`; dấu sáp `02-goat-wax-seal.svg` (`160×160`) rõ hình dê quay trái cách điệu; `03-paper-corner.svg` (`140×140`) & `04-receipt-divider.svg` (`320×14`) sắc nét.

---

## 5. Kiểm tra Font chữ hiện có (`asset/fonts/letter/`)

Xác nhận toàn bộ **6 tệp trong `asset/fonts/letter/` giữ nguyên 100% không sửa, không trùng lặp** trong `letter-257/` hay `letter-ui-258/`:

| Tệp (`asset/fonts/letter/...`) | Dung lượng (B) | Git Blob SHA-1 | SHA-256 | Trạng thái |
|---|---:|---|---|---|
| `KolkerBrush-Regular.ttf` | `268,272` | `f2d5f2712cb1871548de8bb66adf7b7462492ab7` | `c8ee0731b7d85eb24355e59d29f64971c7a6e06b652398e635b326c897d22a6c` | Khớp 100% upstream Google Fonts (`README.md`) |
| `PlaywriteVN-Variable.ttf` | `340,324` | `84c2db70686f333871026d9f2334830ecae9b620` | `78f5c79540905212a31e75c9615080f18dc8cc0be39a9807be5b3818a9742399` | Khớp 100% upstream Google Fonts (`README.md`) |
| `OFL-KolkerBrush.txt` | `4,491` | Nguyên vẹn | Khớp gốc | Giấy phép SIL OFL 1.1 đầy đủ |
| `OFL-PlaywriteVN.txt` | `4,486` | Nguyên vẹn | Khớp gốc | Giấy phép SIL OFL 1.1 đầy đủ |
| `letter-fonts.css` | `1,528` | Nguyên vẹn | Khớp gốc | Scoped `.lx-order-letter`, lazy-load riêng cho hộp thư |
| `README.md` | `3,305` | Nguyên vẹn | Khớp gốc | Ghi rõ kiểm thử glyph & lưu ý Kolker Brush |

---

## 6. Kết quả QA Prototype Độc lập (`letter-ui-258/prototype/`) trên Chrome thực

Chạy cô lập qua static server cục bộ `127.0.0.1:4193` chỉ phục vụ `production-sources/` (0 tích hợp app, 0 dữ liệu khách hàng thật, 0 gọi mạng ngoài, 0 ghi `localStorage`):

### 6.1. Ảnh chụp thực tế Desktop (`1440×900` Mở & Đóng dấu) và Mobile (`390×844` Lá thư & Phiếu đặt quà)
![Ảnh chụp thực tế prototype độc lập trên desktop và mobile](05-prototype-desktop-mobile-qa.webp)

### 6.2. Clip động chuyển động ngòi bút bám Caret đa dòng tiếng Việt & Xóa ký tự (`15` khung hình Chrome thực)
![Clip động chuyển động cây bút bám caret nhiều dòng tiếng Việt trên prototype](06-prototype-pen-caret-motion.gif)

### 6.3. Bảng kết quả kiểm thử tương tác (`qa-prototype-258.json`)

| Hạng mục kiểm thử | Kết quả | Chi tiết thực đo (phân biệt rõ mô phỏng vs bàn phím thật) |
|---|---|---|
| Console errors / Exceptions / Failed requests | **`PASS` (`0`)** | `0` console error, `0` page exception, `0` failed asset request; toàn bộ `11/11` `<img>` + CSS background tải đủ |
| Bố cục Desktop `1440×900` | **`PASS`** | Giấy `675px` / Phiếu `409px` -> tỉ lệ **`1.65:1`** khớp `layout.json` |
| Gõ tiếng Việt & Caret Tracking (`customerName`) | **`PASS` (mô phỏng CDP)** | `Input.insertText("Nguyễn Thị Ánh Dương")` -> bút di chuyển ngang **`+220.6px`** (`194.7 → 415.3px`) theo đúng caret |
| Bám Caret đa dòng, xuống dòng & Backspace (`giftMessage`) | **`PASS` (mô phỏng CDP)** | Gõ tiếng Việt đầy đủ dấu tràn 3 dòng -> bút bám ngang `49.7 → 591.8px`, bước dòng dọc **`+71.4px`** (`554.5 → 590.2 → 625.9px`, bước `35.7px`/dòng), Backspace 3 ký tự lùi chuẩn `137.7 → 110.0px`, đếm ký tự `109/260` |
| Giả lập IME (`CompositionEvent`) | **`PASS` (sự kiện tổng hợp)** | `before: true` -> `during compositionstart: false` (bút tự ẩn) -> `after compositionend: true` (bút hiện lại). *(Lưu ý: đây là sự kiện `CompositionEvent` tổng hợp, **chưa thay thế kiểm thử bộ gõ Unikey/Telex thật của hệ điều hành**)* |
| Chuyển hình thức Doanh nghiệp / Đổi phiên bản | **`PARTIAL` (hạn chế prototype)** | Chọn `Doanh nghiệp` hiện trường công ty, đổi SL `20`, ưu đãi `10%`, tổng `33.300.000 đ`; **nhưng đổi sang `Ngọc Bích` làm ảnh `.product` bị `visibility: hidden` để lại khoảng trống 170px** |
| Validation & Đóng mở / Niêm phong demo | **`PASS` (chuyển cảnh tĩnh)** | Bấm gửi khi thiếu SĐT/địa chỉ -> báo lỗi inline & focus vào `phone`; điền dữ liệu giả hợp lệ -> chuyển sang `.sealed` ("Thư đã hoàn thành", `localStorage.length === 0`); bấm "Quay lại lá thư", đóng `×` và mở lại hoạt động trơn tru |
| Responsive Mobile `390×844` (DPR 2) | **`PASS`** | Xếp 1 cột sạch (`receipt.top >= paper.bottom`), `0` tràn ngang (`scrollWidth 390 === 390`), input `16px`, phong bì & bút tự ẩn gọn |
| `prefers-reduced-motion: reduce` | **`PASS`** | `penDisplay = none`, `flapAnimName = none` |

---

## 7. Các vấn đề & giới hạn phát hiện cần xử lý khi làm `LETTER-IMPLEMENT-01`

1. **Lỗi vỡ dấu chữ tiếng Việt trên font fallback `Georgia` của prototype**: trên ảnh chụp Chrome thực (`05-prototype-desktop-mobile-qa.webp`, cả Desktop lẫn Mobile), dòng tiêu đề phiên bản **`Sơn Son Hồng Phúc`** bị vỡ dấu thành **`Sơn Son Hồ ng Phúc`** do `Georgia` thiếu glyph `ồ` chuẩn. Ở `LETTER-IMPLEMENT-01` bắt buộc dùng `Be Vietnam Pro` / `Noto Serif Display` và `asset/fonts/letter/letter-fonts.css`.
2. **Trạng thái niêm phong của prototype chồng 2 dấu & không có hiệu ứng gấp thư liên tục**: `.sealed` ẩn ngay form bằng `display: none` và đặt `02-goat-wax-seal.svg` đè ngay lên phần tua đỏ dưới ảnh `02-closed-reference.png` (vốn đã có sẵn dấu "Lộc" ở giữa). Bản production phải dựng hoạt ảnh đóng nắp thật từ 3 lớp SVG (`03/04/05`) và đặt duy nhất dấu sáp dê đúng vị trí.
3. **Nắp phong bì mở trong prototype thiếu CSS `perspective`**: `@keyframes flap` dùng `rotateX(-155deg)` không có `perspective` nên bị dẹt trực giao; bản production cần đặt `perspective` và trục xoay chính xác tại bản lề `y = 9` (`transform-origin: 50% 3%`).
4. **Cảnh báo kỹ thuật cho `LETTER-IMPLEMENT-01`**:
   - Prototype dùng `<h1>` (bản production trong dialog phải đổi sang `<h2>` để không trùng `<h1>` của Hero).
   - Ảnh hộp quà `02-product-preview-concept-only.webp` chỉ minh họa Sơn Son và để trống khi đổi 3 bản còn lại -> bản production bắt buộc dùng ảnh catalog thật cho đủ 4 phiên bản.
   - Ba SVG phong bì dùng trùng ID `#red`, `#gold`, `#motif` -> cần namespace nếu nhúng inline DOM.
   - Chưa kiểm thử bộ gõ tiếng Việt thật (Unikey/Telex/VNI), Safari/iOS WebKit và điện thoại vật lý (chỉ kiểm thử Chrome Headless CDP với đầu vào mô phỏng).

---

## 8. Danh mục tệp bằng chứng & Mã băm SHA-256

| Tệp (`docs/evidence/loc-xuan-v2/LX-V2-LETTER-INTAKE-01/...`) | Kích thước | Dung lượng (B) | SHA-256 |
|---|---:|---:|---|
| `01-letter-257-alpha-4grounds-audit.webp` | `1486×1416` | `297,876` | `e3582d0626669ef1f3c6fb2c459858d53d87d830633862f1847dd064f69f5446` |
| `02-letter-ui-258-title-and-art-4grounds-audit.webp` | `1486×697` | `134,852` | `6f41566a35733a3fd18040ab5fb6f7101f44e70b9a9546146dd8762c0292f4d9` |
| `03-edge-200pct-nib-and-tile-audit.webp` | `1440×790` | `149,544` | `3d26f4e677a9673c2473c20153a9877a3f56e83552d50f3dc6269ef7e7668995` |
| `04-svg-6assets-render-audit.webp` | `1280×560` | `93,670` | `9bf112359518550e806c50fcb0c2d1f58793f7528c67aacb9e432045b54d056e` |
| `05-prototype-desktop-mobile-qa.webp` | `1812×472` | `84,932` | `aa0149f2b6034c2026fd9f3fa91acf44b35ab39ae96299ece4956c4743cb9763` |
| `06-prototype-pen-caret-motion.gif` | `520×301` (`15` frames) | `634,383` | `131d74a614f253d92583f6cb3f3eff58107de5fc6a32f04f56f20749810663c8` |
