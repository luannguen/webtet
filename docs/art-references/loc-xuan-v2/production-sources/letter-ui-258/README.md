# Letter UI Art Source 2.5.8

Bộ bổ sung thiết kế giao diện đặt quà, **khác bộ vật thể rời letter-257**. Giữ concept 15 là chuẩn chính. Tách tiêu đề chính xác “Thư gửi Lộc Xuân” từ ảnh concept (SHA-256 `3f11aa9757823dfd355b575bd5c15036de76b1e2f2fd0a822cfda2ac14dbfb81`) bằng mask màu đỏ, giữ kích thước gốc 554×146, không upscale. Kiểm tra trực quan chữ và dấu đã thực hiện; alpha viền vẫn cần QA ở kích thước thật. SVG góc giấy và đường phân cách là nguồn vector tự tạo, chỉnh sửa được. Ảnh hộp quà chỉ là crop concept đã loại icon đóng, không dùng runtime hoặc thay ảnh catalog.

## Nội dung
- `art/`: title alpha, thumbnail tham chiếu, SVG góc giấy và đường phân cách.
- `prototype/`: HTML/CSS/JS chỉnh sửa được, form thật ở mức demo, bố cục responsive, mô phỏng caret và biên nhận. Sử dụng đường dẫn tương đối tới thư mục anh em `../letter-257/` (không nhân bản artwork).
- `layout.json`: contract bố cục, lớp đồ họa, anchor.
- `previews/01-desktop-art-layout.jpg`: bản ghép mỹ thuật bằng PIL, **không phải screenshot trình duyệt**.
- `manifest.json`: hash và phân loại tài nguyên.

## Cách dùng
Giải nén vào root web tet, cùng với ZIP letter-257 đã cung cấp. Mở `letter-ui-258/prototype/index.html` trong trình duyệt hoặc qua static local server. Mẫu tự mở thư để xem thiết kế; không phải hành vi mặc định của website thật. Font mẫu dùng fallback hệ thống; tích hợp font thật từ `asset/fonts/letter/letter-fonts.css` đã có trên Git. Không có file font trong ZIP này. Bản demo không lưu dữ liệu, không gửi đơn, không có backend. Các giá/đợt giao là snapshot minh họa từ catalog ở commit d774876, không dùng làm nguồn nghiệp vụ production. Mã demo không được import vào runtime.

## Giới hạn kiểm chứng
`node --check prototype/demo.js` pass; PNG/WebP decode, SVG parse, hash và đường dẫn kiểm tra được. Chromium môi trường hiện tại từ chối cả file URL và localhost (`ERR_BLOCKED_BY_ADMINISTRATOR`), nên **chưa kiểm thử trình duyệt, caret, IME, mobile hoặc hiệu ứng thực tế**. Mẫu JS chỉ là hướng triển khai, chưa chứng minh animation gấp thư liên tục; trạng thái xác nhận là mô phỏng. Kiểm thử thật và sửa tại LETTER-IMPLEMENT-01; không báo PASS dựa trên preview này.
