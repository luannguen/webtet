import React from 'react';
import { HeritageIcon } from '@asset/icons/icons';
import { HERITAGE_MATERIALS, type HeritageMaterialId } from '@asset/materials/materials';
import { ASSET_REGISTRY } from '@asset/assetRegistry';

const FEATURED_MATERIALS: { id: HeritageMaterialId; craftNote: string }[] = [
  { id: 'woven-bamboo', craftNote: 'Nan tre chẻ tay đan mắt cáo, nhuộm son và đánh bóng năm lớp.' },
  { id: 'lacquer-red', craftNote: 'Sơn mài đỏ thẫm tạo độ sâu ánh ấm và bền màu theo năm tháng.' },
  { id: 'antique-bronze', craftNote: 'Mặt dây đồng đúc cảm hứng trống đồng Đông Sơn tinh xảo.' },
  { id: 'red-silk', craftNote: 'Nơ lụa Hà Đông dệt gấm hoa văn phúc lộc mềm mượt.' },
  { id: 'do-paper', craftNote: 'Thiệp chúc Xuân in trên giấy dó mộc lưu giữ nét chữ đầu năm.' },
  { id: 'natural-wood', craftNote: 'Hộp gỗ trầm hương mộc mạc bảo quản đặc sản trọn vẹn hương vị.' },
];

/**
 * Chapter 02 — Hồn Việt · Ý Nghĩa Món Quà (§21).
 * SVG line-draw bronze ring motif + real PBR material showcase + craft narrative.
 */
export const HeritageStorySection: React.FC = () => {
  return (
    <section
      id="y-nghia"
      className="lx-section-seam relative overflow-hidden bg-[#2B0406] py-20 sm:py-28"
      aria-labelledby="heading-y-nghia"
    >
      {/* Subtle Đông Sơn SVG Line-Draw Arc Backdrop */}
      <svg
        viewBox="0 0 600 600"
        className="pointer-events-none absolute -right-32 top-8 w-[460px] opacity-20"
        aria-hidden="true"
        data-reveal="fade-in"
      >
        <circle
          cx="300"
          cy="300"
          r="260"
          fill="none"
          stroke="#E9B84D"
          strokeWidth="1.5"
          className="lx-line-draw"
        />
        <circle
          cx="300"
          cy="300"
          r="210"
          fill="none"
          stroke="#FFE4A0"
          strokeWidth="1"
          strokeDasharray="6 6"
          className="lx-line-draw"
        />
        <circle
          cx="300"
          cy="300"
          r="150"
          fill="none"
          stroke="#E9B84D"
          strokeWidth="1.2"
          className="lx-line-draw"
        />
      </svg>

      {/* Subtle Drifting Lạc Bird Motif */}
      <img
        src={ASSET_REGISTRY.environment.lacBird}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-10 top-14 w-24 opacity-15"
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7" data-reveal="fade-up">
            <p className="lx-chapter-eyebrow text-[#E9B84D]">
              Chương 02 · Hồn Việt Trong Từng Nếp Quà
            </p>
            <h2
              id="heading-y-nghia"
              className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.15] text-[#FFF1D6]"
              style={{ fontFamily: 'var(--lx-font-display)' }}
            >
              Chế tác từ chất liệu Việt, gửi gắm tình thân bền lâu
            </h2>
          </div>
          <div className="lg:col-span-5" data-reveal="fade-up" data-reveal-delay="100">
            <p className="text-sm leading-[1.78] text-[#FFF1D6]/85 sm:text-base">
              Mỗi hộp quà Lộc Xuân 2027 được hoàn thiện từ bàn tay nghệ nhân làng nghề: khung mây tre đan chắc chắn, phủ sơn son thẫm, điểm xuyết quai đồng cổ và nơ lụa thêu gấm. Hộp mở ra là đặc sản ba miền, khép lại vẫn là chiếc rương kỷ vật giữ trên bàn trà gia đình.
            </p>
          </div>
        </div>

        <div className="mat-gold-hairline my-12" />

        {/* Real Material Texture Swatches generated in asset/materials/ */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_MATERIALS.map((item, idx) => {
            const mat = HERITAGE_MATERIALS[item.id];
            const indexLabel = String(idx + 1).padStart(2, '0');
            return (
              <article
                key={item.id}
                data-reveal="fade-up"
                data-reveal-delay={String(idx * 65)}
                className="mat-lacquer-surface group relative flex items-start gap-4 rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#E9B84D]/55"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-3.5 text-[11px] font-semibold tracking-[0.16em] text-[#E9B84D]/45"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  {indexLabel}
                </span>
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#E9B84D]/55 shadow-inner ring-1 ring-[#FFE4A0]/20 ring-offset-2 ring-offset-[#2B0406]">
                  <img
                    src={mat.albedo}
                    alt={`Chất liệu ${mat.labelVi}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
                <div className="min-w-0 pr-5">
                  <h3
                    className="text-base font-semibold text-[#FFE4A0]"
                    style={{ fontFamily: 'var(--lx-font-display)' }}
                  >
                    {mat.labelVi}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#FFF1D6]/82 sm:text-sm">
                    {item.craftNote}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Craft Promise Imperial Crest Band */}
        <div
          className="mat-lacquer-surface mt-12 rounded-3xl p-6 sm:p-8"
          data-reveal="scale-reveal"
        >
          <div className="mb-6 flex items-center justify-center gap-3">
            <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#E9B84D]/40" aria-hidden="true" />
            <HeritageIcon.LotusDivider size={20} className="shrink-0 text-[#E9B84D]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFE4A0]/85">
              Cam kết thủ công Lộc Xuân
            </span>
            <HeritageIcon.LotusDivider size={20} className="shrink-0 text-[#E9B84D]" />
            <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#E9B84D]/40" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[#E9B84D]/22">
            <div className="flex items-start gap-3 sm:pr-6">
              <HeritageIcon.CheckSeal size={22} className="mt-0.5 shrink-0 text-[#E9B84D]" />
              <div>
                <h3 className="text-sm font-semibold text-[#FFF1D6]">Tái sử dụng làm hộp kỷ vật</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#FFF1D6]/78">
                  Khung mây tre và bản lề đồng chắc chắn, dùng lưu giữ trà, trang sức hoặc mứt Tết sau kỳ lễ.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 sm:px-6">
              <HeritageIcon.CheckSeal size={22} className="mt-0.5 shrink-0 text-[#E9B84D]" />
              <div>
                <h3 className="text-sm font-semibold text-[#FFF1D6]">Đặc sản rõ vùng nguyên liệu</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#FFF1D6]/78">
                  Tuyển chọn trực tiếp từ 12 vùng sản vật Bắc Trung Nam, đóng gói mới cho mùa Tết Đinh Mùi.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 sm:pl-6">
              <HeritageIcon.CheckSeal size={22} className="mt-0.5 shrink-0 text-[#E9B84D]" />
              <div>
                <h3 className="text-sm font-semibold text-[#FFF1D6]">Khắc triện doanh nghiệp tinh tế</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#FFF1D6]/78">
                  Hỗ trợ ép kim dấu ấn thương hiệu trên thiệp giấy dó và nơ lụa cho đơn từ 10 hộp.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
