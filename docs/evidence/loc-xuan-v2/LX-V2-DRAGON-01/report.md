# LX-V2-DRAGON-01 — Báo cáo Ứng viên Thiết kế lại Rồng Việt (v2.4.2)

- **ID / Phiên bản prompt**: `LX-V2-DRAGON-01` / `2.4.2` (Single-Asset Visual Pilot — Rồng Việt độc lập)
- **Trạng thái**: **`AWAITING_OWNER_REVIEW`** (kỹ thuật đạt, chờ thẩm định mỹ thuật từ chủ sở hữu & ChatGPT; chưa tích hợp vào production, chưa merge vào `main`, chưa deploy)
- **Base SHA (`origin/main`)**: `b2d32ecc625009f0a4a79e90bcfd375106d8df8c`
- **Nhánh review độc lập**: `review/lx-v2-dragon-01` (tạo từ isolated git worktree `../webtet-dragon-review`, giữ nguyên bản làm việc cục bộ `D asset/raw.zip` và không sửa mã nguồn runtime hay asset production)
- **Dịch vụ trả phí / Cloud / AI API ngoài / MCP**: **Không sử dụng (0đ)**. Toàn bộ dựng hình, đổ bóng, Cycles CPU + OpenImageDenoise và xuất GLB chạy 100% cục bộ bằng Blender `5.3.0`.

---

## 1. Tài liệu tham chiếu & Skills đã đọc và áp dụng

### Ảnh tham chiếu mỹ thuật đã mở và quan sát trực tiếp ở kích thước gốc
1. `docs/art-references/loc-xuan-v2/04-dragon-design.webp` (tham chiếu chính về giải phẫu đầu, dáng thân & bờm):
   - Quan sát thực tế: Mõm thuôn cong tinh tế (không vuông khối), mũi phồng cuộn, gờ mày nhô cao che hốc mắt sâu sắc sảo, má có các tấm vảy nhọn vuốt ngược về sau, hàm mở trang nghiêm để lộ nanh tự nhiên vừa phải, râu cằm vuốt nhọn mềm mại, sừng hươu đỏ son ngả xương phân nhánh, cặp râu mép thư pháp uốn lượn mảnh dần, bờm dài 2 tầng lụa trắng ngà phủ trên nền đỏ son chảy mượt về sau, thân chữ S dài thon linh hoạt với 4 chi rắn chắc có khớp và đuôi lửa hình bút lông.
2. `docs/art-references/loc-xuan-v2/13-dragon-feather-textures.webp` (chỉ phần rồng — vảy, bụng, bờm):
   - Quan sát thực tế: Vảy sừng hữu cơ xếp lớp lợp ngói (từ nhỏ tinh tế ở đầu/cổ → đầy đặn ở thân giữa → thu nhỏ ở chi và đuôi), sắc vàng hổ phách–vàng đất trầm ấm có rãnh tối tự nhiên (chất sừng hữu cơ satin/matte, **không** phải vàng kim loại bóng nhựa), vảy bụng xếp bản ngang màu kem ngà có nếp gờ rõ nét.
3. `docs/art-references/loc-xuan-v2/01-art-direction-board.webp`, `02-asset-reference-board.webp`, `03-original-hero-concept.webp`:
   - Quan sát thực tế: Tỷ lệ, hướng đầu (nhìn sang phải 3/4 về phía trống đồng & phượng hoàng), vị trí uốn lượn ở góc trên trái vùng nghệ thuật Hero, phía sau đám mây lành và phía trên hộp quà mà không lấn chữ hay thanh điều hướng.

### Creative Engineering Skills đã đọc và áp dụng
- `.agents/skills/blender-sculpting/SKILL.md` (Voxel Remesh + Smooth hữu cơ hợp khối không đường nối cho headless CLI)
- `.agents/skills/blender-texturing/SKILL.md` (phân tách độ nhám hữu cơ & hốc tối AO/cavity)
- `.agents/skills/blender-texture-baking/SKILL.md` (tối ưu thuộc tính vật liệu & kiểm tra xuất glTF/GLB)
- Các tài liệu nền từ trước trong cùng phiên: `blender-core`, `blender-pbr-materials`, `blender-export-pipelines`, `blender-asset-qa`.

---

## 2. Phân tích lỗi bản cũ (V2.3.0) & Phương pháp thiết kế lại (V2.4.2)

### Khuyết điểm cụ thể của V2.3.0 (`asset/models/vietnamese-dragon.glb` & `dragon-poster.webp`)
- **Đầu & biểu cảm**: Mõm trụ trơn không vảy như nhựa/đất sét, mắt cầu lồi, râu gấp khúc cứng, một chi/sừng phụ đâm ngang cổ thiếu liên kết giải phẫu.
- **Thân & chi**: Thân ống trụ cứng uốn cung C đơn điệu phủ texture 2D phẳng kiểu lõi ngô, 4 chân trơn không vảy như que gỗ dán vuông góc vào thân.
- **Vật liệu & bờm**: `metallic = 0.36` tạo cảm giác vàng nhựa/đồ chơi, vây lưng và đuôi là các ống/dải cao su cứng rời rạc.

### Phương pháp sản xuất mới ([candidate/build_dragon_v24.py](candidate/build_dragon_v24.py))
- **Điêu khắc hợp khối liền mạch (`Voxel Remesh` + `Smooth`)**: Dựng hơn 35 khối giải phẫu đầu (hộp sọ, gờ mày nhô, hốc mắt sâu, sống mũi uốn, cánh mũi cuộn, môi trên lượn sóng, gò má, hàm dưới, cuống họng) và hợp nhất không đường nối với thân chữ S đôi cùng 4 chi cơ bắp có đủ vai/đùi, khuỷu/gối, cổ tay/cổ chân và 4 ngón xòe.
- **Khung trục Bishop chống xoắn (`build_spine_frame_table`)**: Giữ sống lưng đỏ son và bụng vảy kem ngà đúng hướng giải phẫu trên toàn bộ đoạn cổ dựng đứng và bụng lượn sóng, đồng thời hơi nghiêng nhẹ mặt bụng về phía người nhìn để thấy rõ cả vảy hông lẫn vảy bụng như ảnh `04` & `13`.
- **Hơn 3.800 lớp vảy sừng 3D thật + 100 bản vảy bụng ngà 3D**: Thay hoàn toàn texture vẽ phẳng trên ống trụ bằng vảy khiên 3D xếp lớp thật có độ nghiêng bắt sáng và tự đổ bóng — bao gồm vảy mặt bám khít (`closest_point_on_mesh`) phủ kín mõm, sống mũi, gờ mày, má, môi và viền hàm, các tấm vảy má vuốt ngược, vảy phủ kín cả 4 chi & mu ngón chân, và bản vảy bụng ngà vuốt thuôn mép hai bên chui êm dưới hàng vảy hông.
- **Vật liệu sừng hữu cơ phi kim loại (`Metallic = 0.0`)**: Độ nhám biến thiên `0.28–0.72` kèm Cycles Ambient Occlusion làm sâu rãnh tối màu đồng đất ấm, sắc vàng mật ong–vàng đất ở hông, đỏ son tiết chế ở sống lưng, trắng ngà ở bụng và bờm ngoài; không dùng bloom, không phủ sương/hạt che khuyết điểm.
- **Bờm lụa chải lọn uốn sóng & chi tiết đầu**: Chải hàng trăm dải lọn lụa cong S theo nhóm (lọn rộng kết hợp sợi tơ mảnh) cho bờm trắng ngà phủ ngoài nền đỏ son, chòm râu cằm vuốt nhọn hợp nhất, mào lửa ôm dọc sống lưng, chùm lông khuỷu chân, chùm đuôi lửa bút pháp gọn sắc, cặp sừng hươu có vòng sinh trưởng nổi rõ trên bờm, mắt hổ phách có con ngươi dọc và giác mạc trong suốt bắt điểm sáng nhỏ.
- **Quy trình kiểm thử tăng tiến**: Thực hiện Proof #0 độ phân giải thấp → Vòng chỉnh sửa 1 (khắc phục bờm gai nhím, bọc vảy mặt/chân, đổi sang trục Bishop, mở khung hình) → Vòng chỉnh sửa 2 cuối cùng (làm khít vảy mặt, sửa con ngươi dọc trên mặt phẳng trực giao, vuốt thuôn mép vảy bụng, gom gọn râu cằm & chùm đuôi, dịu độ tương phản vảy chân, chuẩn hóa xuất `COLOR_0` vào GLB).

---

## 3. Xem trước hình ảnh kiểm duyệt (hiển thị trực tiếp trên GitHub)

### 3.1. So sánh trực tiếp: Tham chiếu (`REF`) vs Bản cũ (`BEFORE V2.3.0`) vs Ứng viên mới (`CANDIDATE V2.4.2`)
![So sánh REF vs BEFORE vs CANDIDATE](01-reference-vs-before-vs-candidate.webp)

### 3.2. Toàn thân 3/4 chữ S trên nền đỏ son sẫm (`1600×1000`, không cắt sừng/râu/chân/đuôi)
![Toàn thân rồng V2.4.2](02-dragon-full-hero.webp)

### 3.3. Cận cảnh đầu, mắt, mõm, mũi, sừng, râu và bờm (`1280×960`)
![Cận cảnh đầu rồng V2.4.2](03-dragon-head-detail.webp)

### 3.4. Cận cảnh vật liệu vảy sừng, bản vảy bụng ngà và chi dưới ánh sáng studio thường (`1280×960`)
![Cận cảnh vảy và bụng rồng V2.4.2](04-dragon-material-detail.webp)

### 3.5. Đa góc nhìn 3D thực tế trên nền xám trung tính (`Front 3/4` · `Side Profile` · `Rear 3/4`)
![Ba góc nhìn trung tính từ cùng mô hình 3D](05-dragon-neutral-views.webp)

### 3.6. Preview ngữ cảnh Hero tĩnh (CHỈ thay rồng ứng viên, giữ nguyên toàn bộ bố cục & đối tượng khác — KHÔNG phải bản đã deploy)
![Preview ngữ cảnh Hero tĩnh với rồng mới](06-hero-context-preview.webp)

---

## 4. Lệnh thực thi, kiểm thử kỹ thuật & danh mục tệp

### Lệnh đã chạy và mã thoát
1. Proof #0 & Vòng chỉnh sửa 1 (Blender 5.3.0 CLI, Cycles CPU + OIDN, 16 samples): exit code `0` (`108.70s` & `144.90s`).
2. Render bản cuối Vòng 2 (`--stage final --samples 28`): exit code `0` (`561.74s`, xuất 7 ảnh Cycles độ phân giải cao).
3. Xuất & kiểm tra vòng lặp GLB có `COLOR_0` (`--stage glb-only`): exit code `0` (`5.05s`, xuất `0.36s`, re-import kiểm tra `0.44s`, **0 cảnh báo mesh/vertex-color**).
4. Chụp nền Hero ẩn riêng lớp rồng (`capture_hero_base.mjs`, Chrome Headless CDP `1440×900`) & ghép bộ minh chứng (`compose_evidence.py`): exit code `0`.

### Bảng tệp & kiểm tra kỹ thuật (`manifest.json` tổng dung lượng gói review: **`4.51 MB`** <= 15 MB)

| Tệp | Kích thước | Dung lượng | Kiểm tra kỹ thuật |
|---|---:|---:|---|
| [01-reference-vs-before-vs-candidate.webp](01-reference-vs-before-vs-candidate.webp) | `1864×540` | `130.0 KB` | Ảnh thực tế, không chỉnh sửa ảnh tham chiếu |
| [02-dragon-full-hero.webp](02-dragon-full-hero.webp) | `1600×1000` | `146.4 KB` | Đủ đầu–sừng–râu–4 chân–đuôi, không bloom |
| [03-dragon-head-detail.webp](03-dragon-head-detail.webp) | `1280×960` | `129.3 KB` | Cận cảnh đầu/mắt/vảy mặt/sừng/râu/bờm |
| [04-dragon-material-detail.webp](04-dragon-material-detail.webp) | `1280×960` | `144.3 KB` | Vảy sừng 3D + vảy bụng ngà + chi có vảy |
| [05-dragon-neutral-views.webp](05-dragon-neutral-views.webp) | `1864×574` | `118.6 KB` | 3 góc nhìn thực từ cùng 1 mô hình 3D |
| [06-hero-context-preview.webp](06-hero-context-preview.webp) | `1440×900` | `231.2 KB` | Ghép tĩnh có nhãn rõ ràng, không đè chữ/CTA |
| [candidate/vietnamese-dragon-candidate.glb](candidate/vietnamese-dragon-candidate.glb) | 11 meshes · 125.430 tris | `3.55 MB` | Round-trip Blender PASS (`9/9` lưới có `COLOR_0`) |
| [candidate/vietnamese-dragon-candidate-transparent.webp](candidate/vietnamese-dragon-candidate-transparent.webp) | `1600×1000` (RGBA) | `205.3 KB` | Kiểm tra viền alpha trên nền tối & nền sáng sạch |
| [candidate/build_dragon_v24.py](candidate/build_dragon_v24.py) | Script Blender `bpy` | `74.5 KB` | Tái lập 100% cục bộ không phụ thuộc bên ngoài |

---

## 5. Bảng kiểm tra tiêu chí (Trung thực — Không tự phê duyệt mỹ thuật)

| Tiêu chí (`DRAGON-01.md` §7) | Đánh giá kỹ thuật / quan sát | Ghi chú trung thực & hạn chế còn lại |
|---|---|---|
| Giải phẫu đầu (sọ, mày, mõm, mũi, hàm, nanh) | **PASS (Kỹ thuật) · Chờ duyệt mỹ thuật** | Hộp sọ liền khối, mõm thuôn có vảy, nanh tự nhiên; ở góc siêu cận `1280px` vẫn thấy mặt cắt đa giác nhỏ của vảy mặt và độ thô nhẹ ở đầu mũi so với tranh vẽ 2D. |
| Silhouette thân chữ S liền mạch & liên kết 4 chi | **PASS (Kỹ thuật) · Chờ duyệt mỹ thuật** | Thân chữ S đôi rõ nét từ cả 3 góc trung tính, 4 chi gắn liền vai/hông và phủ đủ vảy + vuốt. |
| Sừng, bờm lụa, râu mép, râu cằm & đuôi lửa | **PASS (Kỹ thuật) · Chờ duyệt mỹ thuật** | Nổi rõ sừng phân nhánh, bờm trắng–đỏ uốn lượn và chòm râu cằm gom gọn; ở góc siêu cận đầu (`03`), gốc các lọn bờm bên thái dương vẫn hơi có cảm giác xếp dải hình học khi soi gần. |
| Mắt & thần thái | **PASS (Kỹ thuật) · Chờ duyệt mỹ thuật** | Mắt hổ phách sâu dưới gờ mày, có điểm sáng ướt nhỏ; do tô màu đỉnh (`Col`) trên lưới cầu mắt, viền con ngươi dọc khi zoom cận còn hơi khía nhẹ theo cạnh tam giác. |
| Bề mặt vảy sừng & vảy bụng ngà (không nhựa vàng) | **PASS (Kỹ thuật) · Chờ duyệt mỹ thuật** | `Metallic = 0.0`, vảy 3D tự đổ bóng rõ rệt, mép vảy bụng ngà vuốt thuôn gọn. |
| Kiểm tra alpha nền tối & sáng | **PASS** | Đã kiểm chứng trên nền đỏ sẫm `(28,6,8)` và nền kem sáng `(238,232,220)` không viền halo/răng cưa. |
| Xuất & nạp lại GLB cục bộ (`roundtrip`) | **PASS** | `11` lưới, `125.430` tam giác, `9` vật liệu, `9/9` lưới bảo toàn `COLOR_0` vertex color. |
| Rigging, animation bay & tải thử Three.js runtime | **NOT_VERIFIED (Ngoài phạm vi pilot tĩnh)** | Theo đúng `DRAGON-01.md` §5, vòng này khóa diện mạo tĩnh trước; chưa gắn rig/animation, chưa thay `asset/models/vietnamese-dragon.glb`, chưa đổi `HeroCreatureStage.tsx`. |

---

## 6. Nguồn gốc, bản quyền & giới hạn đã biết

- **Bản quyền & nguồn gốc**: Toàn bộ hình khối, vật liệu và ảnh kết xuất ứng viên được tạo mới 100% cục bộ bởi [candidate/build_dragon_v24.py](candidate/build_dragon_v24.py) trong Blender `5.3.0`; **không** lấy mô hình bên thứ ba, **không** cắt dán ảnh tham chiếu lên mesh.
- **Giới hạn hiện tại**:
  1. Ứng viên hiện ở trạng thái **tĩnh** (static model + transparent render); chưa gắn xương/clip chuyển động bay (`Dragon_SerpentineFlight`) cho đến khi chủ sở hữu phê duyệt diện mạo.
  2. `vietnamese-dragon-candidate.glb` hiện ở mức chi tiết điêu khắc cao (`125.430` tam giác, `3.55 MB`) dùng `COLOR_0` vertex color; khi tích hợp vào web thời gian thực ở bước sau sẽ cân nhắc bake normal/AO sang bản low-poly tối ưu hoặc dùng kết hợp lớp 2.5D/sequence tùy quyết định của chủ sở hữu.
  3. Chưa sửa bất kỳ tệp production nào của website; toàn bộ nhánh `main` giữ nguyên không thay đổi.

**Trạng thái dừng**: `AWAITING_OWNER_REVIEW`. Chờ chủ sở hữu và ChatGPT đánh giá trực tiếp trên nhánh `review/lx-v2-dragon-01` trước khi thực hiện bước tiếp theo.
