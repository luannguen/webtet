# LX-V2-ART-SUPPLEMENT-256 — Báo cáo Nhập kho & Kiểm duyệt Alpha Bộ Artwork Bổ Sung 2.5.6

- **Checkpoint**: `LX-V2-ART-SUPPLEMENT-256` (Source Intake — `ART-SUPPLEMENT-256.md` / `ART-SOURCE-GATE-254.md` / `DIRECT-MAIN-253.md`)
- **Trạng thái**: **`PASS` (Source Intake & Alpha Audit — Docs/Sources Only, Không chỉnh sửa Runtime)**
- **Base commit (`origin/main`)**: `14538c8079031858468415f0a2df21c149ab02b0` *(bao gồm bổ sung khóa hướng dê quay trái theo Concept 16 trên nền `33008915`)*
- **Thư mục chuẩn trên Git**: `docs/art-references/loc-xuan-v2/production-sources/supplement-256/`
- **Nguồn đầu vào cục bộ đã kiểm tra**: `F:\code duan\web tet\docs\art-references\loc-xuan-v2\production-sources\supplement-256` *(giữ nguyên hoàn toàn, không sửa/xóa bản gốc của người dùng; không đưa file ZIP hay thư mục lồng dư thừa lên Git)*.

---

## 1. Kết quả xác minh Manifest & Toàn vẹn thư viện (10 mới + 19 nguồn cũ + 16 concept)

- **Lệnh kiểm thử**: `python audit_supplement_256.py` (`exit 0`)
- **Kết quả**: **`VERIFIED_10_SUPPLEMENT_OK | VERIFIED_19_PRIOR_OK | VERIFIED_16_CONCEPTS_OK | TOTAL_SUP_FILES=12`**
  - Đủ đúng **10 tệp PNG** + `manifest.json` + `README.md` (`12` tệp, `0` tệp thừa, `0` ZIP, `0` wrapper lồng nhau).
  - Khớp **100% SHA-256, dung lượng byte, kích thước pixel (`W×H`), chế độ màu (`RGBA`), giải mã PNG và `alpha_min`/`alpha_max`** đối với toàn bộ 10 bản ghi trong `supplement-256/manifest.json`.
  - Xác nhận toàn vẹn byte-for-byte **19 ảnh nguồn gốc** (`production-sources/manifest.json` giữ độc lập, không sửa đổi) và **16 ảnh concept** (`docs/art-references/loc-xuan-v2/manifest.json`).
  - **Không sửa bất kỳ file runtime/source code nào** (`src/`, `animation/`, `asset/` giữ nguyên 100%); **không thay thế Phượng hoàng hiện tại (`c366e01d`)**; **chưa triển khai `HANDOFF-03`**.

---

## 2. Phân loại rạch ròi: Nguồn Ứng viên vs. Ảnh Tham chiếu Rigging vs. Production Asset

| Tệp (`supplement-256/...`) | Kích thước & Mode | Dung lượng (B) | SHA-256 | Phân loại chính thức |
|---|---|---:|---|---|
| `goat/01-standing-alpha-candidate.png` | `441×470` `RGBA` | `302,259` | `951d9820b6aa437632a6f2a3c66dfbc7b718a233e485ca2df62f3fe8381ece69` | **Artwork nguồn ứng viên (Source Candidate)** — native crop toàn thân đứng, **chưa phải production asset / chưa rig** |
| `goat/02-head-neutral-reference.png` | `171×217` `RGBA` | `78,398` | `5e788967567987bf09a9ea8f26cefee53930de03049e81103c15c369a2dfb4f1` | **Ảnh tham chiếu rigging / biểu cảm (Rigging Reference Only)** — chưa căn khớp thân, không dùng thay/ghép trực tiếp |
| `goat/03-head-up-reference.png` | `171×222` `RGBA` | `81,354` | `0503e30ca0f08c367a56835d7c62b516253d719bb0b54aca23976f01499fc0d1` | **Ảnh tham chiếu rigging / biểu cảm (Rigging Reference Only)** — chưa căn khớp thân |
| `goat/04-head-high-reference.png` | `181×230` `RGBA` | `81,198` | `51a77a8d877c013ca5cbef93a478d42d2beb7593429259101534eb8a4cdde0ca` | **Ảnh tham chiếu rigging / biểu cảm (Rigging Reference Only)** — chưa căn khớp thân |
| `atmosphere/01-cloud-large-alpha-candidate.png` | `389×164` `RGBA` | `76,496` | `6ce91448bd1a4827cfbf91c80534af9e5c8b3036b373d063613168475e129550` | **Artwork nguồn ứng viên (Source Candidate)** — mây cuộn cỡ nhỏ/vừa, **chưa phải production asset** |
| `atmosphere/02-cloud-wide-alpha-candidate.png` | `344×127` `RGBA` | `56,497` | `2e30c00c67ff5ae7cb48499eef164a81214be3827db4008bb32b729c1ba1f0c9` | **Artwork nguồn ứng viên (Source Candidate)** — mây cuộn cỡ nhỏ/vừa, **chưa phải production asset** |
| `atmosphere/03-mist-low-alpha-candidate.png` | `413×118` `RGBA` | `49,835` | `5b943763befad31d7061fe66a4586638de78a3d2b205d540f19fd21be5cf3019` | **Artwork nguồn ứng viên (Source Candidate)** — dải sương điểm xuyết, **không thay depth fog toàn cảnh** |
| `atmosphere/04-mist-drift-alpha-candidate.png` | `434×90` `RGBA` | `48,050` | `a764e21a0a791d7e71f499eb9012ea8ccef36a87ada296f6d952ea2b2d5352aa` | **Artwork nguồn ứng viên có lỗi mép cắt trái (Candidate — Cần fade-mask hoặc loại)** |
| `phoenix/01-wing-layer-reference.png` | `394×226` `RGBA` | `186,882` | `52a75c3c7343a94e865e75854d4dca4543eef1f8341488cee15d26d74b1106fb` | **Ảnh tham chiếu cấu trúc cánh (Structure Reference Only)** — KHÔNG phải master `>=1200px`, KHÔNG phải texture mặt dưới cánh tương thích |
| `reference-sheet.png` | `1774×887` `RGBA` | `3,148,869` | `267d1f5672613da9d3713b9f01b063112e2feb8580dcc88b7a064f4f751993eb` | **Bảng nguồn tổng quan có nhãn chữ (Provenance Sheet Only)** — tuyệt đối không đưa vào runtime |

> **Xác nhận Production Asset**: **`0 / 10` tệp** trong `supplement-256/` là production runtime asset được chứng nhận sẵn. Mọi ứng viên muốn dùng ở `HANDOFF-03` đều phải qua bước tinh chỉnh biên/padding, kiểm duyệt tỉ lệ DPR thực tế và đóng gói WebP có provenance riêng.

---

## 3. Kiểm duyệt kênh Alpha thực tế trên 4 nền màu & Độ phóng đại 200%

Kiểm tra trực quan và định lượng trên 4 nền màu: **Đỏ sơn son (`#350507`)**, **Ngọc bích đậm (`#153A36`)**, **Xám trung tính (`#2A2A2A`)**, **Kem ngà (`#FFF1D6`)** kết hợp **Bản đồ Alpha** (tô màu hồng tím magenta các pixel tồn dư alpha rất thấp `1..15`).

### 3.1. Số liệu Alpha định lượng từng tệp

| Tệp | `alpha` `[min..max]` | Trong suốt hoàn toàn (`a=0`) | Tồn dư alpha thấp (`a=1..15`) | Bán trong suốt (`a=1..249`) | Đục (`a=250..255`) | Chạm biên ảnh (`a>15`: Trái/Phải/Trên/Dưới) | Đánh giá alpha |
|---|---|---:|---:|---:|---:|---|---|
| `goat/01-standing-alpha-candidate.png` | `0..255` | `44.66%` | `8,684 px (4.19%)` | `20.23%` | `35.11%` | `0 / 0 / 0 / 0` | **Khả dụng làm ứng viên `ZODIAC-01`** (không checkerboard, 0 cắt mép, sạch 4 nền; viền tồn dư `a=1..15` rất mảnh cần dọn nhẹ nếu cần) |
| `goat/02-head-neutral-reference.png` | `0..255` | `20.31%` | `3,991 px (10.76%)` | `34.83%` | `44.85%` | `0 / 0 / 0 / 74` | Chỉ tham chiếu (cắt đáy cổ `74px`) |
| `goat/03-head-up-reference.png` | `0..255` | `19.18%` | `4,160 px (10.96%)` | `41.10%` | `39.72%` | `0 / 0 / 0 / 51` | Chỉ tham chiếu (cắt đáy cổ `51px`) |
| `goat/04-head-high-reference.png` | `0..255` | `25.27%` | `4,512 px (10.84%)` | `35.51%` | `39.22%` | `0 / 0 / 0 / 50` | Chỉ tham chiếu (cắt đáy cổ `50px`) |
| `atmosphere/01-cloud-large-alpha-candidate.png` | `0..251` | `44.89%` | `6,452 px (10.11%)` | `41.94%` | `13.17%` | `0 / 0 / 19 / 0` | **Khả dụng cỡ nhỏ/vừa** (không checkerboard, đẹp 4 nền; chạm nhẹ biên trên `19px`, cần thêm lề mềm khi đóng gói) |
| `atmosphere/02-cloud-wide-alpha-candidate.png` | `0..252` | `41.27%` | `4,375 px (10.01%)` | `46.66%` | `12.07%` | `0 / 0 / 6 / 0` | **Khả dụng cỡ nhỏ/vừa** (không checkerboard; chạm nhẹ biên trên `6px`) |
| `atmosphere/03-mist-low-alpha-candidate.png` | `0..251` | `43.03%` | `7,040 px (14.45%)` | `51.31%` | `5.66%` | `0 / 0 / 0 / 0` | **Khả dụng làm dải sương cục bộ** (0 cắt biên, mềm trên 4 nền; không kéo giãn toàn cảnh) |
| `atmosphere/04-mist-drift-alpha-candidate.png` | `0..251` | `36.39%` | `5,652 px (14.47%)` | `60.13%` | `3.48%` | **`23`** `/ 0 / 0 / 0` | **CÓ LỖI CẮT CẠNH TRÁI (`23px` tại `x=0`)** — thấy rõ đường cắt dọc ở 200%; buộc phải fade-mask cạnh trái hoặc loại bỏ ở `ATMOSPHERE-01` |
| `phoenix/01-wing-layer-reference.png` | `0..254` | `9.84%` | **`31,445 px (35.31%)`** | `77.30%` | `12.86%` | `0 / 82 / 0 / 4` | **KHÔNG ĐẠT RUNTIME** — cặn alpha nền chiếm `35.31%`, cắt mép phải `82px`; chỉ tham chiếu cấu trúc cánh |
| `reference-sheet.png` | `0..255` | `3.48%` | **`725,086 px (46.08%)`** | `73.55%` | `22.98%` | `0 / 0 / 0 / 0` | Chỉ lưu bảng gốc provenance (có nhãn chữ & `46.08%` nền mờ alpha thấp) |

### 3.2. Bảng duyệt trực quan Alpha 4 nền — Dê Đinh Mùi (`01..04`)
![Kiểm duyệt alpha 4 nền và bản đồ alpha cho bộ dê bổ sung 256](01-goat-alpha-4grounds-audit.webp)

### 3.3. Bảng duyệt trực quan Alpha 4 nền — Mây (`01..02`), Sương (`03..04`) & Tham chiếu Cánh Phượng (`01`)
![Kiểm duyệt alpha 4 nền cho mây, sương và tham chiếu cánh phượng 256](02-atmosphere-and-phoenix-alpha-4grounds-audit.webp)

### 3.4. Soi cận cảnh 200% (Sừng/Mặt Dê · Móng/Chân Dê · Viền Mây 01 · Đường cắt cạnh trái Sương 04)
![Soi phóng đại 200 phần trăm mép alpha dê, mây và đường cắt mép trái sương 04](03-edge-200pct-audit.webp)

---

## 4. Hạn chế còn tồn tại & Khuyến nghị cho `HANDOFF-03`

1. **Phượng hoàng vẫn thiếu master độc lập `>= 1200px` và lớp mặt dưới cánh tương thích**: `phoenix/01-wing-layer-reference.png` (`394×226`) chỉ là tham chiếu cấu trúc, chứa `35.31%` tồn dư alpha nền và khác tạo hình với Phượng đang chạy live. **Giữ nguyên hoàn toàn Phượng hoàng hiện tại & rig `PHOENIX-02` (`c366e01d`)**.
2. **Dê `01-standing-alpha-candidate.png` giải quyết được lỗi checkerboard RGB cũ nhưng độ phân giải còn ở mức native crop (`441×470`)**:
   - Đủ chi tiết sắc nét cho vai trò linh vật phụ ở kích thước hiển thị nhỏ–vừa (`~120–165 CSS px` trên desktop, tương đương `2.7×–3.6×` DPR, không phóng to quá `220 CSS px` @2x).
   - **Bắt buộc hướng quay TRÁI (`14538c8`)**: ảnh gốc `01-standing-alpha-candidate.png` đang quay sang PHẢI; trong intake docs-only này giữ nguyên 100% byte & SHA-256 gốc; ở `ZODIAC-01` phải tạo bản dẫn xuất lật ngang `facing=screen-left`, kiểm duyệt lại hướng sáng bình minh/sừng/yên đỏ, hiệu chuẩn rig đầu–cổ–tai–mắt và giữ cố định 4 móng trực tiếp trên bản quay trái cuối cùng (tuyệt đối không lật CSS chồng sau rig và không công bố bản quay phải). 3 ảnh đầu `02/03/04` chỉ dùng tham chiếu biên độ ngước đầu.
3. **Mây & Sương (`atmosphere/01..04`) giải quyết được checkerboard RGB cũ nhưng kích thước nhỏ & có mép cắt cần xử lý**:
   - `01/02-cloud` chạm nhẹ biên trên (`19px` / `6px`) -> cần bổ sung lề trong suốt & làm dịu đỉnh trên khi đóng gói.
   - `04-mist-drift` bị cắt dọc mép trái (`23px` tại `x=0`) -> bắt buộc áp mặt nạ tan dần cạnh trái hoặc không dùng.
   - Cả 4 tệp đều kích thước nhỏ (`344–434px` ngang) -> chỉ dùng làm điểm nhấn mây cuộn / sương cục bộ, **không kéo giãn phủ toàn cảnh** (sương thung lũng rộng dùng depth fog / shader trong `LANDSCAPE-01` & `ATMOSPHERE-01`).

---

## 5. Danh mục tệp bằng chứng & SHA-256

| Tệp (`docs/evidence/loc-xuan-v2/LX-V2-ART-SUPPLEMENT-256/...`) | Kích thước | Dung lượng (B) | SHA-256 |
|---|---:|---:|---|
| `01-goat-alpha-4grounds-audit.webp` | `1436×1194` | `264,944` | `e0ccea3fc63654964011ffe8d15dbdaab358b31cda65326d584d6fcd7e8e834e` |
| `02-atmosphere-and-phoenix-alpha-4grounds-audit.webp` | `1536×1107` | `171,302` | `31638f80a7103f2cd7025cb1b85b91567685ee84490f1c02af44075276c49622` |
| `03-edge-200pct-audit.webp` | `1360×620` | `93,812` | `0a5e72bace7cc3921f278bf032121d57c82cdfa2e72a6490ad09675f96062a1d` |
