# Letter typography — Lộc Xuân 2027
Added 2026-11-28; scoped to LETTER-01 v2.5.1. Two original, unmodified upstream font binaries, not system fonts or AI-generated lettering. Both published under SIL OFL 1.1 with respective complete notices retained. Upstream Google Fonts revision 5026800714d07231937d92eb4cceabf06e05d74e.
| Role | Family | Original bytes | Git blob SHA |
|---|---|---:|---|
| Title (brush calligraphy approximation with Vietnamese support) | Kolker Brush Regular, Robert Leuschke | 268272 | f2d5f2712cb1871548de8bb66adf7b7462492ab7 |
| Handwritten user content | Playwrite Việt Nam variable 100–400, TypeTogether | 340324 | 84c2db70686f333871026d9f2334830ecae9b620 |
Source directories:
- https://github.com/google/fonts/tree/5026800714d07231937d92eb4cceabf06e05d74e/ofl/kolkerbrush
- https://github.com/google/fonts/tree/5026800714d07231937d92eb4cceabf06e05d74e/ofl/playwritevn
- https://github.com/TypeTogether/Playwrite
Kolker Brush is a brush-style Latin font with Vietnamese subset, NOT an authentic traditional Vietnamese calligrapher-designed font. Use for live HTML title initially. For higher art fidelity, independently commissioned/generated Vietnamese brush-lettered "Thư gửi Lộc Xuân" title may be used as a decorative SVG/image alongside an accessible real h2, after exact spelling and appearance approval; never rasterize the form. Playwrite VN is based on Vietnamese cursive handwriting education; use for editable name and wish fields only, normal font for phone/email/addresses, quantities, pricing, errors and buttons. Be Vietnam Pro / existing body token remains the UI font. 
## Integration
Import `asset/fonts/letter/letter-fonts.css` in the lazy-loaded letter component, not global index.css. Use .lx-order-letter parent and .lx-letter-title/.lx-letter-hand/.lx-letter-ui. Font bytes total 608596; lazy load only when dialog needed. No remote font request or npm dependency for these two. Keep OFL notices. Future WOFF2 optimization optional using local tooling, with proper notices, verify glyphs/features and font names; do not replace source originals silently. Keep controls readable, no cursive numbers in totals.
## Required glyph and browser proof
Test actual loaded font, not fallback: "Thư gửi Lộc Xuân — Xuân Đinh Mùi 2027"; "Kính chúc Quý khách an khang thịnh vượng, vạn sự như ý."; "Nguyễn Thị Ánh Dương — Đặng Hữu Nghĩa — Trần Quốc Bảo"; "Ă Â Ê Ô Ơ Ư Đ ă â ê ô ơ ư đ ắ ằ ẳ ẵ ặ ấ ầ ẩ ẫ ậ ế ề ể ễ ệ ố ồ ổ ỗ ộ ớ ờ ở ỡ ợ ứ ừ ử ữ ự". Test both NFC and NFD accents and real Vietnamese IME, wrapping, caret position after document.fonts.ready/late load, no clipped accents, actual computed font and network local files, keyboard mobile. Check full glyph coverage locally using fontTools if already installed; otherwise browser visual proof and explicitly state cmap not inspected. No install mandate. Confirm title artistic quality with screenshot, actual user text remains semantic input.
This commit verifies exact upstream blob identities; no browser render, font glyph audit or functional letter implementation yet. The image demo is an art direction concept, not a font specimen or a working form.
