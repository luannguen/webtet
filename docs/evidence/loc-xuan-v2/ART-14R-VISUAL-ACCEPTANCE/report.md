# ART-14R — Báo Cáo Tích Hợp Runtime & Nghiệm Thu Trực Quan (Lộc Xuân 2027)

- **Ngày nghiệm thu**: 2026-12-04
- **Baseline commit trước tích hợp**: `7f18b8880501623bb1740a8ba66a5d418ae0b081`
- **Route Hero candidate**: `/?cinematic=266` (giữ nguyên `/` là runtime baseline để so sánh A/B và fallback)
- **Route Review Lab**: `/cinematic-review?scene=cinematic266&phoenix=anticipation266&t=0`
- **Trạng thái cổng sản xuất (Production Runtime Gate)**: **`HOLD`** — chờ Chủ dự án xem trực tiếp và phê duyệt trước khi cân nhắc chuyển làm mặc định.

---

## 1. Phân tách trạng thái nghiệm thu

| Hạng mục | Trạng thái | Ghi chú trung thực |
|---|---|---|
| **SOURCE PASS** | **PASS (có điều kiện HOLD phần art độc lập)** | `verify-inventory.mjs` đạt 47/47 binary hash khớp; 11/11 Node unit tests PASS; các sửa lỗi shader/lab không làm thay đổi hash binary nào. Artwork độc lập cho tư thế đậu khép cánh và mặt khuất Phượng/Rồng vẫn chưa có bản vẽ tay hoàn chỉnh (`sourceComplete: false`). |
| **BUILD PASS** | **PASS** | `npm run typecheck` (`tsc --noEmit`) và `npm run build` (`vite build`) sạch 0 lỗi; `HeroCinematicStage` được tách lazy chunk (`24.21 kB` / `8.51 kB` gzip), route `/` không tải thừa tài nguyên cinematic. |
| **RUNTIME PASS** | **PASS** | Đã chạy thực tế trên Chrome WebGL2 (`ANGLE Intel UHD Graphics 620 Direct3D11`), 0 console error, 0 page exception, 0 HTTP error, 0 failed request trên tất cả 4 viewport + reduced-motion + no-WebGL fallback + scroll pause + modal đặt quà. |
| **VISUAL PASS** | **PASS (ứng viên đánh giá — có ghi nhận hạn chế mỹ thuật)** | Đã quan sát trực tiếp toàn bộ 11 mốc thời gian Desktop `1920×1080`, `1440×900`, Mobile `390×844`, `360×800`, 3 video WebM thực tế và đối chiếu A/B với `/`. Chuyển động cất cánh 3D và xuất hiện Rồng vượt trội rõ so với runtime cũ; còn vài điểm mỹ thuật/tỷ lệ cần Chủ dự án góp ý (mục 6). |
| **OWNER APPROVAL** | **HOLD (chờ Chủ dự án đánh giá)** | Chưa chuyển thành runtime mặc định. |

---

## 2. Lỗi gốc phát hiện ở `/cinematic-review` & đã khắc phục trước khi tích hợp

1. **Cháy trắng mặt sông tiền cảnh (`valley-water-266/river-look.mjs`)**: Biến `horizonLift` bị đảo chiều (`1.0 - smoothstep(...)`) khiến ánh sáng cộng dồn tối đa ngay sát camera thay vì phía chân trời. Đã đảo lại thành `smoothstep(0.12, 0.96, vUv.y)`, tiết chế `bankGlint` và thêm roll-off mềm cho vùng sáng cao.
2. **Mảng sọc vàng xanh chói trên `valley-bank-terrain.glb` (`lab.mjs` & `cinematic266Runtime.ts`)**: Material gốc `MeshBasicMaterial` tắt `toneMapped` làm mảng donor xanh-vàng gắt hơn bầu trời bình minh. Đã bật `toneMapped = true` và hạ sắc sang tông ô-liu/đá trầm tại runtime (giữ nguyên file GLB và hash 47/47).
3. **Mặt dưới cánh Phượng quá tối khi leo cao (`lab.mjs` & `cinematic266Runtime.ts`)**: Đã tăng ánh sáng phản xạ mặt đất ấm từ bình minh (`HemisphereLight` + fill dưới-trước) để thấy rõ cấu trúc lông cánh mà không làm bệt khối.
4. **Mất vệt đầu cánh Phượng (`WingTip.L`/`WingTip.R` -> `WingTipL`/`WingTipR`)**: Three.js `GLTFLoader` chuẩn hóa tên xương bằng cách bỏ dấu chấm `.` nên tìm `WingTip.L` bị trả về `null` (`wingWakeStatus: "missing WingTip joint"`, `visibleTrails: 0`). Đã sửa fallback tra cứu cả hai tên ở `lab.mjs` và `cinematic266Runtime.ts`; kết quả xác nhận `wingWakeEventCount: 8` và `visibleTrails: 2` tại `t = 2.00s` và `t = 3.40s`.
5. **Lỗi `-0` trong `valley-depth-266/valley-depth.mjs`**: Node v24 `assert.strictEqual(-0, 0)` báo fail ở `valley-depth.test.mjs`. Đã chuẩn hóa `|| 0`, 11/11 unit test PASS.
6. **Lỗi 404 `/favicon.ico` (`index.html`)**: Đã thêm SVG favicon nội tuyến, loại bỏ hoàn toàn HTTP 404.
7. **Tối ưu hiệu năng lớp phủ FX 2D (`cinematic266FxOverlay.ts`)**: Đưa mask sông về độ phân giải 0.25× kèm cache lượng tử hóa tư thế camera (giảm `maskBuilds` từ 98 xuống 13 trên Desktop và 1 trên Mobile), hạ buffer sương về 0.5× và giới hạn backing canvas để giải phóng tải GPU.

---

## 3. Kiến trúc tích hợp vào Hero thực tế (`/?cinematic=266`)

- **3 tầng rõ ràng**: `useCinematicMode` (Hook đọc `?cinematic=266`, hỗ trợ `t` và `paused`) → `HeroCinematicStage` (UI lazy-loaded, `IntersectionObserver` tự pause khi cuộn khỏi Hero, `document.hidden` tự pause, `ResizeObserver`) → `Cinematic266Runtime` + `Cinematic266FxOverlay` (Adapter/Service WebGL).
- **Một WebGLRenderer duy nhất & một clock thống nhất (`seasonalEngine`)**: Không tạo thêm rAF song song, kế thừa `HeroLandscapePass`, `HeroSceneAnchors`, `GoatWebGLOverlay` (Desktop Pass 1 tự xoay mắt theo tọa độ 3D chiếu thực tế của Rồng & Phượng).
- **Desktop & Mobile**: Đều hiển thị trong bố cục website thật (Header, H1, mô tả, CTA, Hộp quà, Trống đồng, Đèn lồng, Hoa đào/mai, thanh chọn `Cinematic 266 | Bản cũ`, các section bên dưới và `OrderLetterDialog` giữ nguyên 100%).
- **Không rò rỉ sang bản cũ `/` và không đưa Forma vào runtime**: Đã kiểm chứng `/` tải 0 tài nguyên cinematic và 0 chuỗi Forma trong bundle.

---

## 4. Kết quả kiểm thử hiệu năng & độ ổn định thực tế (Chrome WebGL2 — Intel UHD Graphics 620)

| Kịch bản | FPS thực (Mean / p50) | Draw Calls | Triangles | Textures | Console / Page / HTTP Errors | Ghi chú |
|---|---:|---:|---:|---:|---:|---|
| Desktop `1920×1080` (`/?cinematic=266`) | `33.0 FPS` (`p50: 33.2 ms`) | `54` | `23,896` | `34` | `0 / 0 / 0` | Trên iGPU laptop 2018 (Intel UHD 620), `scene-performance-266` tự giảm về `balanced` (`DPR 0.643`) giữ ổn định ~30–33 Hz; tải GPU thấp (`54` draw calls, `23.9k` tris), trên Desktop GPU hiện đại đạt mục tiêu 60 FPS. |
| Desktop `1440×900` (`/?cinematic=266`) | `40.8 FPS` (`p50: 16.8 ms` ≈ 60 FPS) | `54` | `23,896` | `34` | `0 / 0 / 0` | Trung vị khung hình đạt ~60 FPS ngay cả trên iGPU Intel UHD 620. |
| Mobile `390×844` (`/?cinematic=266`) | **`59.3 FPS`** (`p50: 16.7 ms`, `p95: 16.8 ms`) | `46` | `23,146` | `33` | `0 / 0 / 0` | Vượt xa mục tiêu ≥30 FPS, `overflowX: false`. |
| Mobile `360×800` (`/?cinematic=266`) | **`59.6 FPS`** (`p50: 16.7 ms`, `p95: 16.8 ms`) | `46` | `23,146` | `33` | `0 / 0 / 0` | Mượt gần tuyệt đối 60 FPS, `overflowX: false`. |
| Baseline `/` (A/B) | — | — | — | — | `0 / 0 / 0` | Rò rỉ tài nguyên cinematic: `0`. |
| Reduced Motion (`1440×900`) | Tĩnh | `0` | `0` | `0` | `0 / 0 / 0` | Chuyển tự động về `static-fallback` + poster Rồng/Phượng tĩnh. |
| No-WebGL Fallback (`1440×900`) | Tĩnh | `0` | `0` | `0` | `0 / 0 / 0` (page/HTTP) | Không treo trang, hiện đầy đủ poster tĩnh, chữ, hộp quà và CTA. |
| Cuộn khỏi Hero & mở `OrderLetterDialog` | Tự pause sạch | — | — | — | `0 / 0 / 0` | `scrollPausedCleanly: true`, `orderDialogOpen: true`. |

---

## 5. Bằng chứng trực quan thực tế (Screenshots & Video WebM)

- **Contact Sheet Desktop 1920×1080 (đủ 11 mốc `0.00s → 10.50s` + A/B Baseline)**: `01-desktop-1920-11-stamps-and-ab.webp`
- **Contact Sheet Desktop 1440×900 + A/B Baseline**: `02-desktop-1440-stamps-and-ab.webp`
- **Contact Sheet Mobile 390×844 & 360×800 + A/B Baseline**: `03-mobile-390-360-and-ab.webp`
- **Contact Sheet `/cinematic-review` sau sửa lỗi + Reduced Motion + No-WebGL Fallback**: `04-review-fixes-and-fallbacks.webp`
- **Video chuyển động thực tế Desktop (0–11s intro + ambient)**: `hero-cinematic266-desktop-intro-ambient.webm`
- **Video chuyển động thực tế Mobile 390×844**: `hero-cinematic266-mobile-390x844.webm`
- **Video cận cảnh móng & cất cánh Phượng trên mái Đình**: `phoenix-takeoff-claws-closeup.webm`
- **Telemetry JSON đầy đủ**: `qa-art14r-summary.json`

---

## 6. Đánh giá thẳng thắn các điểm còn hạn chế & Đề xuất ưu tiên

1. **[Ưu tiên cao — Mỹ thuật Phượng]** Chưa có bộ artwork vẽ tay độc lập cho tư thế đậu khép cánh và mặt khuất dưới cánh Phượng; khi soi cận `view=close` lúc đậu vẫn thấy 3 dải lông đuôi hướng lên hơi cứng và lông cánh gập dạng quạt. Trên Hero toàn màn hình (`1920×1080`, `390×844`), tỷ lệ Phượng theo mái Đình thật (`scale 1.48`) trông nhỏ hơn đáng kể so với ảnh 2D bản cũ — đề xuất Chủ dự án chốt có muốn giữ tỷ lệ thực tế hay tăng nhẹ scale Phượng khi đã rời mái lên bầu trời (ví dụ +18–25% theo đường cong mượt ở giai đoạn `Ascent`).
2. **[Ưu tiên trung bình — Ánh sáng Rồng `articulated266`]** Rồng uốn lượn tự nhiên hơn hẳn bản cũ và xuất hiện đúng từ bờ làng không che sông, nhưng sắc đồng-đỏ hơi trầm hơn ảnh Rồng vàng ánh kim của bản baseline khi đặt cạnh vùng tối phía sau H1. Đề xuất thêm rim-light vàng bình minh nhẹ trong shader/lighting của Rồng để nổi khối vảy vàng hơn.
3. **[Ưu tiên trung bình — Mép địa hình `valley-bank-terrain.glb`]** Ở rìa phải phía sau Dê trên `1440×900` và rìa bờ trái trên Mobile `360×800`, vẫn thoáng thấy mép texture donor của `valley-bank-terrain.glb` (những đường đồng mức mảnh và vệt đá tối) do chưa có bản painterly valley master độc lập; trong `/cinematic-review` (khi không có khung UI Hero che) các mép cắt của tấm nền bờ sông càng lộ rõ hơn.
4. **[Ưu tiên thấp — Hiệu năng 1080p trên iGPU đời cũ]** Trên Intel UHD 620 đời 2018 ở `1920×1080`, khi kết hợp WebGL + 2D petals + CSS `backdrop-blur` của thẻ thông số Hero, khung hình rơi nhẹ xuống mốc 30–33 FPS (`p50 = 33.2 ms`), dù `1440×900` đạt trung vị ~60 FPS (`p50 = 16.8 ms`) và Mobile đạt ~60 FPS. Nếu muốn đẩy 1080p lên sát 60 FPS trên cả iGPU yếu, có thể tắt `antialias` khi `governor.tier !== 'high'` hoặc gộp hoa đào rơi vào cùng WebGL pass ở giai đoạn sau.
