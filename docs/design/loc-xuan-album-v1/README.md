# Lộc Xuân — Album Tết pop-up (design review v1)

**DESIGN ONLY / OWNER REVIEW**. Không thay đổi ứng dụng đang chạy, không deploy. Baseline: `e0603a784a3be53c389e0dca2ec24f67e58ce500`.

## Bìa và bảy trang Desktop — thiết kế tĩnh 1600 × 900

### Bìa album (tùy chọn)

[![Bìa album (tùy chọn)](00-bia-album.svg)](00-bia-album.svg)

### Xuân đến

[![Xuân đến](01-xuan-den.svg)](01-xuan-den.svg)

### Hồn Việt

[![Hồn Việt](02-hon-viet.svg)](02-hon-viet.svg)

### Sắc Xuân

[![Sắc Xuân](03-sac-xuan.svg)](03-sac-xuan.svg)

### Mở Lộc

[![Mở Lộc](04-mo-loc.svg)](04-mo-loc.svg)

### Phong Vị

[![Phong Vị](05-phong-vi.svg)](05-phong-vi.svg)

### Tết Việt

[![Tết Việt](06-tet-viet.svg)](06-tet-viet.svg)

### Trao Lộc

[![Trao Lộc](07-trao-loc.svg)](07-trao-loc.svg)


## Hướng thiết kế

- Mỗi chương App.tsx hiện hành trở thành một spread album phủ viewport desktop; bìa album là màn mở tùy chọn, không thêm chương nghiệp vụ. Một spread có nội dung, một điểm nhấn pop-up, nút chuyển trang và mục lục.
- Giữ layout nội dung đọc rõ, ánh sáng ấm, nền giấy dó, bìa đỏ sơn son, phối cảnh nhất quán. Không đặt UI lên phần 3D cần nhìn rõ. Các nút trong SVG là thiết kế tĩnh, chưa có hành vi.
- Một điểm nhấn 3D cho mỗi chương; dùng model và render hiện có khi có thể. Trang Phong Vị và Tết Việt có minh họa sơ đồ bố cục, không phải model 3D hoàn thiện; thư ở trang 7 là hình vector. Các sản phẩm sử dụng ảnh minh họa model canonical, không phải ảnh chụp vật lý.
- Lật trang: cảnh hiện tại gập xuống, mặt giấy lật theo gáy, cảnh tiếp theo nổi lên; ưu tiên continuity, không tạo bảy scene loop đồng thời. Điều hướng nút, bàn phím, mục lục, swipe trên mobile; reduced motion chuyển trang tức thời. Mobile là bố cục dọc thích ứng, không thu nhỏ nguyên spread desktop.
- Tiến độ: duyệt bố cục trước -> scene composition/ánh sáng -> tỷ lệ model -> quỹ đạo -> artwork chi tiết sau. Không tự động đổi runtime mặc định.

Ảnh AI định hướng mỹ thuật đã xuất trong cuộc trò chuyện; không có bản PNG đó trong commit này vì kết nối GitHub chỉ nhận nội dung trực tiếp, không có quyền đọc file local. Bộ SVG là mockup độc lập có nhúng ảnh resource hiện hành, được tạo để kiểm tra chính xác 7 chương. Chưa nghiệm thu trên browser.
