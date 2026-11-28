# LX-V2-SOURCE-INTAKE-01 — Báo cáo Nhập kho Bộ Nguồn Mỹ Thuật 2.5.4 (HANDOFF-02 Stage A)

- **Checkpoint**: `LX-V2-SOURCE-INTAKE-01` (`HANDOFF-02.md` Stage A / `ART-SOURCE-GATE-254.md` / `DIRECT-MAIN-253.md` v2.5.5)
- **Trạng thái**: **`PASS`** *(đã sao chép nguyên bản 19 ảnh PNG + `manifest.json` + `README.md` về đường dẫn chuẩn `docs/art-references/loc-xuan-v2/production-sources/`, xác minh 100% SHA-256, kích thước, chế độ màu và giải mã PNG; bảo toàn 16 concept hiện có, thư mục giải nén gốc của người dùng và `D asset/raw.zip`; không import nguồn vào runtime)*
- **Base commit**: `0535607e652a3a2e9b90cc1109903903642c97aa`
- **Nguồn đầu vào cục bộ đã kiểm tra**: `F:\code duan\web tet\docs\art-references\loc-xuan-v2\Loc_Xuan_Artwork_Source_254\docs\art-references\loc-xuan-v2\production-sources` *(giữ nguyên hoàn toàn, không xóa/sửa bản gốc trên máy người dùng; không đưa thư mục lồng dư thừa lên Git)*.

---

## 1. Kết quả kiểm tra tự động (19 ảnh nguồn + 16 ảnh concept)

- Lệnh kiểm thử: `python verify_intake.py` (`exit 0`)
- Kết quả: **`VERIFIED_19_SOURCES_OK | VERIFIED_16_CONCEPTS_OK | TOTAL_PACK_FILES=21`**
- Kiểm tra xung đột đường dẫn: đích `docs/art-references/loc-xuan-v2/production-sources/` sạch trước khi copy (`0` xung đột, `0` file rác/lồng nhau/ZIP).
- Lưu ý minh bạch về alpha & nguồn:
  - `atmosphere/01-cloud-and-mist-source.png` và `goat/01-gaze-pose-source.png` là ảnh **RGB có họa tiết ô vuông (checkerboard) nướng sẵn trong pixel**, **KHÔNG phải kênh alpha thật**.
  - Toàn bộ ảnh `phoenix/*`, `swallow/*`, `bronze-drum/*`, `landscape/*` là ảnh nguồn/crop RGB nền trắng (`AI_GENERATED_SOURCE_SHEET_NOT_RUNTIME` / `ISOLATED_WHITE_MATTE_CROP_NOT_RUNTIME` / `NATIVE_REFERENCE_CROP_NOT_RUNTIME`), chưa phải runtime asset hay PBR map.
  - `overview/01-art-direction-board.png` và `02-source-index-board.png` chỉ dùng tham chiếu bố cục/màu sắc, không dùng làm nền hay texture runtime.

---

## 2. Bảng kiểm kê đầy đủ 19 tệp ảnh nguồn (`docs/art-references/loc-xuan-v2/production-sources/`)

| Đường dẫn tương đối | Kích thước | Mode | Dung lượng (bytes) | SHA-256 |
|---|---:|---|---:|---|
| `phoenix/01-flight-pose-source.png` | `1536×1024` | `RGB` | `2,063,936` | `d5019a05beea8f2059b76eeb1d73b0b0e7f4ce9a18840c6c3fabef24f082370c` |
| `phoenix/02-upstroke-crop.png` | `682×567` | `RGB` | `436,063` | `a5b5113db842dc7e71808b6eb747062f3beb4790d10f9d734da41521bfe01d3d` |
| `phoenix/03-downstroke-crop.png` | `862×473` | `RGB` | `402,736` | `a4337544061d792a88636d757c3ef6bc60c8f3e8d2a2d79e9e6d16c00980dc03` |
| `phoenix/04-glide-crop.png` | `949×482` | `RGB` | `340,728` | `2f4894acba32dc09232b7d8f633d26411c3eaf38fc371161d26db175610a95aa` |
| `phoenix/05-turn-crop.png` | `627×573` | `RGB` | `387,846` | `c99c244156878b4a3a13102e0998019ef25e26de20991bf098663c1c18b9eb28` |
| `swallow/01-flight-pose-source.png` | `1774×887` | `RGB` | `1,611,654` | `a8f785731a14c85f11e8a708a9117779449a452a52d753b2e5df36990c01df81` |
| `swallow/02-upstroke-crop.png` | `594×556` | `RGB` | `227,448` | `ecf63522d1e4329928b19081e0ff706d0b6603ab116eda8c12e53a66f38bb862` |
| `swallow/03-downstroke-crop.png` | `759×426` | `RGB` | `234,608` | `a2a918c0c8c78c2c6743c19b68ef536a418dcf614cd81ab2f8206cc8be90bff3` |
| `swallow/04-glide-crop.png` | `1018×353` | `RGB` | `191,631` | `530f0579922d84bd863bc7dd80845d53ec813d5f6f78621a1c7ee6a548eb674c` |
| `swallow/05-bank-crop.png` | `567×553` | `RGB` | `211,926` | `a83d344524ebaff609268a3f9e11c911e7f0d493cc76631e03300a82b3b1cf16` |
| `bronze-drum/01-material-and-view-source.png` | `1774×887` | `RGB` | `3,427,915` | `170123d758696ce830663ccf8fcdd18ca5819ce425d75f1d83b5da5d419c769e` |
| `bronze-drum/02-drum-face-crop.png` | `495×492` | `RGB` | `484,681` | `cdefc117f290ffe90088d3869542365b1b61b74238dcb95b4de1edcc3ceeae10` |
| `bronze-drum/03-drum-three-quarter-crop.png` | `612×492` | `RGB` | `545,396` | `8d17d8827ed4a4b18d7b692583769ba286063bf8c47ca2eef2bb4002e2233f66` |
| `bronze-drum/04-drum-relief-crop.png` | `804×384` | `RGB` | `662,432` | `8dca2f1d09943b74ee54c0c425b89ab4938ea91206ebffb72e12a73c7ea44e3c` |
| `landscape/01-environment-source.png` | `1672×941` | `RGB` | `2,952,308` | `898a36faaf51b60139acaba366b759322a51c8060417416739b22efb7b96e622` |
| `atmosphere/01-cloud-and-mist-source.png` | `1672×941` | `RGB` | `1,823,696` | `ff87edcd9e27a886d32267d51b9b6855a5ee1a4d2d94b288b1e8ee1ba4adae1e` |
| `goat/01-gaze-pose-source.png` | `2172×724` | `RGB` | `1,939,763` | `eaa158534a5fa5ada2ebddceedab453d2c5952cdd0b39d96b0db6c16a4c1d898` |
| `overview/01-art-direction-board.png` | `1536×1024` | `RGBA` | `3,415,176` | `c955b3888606e6c2f8c4c8151a18781ddad24a385197d9f65933c941c0182750` |
| `overview/02-source-index-board.png` | `1536×1024` | `RGBA` | `3,106,115` | `10cbcd5a4eb3a000bc583ef3c762395a50872ae3b814084446254b43cf30d2f2` |

---

## 3. Đánh giá độ sẵn sàng cho các chặng tiếp theo (`LANDSCAPE-01`, `ZODIAC-01`, `ATMOSPHERE-01`, `ENTRANCE-01`)

- **Phượng hoàng (`phoenix/`)**: 4 tư thế trên nền trắng sạch, trong đó `03-downstroke-crop.png` (`862×473`) và `05-turn-crop.png` (`627×573`) bay hướng trái, đủ điều kiện thử nghiệm bản native crop có alpha thật theo ngoại lệ `HANDOFF-02.md` (không upscale).
- **Chim én (`swallow/`)**: `02-upstroke-crop.png` (`594×556`), `03-downstroke-crop.png` (`759×426`), `04-glide-crop.png` (`1018×353`) đồng nhất hình thái bay hướng phải (lưng xanh đen, họng đỏ, bụng trắng ngà, đuôi chẻ) + `05-bank-crop.png` (`567×553`) nghiêng cánh rẽ hướng — rất phù hợp tách nền bảo vệ bụng trắng & dựng chuyển động vỗ cánh/lượn có kiểm soát.
- **Trống đồng (`bronze-drum/`)**: `01..04` cung cấp đủ góc mặt, 3/4 làm bệ thấp và macro hoa văn Đông Sơn-inspired cho việc dựng geometry 3D thực tế + vật liệu đồng cổ patina trong Blender 5.3.
- **Phong cảnh (`landscape/01-environment-source.png`)**: Đủ định hướng lookdev (núi xa/trung, làng, đình, cầu đá, thuyền, mặt nước phản chiếu, cây mai/đào, tảng đá) cho kiến trúc Hybrid 3D `LANDSCAPE-01` (không dùng làm ảnh nền phẳng); các lớp gần/trung cần dựng 3D thực tế và tách lớp có chiều sâu cùng điểm neo mặt đất trái-dưới & mái đình cho `ENTRANCE-01`.
- **Dê Đinh Mùi (`goat/01-gaze-pose-source.png`)**: Có checkerboard nướng trong RGB và 3 góc nhìn toàn thân khác nhau; cho `ZODIAC-01` sau này cần chọn 1 tư thế đứng vững làm gốc (chân móng cố định) và chỉ tách/rig đầu–cổ–tai hoặc bổ sung pose khóa thân cùng góc, tuyệt đối không crossfade toàn thân.
- **Mây & sương (`atmosphere/01-cloud-and-mist-source.png`)**: Có checkerboard nướng trong RGB; không được dùng trực tiếp như ảnh alpha. Cần tách sạch bằng thuật toán khử checkerboard/alpha mềm hoặc cung cấp bản alpha sạch cho `ATMOSPHERE-01`.
