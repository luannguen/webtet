# LX-V2-DRAGON-02 — Báo cáo kiểm duyệt Artwork-First (Phiên bản 2.4.3)

- **Checkpoint**: `LX-V2-DRAGON-02` (`DRAGON-02.md` v2.4.3)
- **Trạng thái**: **`AWAITING_OWNER_REVIEW`** *(chờ chủ sở hữu và ChatGPT thẩm định mỹ thuật; chưa tự phê duyệt, chưa merge `main`, chưa deploy)*
- **Phạm vi**: **CHỈ duy nhất Rồng Việt** (không thay đổi Phượng hoàng, Chim én, Trống đồng, Hộp quà, Phong cảnh, hiệu ứng hay bất kỳ file production runtime/asset nào).
- **Nhánh kiểm duyệt cô lập**: `review/lx-v2-dragon-02` (worktree tách biệt từ `origin/main` tại commit `291e9bce6ddb4cceddfc8cc9d823727ded0be01a`)
- **Nhánh / bằng chứng cũ được bảo toàn nguyên vẹn**: `review/lx-v2-dragon-01` (`ba0bbcabcb81a4db8afd59e7136fc168b365e11a`, đã bị chủ sở hữu từ chối mỹ thuật) và xóa cục bộ `D asset/raw.zip` trên workspace chính.
- **Tự chấm điểm**: Không sử dụng thang điểm tự đánh giá; mọi kết luận chỉ dựa trên bằng chứng hình ảnh thực tế và kiểm tra thủ công từng vùng chi tiết.

---

## 1. Lý do chuyển hướng & Nguồn Artwork độc lập (Provenance / Rights)

- **Chấm dứt hoàn toàn hướng Procedural Modeling**: Không chạy lại `build_dragon.py`, `build_dragon_v24.py`, không tăng polygon, không dùng lại GLB `ba0bbca` bị từ chối và không dựng lại rồng hình học trong Blender.
- **Lộ trình nguồn đã chọn (Ưu tiên B trong `DRAGON-02.md` §2)**:
  - Sử dụng công cụ tạo ảnh gốc tích hợp sẵn trong môi trường Antigravity (`image-generator` / `generate_image`) trong hạn mức hiện có — **0 chi phí phát sinh, không dùng API trả phí bên ngoài, không dùng cloud rendering, không cài thêm công cụ, không kích hoạt MCP**.
  - Áp dụng đầy đủ đặc tả tạo hình trong `DRAGON-02.md` §3, tham khảo trực tiếp các ảnh định hướng `docs/art-references/loc-xuan-v2/01-art-direction-board.webp`, `03-original-hero-concept.webp`, `04-dragon-design.webp` và `13-dragon-feather-textures.webp` (chỉ làm định hướng mỹ thuật, **không cắt ghép hay upscale** từ board tham chiếu).
  - Do công cụ `generate_image` xuất JPEG RGB không có kênh alpha sẵn (độ phân giải gốc tối đa tỷ lệ 16:9 là `1376 × 768 px`), thực hiện đúng điều khoản dự phòng tại `DRAGON-02.md` §3: tạo minh họa đơn lẻ trên phông xanh chroma đồng nhất (`#0D3B7A`, giá trị thực đo trung vị sRGB `[13, 59, 110]`), bảo toàn nguyên bản gốc không chỉnh sửa tại `source/dragon-source-original.jpg`, sau đó tách nền alpha cục bộ chất lượng cao bằng script tái lập được `source/matte_dragon_vfx.py`.
- **Quyền sử dụng / Bản quyền**: Minh họa gốc được khởi tạo mới trực tiếp cho dự án Lộc Xuân 2027 trong phiên Antigravity của chủ sở hữu; không sao chép hoặc trích xuất tác phẩm có bản quyền của bên thứ ba. Mọi quyết định sử dụng production/thương mại thuộc quyền phê duyệt riêng của chủ sở hữu.

---

## 2. Công cụ thực tế & Lệnh đã chạy (Exit Codes)

| Bước | Công cụ thực tế | Lệnh chính | Exit Code | Ghi chú |
|---|---|---|---|---|
| 1. Kiểm tra Pillow | Python + Pillow `12.1.1` | `python -c "import PIL; print(PIL.__version__)"` | `0` | Không cài thêm thư viện mới |
| 2. Khởi tạo artwork gốc | Antigravity native `image-generator` | Prompt theo đúng `DRAGON-02.md` §3 trên phông `#0D3B7A`, lề thoáng 4 cạnh | `OK` | Ảnh gốc `1376 × 768` RGB JPEG, lưu nguyên bản tại `source/dragon-source-original.jpg` |
| 3. Tách nền alpha cục bộ (VFX matting) | Blender `5.3.0` embedded Python (`numpy` + `bpy.data.images` — chỉ đọc/ghi pixel, **không dựng 3D**) | `blender.exe -b --factory-startup --python matte_dragon_vfx.py -- --src dragon-source-original.jpg --dst dragon-master.png` | `0` | Thuật toán Vlahos color-difference + flood-fill biên & các khe khép kín + unmix/khử ám xanh cạnh; xuất `1376 × 768` RGBA PNG, vùng chủ thể `1298 × 656 px` (**0% upscale**) |
| 4. Chuẩn hóa & xuất biến thể chính thức | `docs/prompts/loc-xuan-v2/tools/prepare_dragon_art.py` | `python docs/prompts/loc-xuan-v2/tools/prepare_dragon_art.py --source ".staging/lx-v2/dragon-02/dragon-master.png" --out "docs/evidence/loc-xuan-v2/LX-V2-DRAGON-02/prepared"` | `0` | Tự cắt alpha bounds `[34, 58, 1332, 714]`, thêm lề trong suốt chuẩn, xuất lossless WebP master, hero, mobile, alpha-review & `manifest.json` |
| 5. Tổng hợp ảnh đối chiếu & Hero preview | Python + Pillow (`compose_dragon_02.py`) | `python .staging/lx-v2/dragon-02/compose_dragon_02.py` | `0` | Ảnh toàn thân & cận cảnh xuất **1:1 pixel gốc (không phóng to)**; Hero preview ghép tĩnh trên `hero_no_dragon.png` cũ |

---

## 3. Bằng chứng hình ảnh để thẩm định (Mở trực tiếp trên GitHub)

### 3.1. Đối chiếu trực diện: Tham chiếu (01/13) vs. DRAGON-01 bị từ chối (`ba0bbca`) vs. DRAGON-02 (Artwork-First)
![So sánh Tham chiếu, DRAGON-01 cũ và DRAGON-02 mới](01-reference-vs-previous-vs-new.webp)

### 3.2. Kiểm tra kênh Alpha trên 3 nền (Burgundy · Neutral · Ivory) — xuất từ `prepare_dragon_art.py`
![Kiểm tra Alpha trên 3 nền Burgundy, Neutral và Ivory](prepared/alpha-review.webp)

### 3.3. Toàn thân Rồng mới trên nền Đỏ Hoàng Gia (`#350507`) — Tỷ lệ 1:1 nguyên bản
![Toàn thân Rồng DRAGON-02 trên nền đỏ hoàng gia 1:1](02-dragon-full-burgundy.webp)

### 3.4. Cận cảnh Đầu, Mắt, Bờm lụa & Râu — 1:1 pixel gốc trên cả nền Đỏ (`#350507`) và Ngà (`#FFF1D6`)
![Cận cảnh đầu rồng 1:1 trên Burgundy và Ivory](03-dragon-head-detail.webp)

### 3.5. Cận cảnh Vảy sừng hữu cơ, Yếm bụng ngà & Bốn chân móng — 1:1 pixel gốc
![Cận cảnh vảy thân, yếm bụng và chân móng rồng 1:1](04-dragon-material-detail.webp)

### 3.6. Xem trước tĩnh trong bối cảnh Hero hiện tại (Composite Review Only — Chưa Deploy)
> **Lưu ý minh bạch**: Ảnh dưới đây ghép tĩnh `prepared/dragon-master.webp` ở kích thước Hero thực tế (`516 × 277 px`) lên ảnh chụp sạch `hero_no_dragon.png` (Hero hiện tại đã ẩn rồng cũ). Toàn bộ Phượng hoàng, Trống đồng, Hộp quà Sơn Son, Chim én, Mây, Đèn lồng và Typography giữ nguyên 100%, không chỉnh sửa và chưa tích hợp vào ứng dụng chạy thật.

![Xem trước tĩnh Rồng DRAGON-02 trong bối cảnh Hero](05-hero-context-preview.webp)

---

## 4. Kiểm tra thủ công từng vùng chi tiết (Manual Visual Audit)

### Lỗi đã phát hiện và khắc phục trong quá trình kiểm duyệt cục bộ
- Ở lần tách nền đầu tiên, khi flood-fill chỉ xuất phát từ 4 cạnh khung ảnh, có **3 khe nền xanh khép kín** (bên trong khoang miệng sau răng nanh, khe giữa gốc sừng trước và bờm trán, khe giữa chùm lông đùi sau và bụng đuôi) bị giữ lại thành mảng xanh ngọc mờ.
- Đã khắc phục dứt điểm trong `source/matte_dragon_vfx.py` bằng cơ chế gieo hạt flood-fill bổ sung cho các điểm thuần chroma-blue (`b_dom > 0.065 & b > 0.26 & r < 0.26`) kèm mở rộng vùng anti-alias `2px` và chạy lại toàn bộ `prepare_dragon_art.py`.
- Đã kiểm tra phóng đại `200%` (nearest-neighbor) từng vùng đầu, khoang miệng, khe sừng, râu mảnh và khe đùi sau trên cả `#350507` (Burgundy) lẫn `#FFF1D6` (Ivory) trước khi chốt file.

### Kết quả quan sát trực tiếp trên bản chốt
1. **Tạo hình & Thần thái**: Rồng thân dài uốn chữ S mượt mà, đầu bên phải hướng sang phải đối ứng với Phượng hoàng; ánh mắt hổ phách uy nghiêm, mõm thon, sống mũi rõ, biểu cảm vương giả trang nhã, không còn cảm giác đồ chơi hay mặt rải sỏi như `DRAGON-01`.
2. **Bờm, Râu & Sừng**: Sừng nhánh nâu-đỏ tự nhiên; bờm và chùm đuôi chuyển sắc trắng ngà sang đỏ son dạng sợi tóc mềm mại thay vì sợi dây ống cứng; các sợi râu ngà mảnh giữ trọn vẹn từ gốc đến ngọn mảnh trên cả nền tối lẫn nền sáng.
3. **Bề mặt vảy & Chất liệu**: Vảy sừng hữu cơ tông vàng hổ phách – vàng cổ điểm đốm son dọc sống lưng, kích thước vảy nhỏ dần tự nhiên ở vùng mặt và chi, bụng vảy ngà rõ lớp, độ bóng hữu cơ ấm áp (không bóng kim loại/nhựa).
4. **Giải phẫu 4 chi & Độ toàn vẹn**: Đủ 4 chân cơ bắp khớp rõ với móng vuốt và chùm lông khuỷu, không có cánh, không bị cắt mép ở bất kỳ góc nào (lề trong suốt rộng 4 phía).
5. **Bối cảnh Hero (`05-hero-context-preview.webp`)**: Đặt đúng trục "Long Phụng sum vầy" phía trên-trái Trống đồng, hoàn toàn tách khỏi tiêu đề *"Gói trọn trao tay người thương"*, thanh điều hướng, nút CTA và nơ đỏ của Hộp quà Sơn Son; toàn thân không bị cắt cúp.

---

## 5. Giới hạn kỹ thuật & Rủi ro cần nêu rõ (Honest Limits)

1. **Bản chất 2.5D tĩnh, chưa phải 3D xoay tự do**: Đây là artwork minh họa 2D/2.5D độ phân giải cao có kênh alpha thật, **không thể quay camera tự do 360°** như mô hình 3D thực thụ và **chưa có rig, chưa có biến dạng lưới hay animation bay**. Chuyển động 2.5D (tách kiểm soát đầu/bờm/thân hoặc mesh deformation mềm) chỉ thực hiện ở checkpoint sau nếu chủ sở hữu phê duyệt mỹ thuật này.
2. **Độ phân giải gốc `1376 × 768` so với mục tiêu lý tưởng `1600+ px`**:
   - Vùng chủ thể thực đạt **`1298 × 656 px`** (đạt chuẩn tối thiểu `>= 1200 px` của `prepare_dragon_art.py` hoàn toàn **không upscale**; bản master có lề `1388 × 746 px`).
   - So với kích thước hiển thị Hero desktop (`~516 px` chiều rộng), mật độ điểm ảnh đạt `~2.5×` (sắc nét cả trên màn hình Retina 2x). Tuy nhiên, do giới hạn trần xuất ảnh của công cụ `generate_image` (tối đa `1376 × 768` cho khung 16:9), cạnh dài gốc chưa đạt `1600–2048 px`. Nếu chủ sở hữu cần phóng to toàn màn hình 4K sau này, có thể cung cấp bản master độ phân giải cao hơn hoặc xử lý bước riêng sau khi duyệt thiết kế.
3. **Khác biệt phong cách giữa Rồng mới và các đối tượng V2.3.0 hiện còn trên Hero**: Trên `05-hero-context-preview.webp`, Rồng `DRAGON-02` có độ chi tiết hội họa cao hơn rõ rệt so với Phượng hoàng và đám mây V2.3.0 cũ (do các đối tượng khác cố ý giữ nguyên trong phạm vi checkpoint này). Nếu được phê duyệt hướng Artwork-first, các đối tượng còn lại sẽ cần đồng bộ phong cách ở các checkpoint tiếp theo khi có lệnh riêng.

---

## 6. Danh mục đầy đủ tệp & Mã băm SHA-256 (Verified Inventory)

| Tệp (`docs/evidence/loc-xuan-v2/LX-V2-DRAGON-02/...`) | Kích thước (px) | Chế độ | Dung lượng (bytes) | SHA-256 |
|---|---|---|---|---|
| `source/dragon-source-original.jpg` | `1376 × 768` | RGB | `475,686` | `75d8220235c0328a3ea599f88741e88c892b5f49c09b2e7830e382d99491058d` |
| `source/matte_dragon_vfx.py` | — | Script | `10,916` | `728cbf6be38acf90c6367ebacfacdf854c17a0b16d248ea472aa7ac9bbe65e37` |
| `prepared/dragon-master.webp` | `1388 × 746` | RGBA (lossless) | `424,962` | `22434afd352bde747cbb5133ba316601e0e23ef5bc63fa9066be434c37e1afc1` |
| `prepared/dragon-hero.webp` | `1200 × 645` | RGBA | `359,880` | `4203b666320b1437b06ab0b80efd06be6eb9c8152a9dac8222483328cdcb89d3` |
| `prepared/dragon-mobile.webp` | `720 × 387` | RGBA | `149,320` | `e0c924a5b67426d649cea3dbcd30ec5e0e7c676d27c92d8d588969b54943d9db` |
| `prepared/alpha-review.webp` | `1440 × 540` | RGB | `54,600` | `90e740395d54cd3cac84cad9f2fe8a947eadeab4eac90edbefaf8fada2ed06b1` |
| `prepared/manifest.json` | — | JSON | `1,192` | `18514a58443146d2738ebca698643bc2a033f8d3af321515a0e6e3b78732ff50` |
| `01-reference-vs-previous-vs-new.webp` | `1888 × 544` | RGB | `145,060` | `61c1b217f7d8fdbaf944a2276bf47e67080d66ac6c22a9272b140337ca77f9ee` |
| `02-dragon-full-burgundy.webp` | `1520 × 880` | RGB | `133,188` | `98eb0347901a4e99c6a96b825b058ba115c8f7a73ec2e266fbf5eeb9318a9486` |
| `03-dragon-head-detail.webp` | `1148 × 574` | RGB | `136,708` | `fb7c58773bdb19eeb4d93f184357ae197d32471d8b76f164c272a933ae0fe20b` |
| `04-dragon-material-detail.webp` | `1148 × 574` | RGB | `129,524` | `ef65e09a158b31576987f70b2b470b837ed1b1dee8f1de9724e08817b993bc36` |
| `05-hero-context-preview.webp` | `1440 × 900` | RGB | `223,094` | `d08b831bf7d92b3ef1a22efcd5eedec62815dd5aad8cf411b7acf6f437d52c31` |

- Intermediate matted RGBA master (`.staging/lx-v2/dragon-02/dragon-master.png`, không commit vào Git): `1376 × 768`, `sourceSha256` ghi nhận trong `prepared/manifest.json` = `2cf4d886d8a5549bf4894d8b71af67f454751bfc086869001bef370a09fc40b3`.

---

## 7. Trạng thái dừng & Bước tiếp theo

- **Dừng tại `AWAITING_OWNER_REVIEW`** theo đúng quy định của `DRAGON-02.md` §5.
- Không merge vào `main`, không deploy, không tích hợp vào runtime và không tự chuyển sang Phượng hoàng hay đối tượng khác trước khi nhận quyết định trực tiếp từ chủ sở hữu.
