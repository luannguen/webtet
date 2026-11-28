# Lộc Xuân Đinh Mùi 2027 — Artwork Source Pack 01 / 2.5.4

Thư viện nguồn mỹ thuật do ChatGPT tạo. Giữ nguyên 8 PNG gốc, thêm 11 ảnh cắt nguyên độ phân giải. Không chứa code ứng dụng, font, model GLB, rig, PBR hoặc sprite animation đã kiểm định. Bản này bổ sung chứ không thay thế 01–16 hay artwork rồng đang chạy.

## Intake
Giải nén vào thư mục gốc webtet; đường dẫn docs/art-references/loc-xuan-v2/production-sources/ đã được đặt sẵn. Antigravity kiểm tra manifest.json, xác minh SHA-256 và ảnh decode, giữ nguyên nguồn gốc. Commit thư viện riêng lên main theo DIRECT-MAIN-253 và ART-SOURCE-GATE-254. Không stage -A, không đưa các ảnh này vào runtime mặc định, không đổi các file đã có. Không bắt đầu thêm tác vụ khi tác vụ hiện tại đang chạy.

## Áp dụng
- Phoenix: chọn tư thế đẹp, kiểm tra alpha, giữ đúng hình dáng/màu/ánh sáng. Bốn tư thế có góc nhìn và hình học khác nhau; không dùng chúng như 4 frame liên tiếp hoặc tự tuyên bố rig. Các crop chỉ để kiểm tra; chưa đạt yêu cầu master độc lập >=1200px. Nếu không thể tách sạch hoặc đủ độ phân giải ở kích thước hiển thị thực tế, báo WAITING_FOR_ART_SOURCE; không tự dựng lại phượng procedural.
- Swallow: tách từng hình theo silhouette, giữ bụng trắng, không hard-key trắng toàn ảnh; kiểm tra dấu hiệu nhận diện và trục trước khi tạo flap/glide.
- Bronze: tạo geometry thật theo hình tham chiếu, dựng UV/PBR độc lập nếu cần, không biến RGB đã có ánh sáng thành normal/roughness giả. Hoa văn Đông Sơn-inspired, chưa có đối chiếu hiện vật cụ thể.
- Landscape: giữ concept 16 làm chuẩn bố cục. Dùng sheet để tham chiếu chiều sâu, kiến trúc, màu sắc, vật liệu; tạo layer độc lập sạch và geometry 3D gần/trung cảnh theo LANDSCAPE-01. Không dán cả sheet làm nền; các vùng bị che/lẫn không phải dữ liệu 3D.
- Atmosphere: các ô checkerboard là pixel RGB, không phải alpha. Cần nguồn sạch hoặc matte phù hợp cho mây/sương mềm; không lấy ô vuông làm nền trong suốt. Nếu không thể tách sạch, báo thiếu source.
- Goat: cùng phong cách nhưng hình ảnh thân/đầu không được khóa hình học; chọn một base pose, rig đầu/cổ tai hoặc lấy thêm pose nhất quán. Không crossfade toàn thân để giả lập nhìn theo, không trượt chân.
- Overview: chỉ tham chiếu hoa, đèn, thư, màu và bố cục. Không dùng cả bảng hoặc nhãn làm asset; font theo asset/fonts/letter/README.md đã có. Cần artwork độc lập cho các props khi triển khai.

## Chất lượng
Ảnh nguồn không chứng minh đã có model 3D, alpha, rig, chuyển động, hoặc production readiness. Không dùng nội suy/upscale để giả đạt độ phân giải. Kiểm tra chất lượng tại kích thước thật, giữ fallback cùng artwork; nếu nguồn không phù hợp thì báo chính xác đối tượng thiếu. Không dùng dịch vụ trả phí, không thêm engine, không làm lại rồng. Kiểm thử và push main theo chính sách hiện hành. Chưa có kiểm chứng trên trình duyệt đối với các ảnh mới.

## Bổ sung 2.5.6 — `supplement-256/` (`LX-V2-ART-SUPPLEMENT-256` · 2026-11-28)
- Thư mục con độc lập: [supplement-256/](supplement-256/) gồm đúng **10 ảnh PNG RGBA**, [supplement-256/manifest.json](supplement-256/manifest.json) và [supplement-256/README.md](supplement-256/README.md) (bảo toàn hoàn toàn độc lập `manifest.json` 19 ảnh gốc ở trên).
- **Trạng thái nguồn**: Toàn bộ 10 tệp đã xác minh giải mã PNG, kích thước, `RGBA`, `alpha_min`/`alpha_max` và SHA-256; xem kiểm duyệt alpha 4 nền & phóng đại 200% tại [LX-V2-ART-SUPPLEMENT-256/report.md](../../evidence/loc-xuan-v2/LX-V2-ART-SUPPLEMENT-256/report.md).
- **Phân tách vai trò bắt buộc**:
  - **Ứng viên nguồn alpha thật (chưa phải production asset)**: `goat/01-standing-alpha-candidate.png` (`441×470`, không checkerboard, 0 cắt mép; chỉ dùng quy mô vừa/nhỏ không upscale), `atmosphere/01-cloud-large` (`389×164`), `02-cloud-wide` (`344×127`), `03-mist-low` (`413×118`), và `04-mist-drift` (`434×90`, **có lỗi cắt cạnh trái 23px tại `x=0`, cần fade-mask hoặc loại bỏ**).
  - **Ảnh tham chiếu rigging / cấu trúc (Reference Only)**: `goat/02..04-head-*.png` (`171–181px` ngang, chưa căn khớp thân), `phoenix/01-wing-layer-reference.png` (`394×226`, `35.31%` tồn dư alpha nền, KHÔNG phải master `>=1200px` hay lớp mặt dưới cánh — giữ nguyên Phượng `c366e01d`), và `reference-sheet.png` (`1774×887`, có nhãn chữ).
  - **Production asset đã chứng nhận**: `0 / 10` (không import trực tiếp vào runtime).
