# DESIGN.md — Lộc Xuân 2027 Design System

## Color Strategy
**Drenched Vietnamese Lacquer + Full Heritage Palette**
- Primary Surface: Deep Crimson `#350507`, Imperial Red `#780C10`, Lacquer Red `#A51519`, Vermilion `#C51B23`
- Precious Metals: Antique Bronze `#B8893B`, Imperial Gold `#E9B84D`, Golden Light `#FFE4A0`
- Light Surfaces & Text: Ivory `#FFF1D6`, Warm Dó Paper `#F7E8CC`, Obsidian Lacquer `#1D0305`
- Heritage Accents: Jade Green `#176C60`, Dark Jade `#10453E`, Peach Blossom `#F48B9B`, Apricot Blossom `#FFCC38`

## Typography
- Display Serif: `Noto Serif Display` (variable 400–700, full Vietnamese diacritics, high-contrast calligraphic terminals).
- Body & UI Sans: `Be Vietnam Pro` (400, 500, 600, 700 — crafted natively for Vietnamese reading comfort).
- Scale: Modular `clamp()` steps with >= 1.25 ratio. No gradient text (`background-clip: text`), no em dashes.

## Material Surfaces
- Lacquer Red (`son-mai`), Woven Bamboo (`may-tre`), Antique Bronze (`dong-co`), Imperial Gold (`vang-kim`), Dó Paper (`giay-do`), Red Silk (`lua-do`), Natural Wood (`go-tu-nhien`).

## Spacing & Interaction
- Base 4px grid (`4, 8, 12, 16, 24, 32, 48, 64px`).
- Touch targets >= 44px on mobile.
- Exponential ease-out curves (`cubic-bezier(0.16, 1, 0.3, 1)`). Zero layout-property CSS animations.
