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
