# Báo Cáo Triển Khai & Kiểm Thử Tổng Hợp: LỘC XUÂN 2027

**Dự án**: Lộc Xuân 2027 · Xuân Đinh Mùi  
**Kiến trúc**: 3 lớp (`src/services/` → `src/hooks/` → `src/ui/`), `asset/` (WebP tách nền, 3D GLB, 7 bộ PBR Material, 17 Heritage SVG Icon), `animation/` (Seasonal Experience Engine)  
**Trạng thái Build Production**: `tsc --noEmit` (0 lỗi) · `vite build` (thành công, lazy-split `three` & `GiftBox3DCanvas`)  
**Trạng thái Kiểm thử Trình duyệt (Vòng 2)**: **PASS** trên Chromium (`1440×900`, `1280×720`, `768×1024`, `390×844`) với **0 lỗi Console**, **0 lỗi mạng**, **0 tràn ngang**.

## 1. Tóm tắt tài nguyên & chuyển động đã hoàn thiện
- **Tài nguyên (`asset/`)**:
  - Tổng dung lượng WebP tách nền: **1.41 MB** (`<= 1.5 MB`), bao gồm đầu Rồng Lý–Trần, Phượng Hoàng tách 4 lớp, 4 sắc hộp quà đóng/mở nắp, hoa đào/hoa mai, Trống đồng Đông Sơn, mây ngũ sắc, sơn thủy & mái đình Việt.
  - 3 mô hình 3D glTF 2.0 (`.glb`): `loc-xuan-gift-box.glb` (82.9 KB, 2.012 tris), `dong-son-bronze-drum.glb` (81.2 KB, 3.052 tris), `palace-lantern.glb` (12.4 KB, 176 tris).
  - 7 bộ PBR Material map (`lacquer-red`, `woven-bamboo`, `antique-bronze`, `imperial-gold`, `do-paper`, `red-silk`, `natural-wood`).
- **Hệ thống chuyển động (`animation/`)**:
  - 1 vòng lặp `requestAnimationFrame` duy nhất (`SeasonalExperienceEngine`), Master Timeline 30 giây Long Phụng Sum Vầy, Adaptive Quality (`high`/`balanced`/`low`/`static`), tự tạm dừng khi ẩn tab và hỗ trợ đầy đủ `prefers-reduced-motion`.
  - Rồng 20 đốt uốn spline, Phượng vỗ cánh theo gốc vai & lông đuôi lụa lệch pha, đàn Chim én & Chim Lạc Đông Sơn, Trống đồng xoay vành ngoài 120s/vòng + vệt ánh kim, cánh hoa rơi pooled + gió tương tác, Gift Unboxing State Machine có hover dwell 280ms, đóng 1 chạm và đóng bằng phím `Escape`.

## 2. Kết quả kiểm thử (2 vòng trình duyệt)
- **Hero Desktop (`1440×900`)**: xác nhận chuyển động thực giữa `t ≈ 1s` (`Khai Xuân · Mây Mở`) và `t ≈ 4.5s` (`Long Đằng · Rồng Bay Lên`); Phượng Hoàng đối xứng Rồng trên Trống đồng; tiêu đề đúng 3 dòng (`Gói trọn / trao tay / người thương`); không tràn vùng an toàn.
- **Mở hộp & Mô hình 3D GLB**: mở hộp lộ 6 đặc sản thật, chuyển đổi mượt sang mô hình 3D `.glb` mở bản lề, đóng sạch bằng phím `Escape` và nút `"Đóng hộp quà"`.
- **Bộ sưu tập & Đặt hàng**: 4 sắc hộp (`Sơn Son`, `Ngọc Bích`, `Hoàng Kim`, `Trầm Hương`) chuyển chủ đề mượt; lọc 12 đặc sản ba miền chính xác; form đặt hàng validate chuẩn `Result<T>`, trả mã đơn `LX27-*` và hiển thị Toast.
- **Mobile (`390×844`)**: 0 overflow, header 1 dòng, mọi touch target `>= 44×44px`, menu drawer nền đặc không xuyên chữ.

## 3. Hạng mục `NOT VERIFIED` ghi nhận minh bạch
- Kiểm thử thực tế trên trình duyệt Firefox, Safari và Mobile Safari (chỉ kiểm thử nhân Chromium trong sandbox).
- Số đo lab Lighthouse LCP/CLS/INP và rAF FPS trực tiếp qua `page.evaluate` (bị giới hạn quyền `evaluate` trong browser sandbox).
- Các mốc viewport phụ ngoài 4 mốc đã đo (`1920×1080`, `1366×768`, `1024×768`, `430×932`, `360×800`).
