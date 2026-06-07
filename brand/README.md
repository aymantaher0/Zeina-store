# ME — Brand Identity Quick Guide

A friendly, modern mark built from two chunky rounded letters (M + E) and a soft smile
arc, on a sky-blue ground. The look mirrors the reference "tm" mark — same visual
weight, same rounded geometry, same welcoming feel.

## Files

All assets live in `brand/`:

| File | Use it when… |
| --- | --- |
| `logo-me.svg` / `.png` | **Primary mark.** White mark on sky-blue ground. Web hero, social profile pic, app splash. |
| `logo-me-reverse.svg` / `.png` | **Reverse mark.** Blue mark on white. Print, invoices, light-mode docs. |
| `logo-me-mono-blue.svg` | **Mono blue on transparent.** Use on photography, patterns, or any light surface where a full-bleed blue square would clash. |
| `logo-me-mono-white.svg` | **Mono white on transparent.** Use on dark hero images, video end-cards, dark UI. |

## Color Tokens

| Token | Value | Notes |
| --- | --- | --- |
| `--brand-sky` | `#1AA7E5` | Primary brand blue. Background of the primary mark. |
| `--brand-ink` | `#FFFFFF` | Pure white. All letterforms. |
| `--brand-paper` | `#FFFFFF` | Same as `--brand-ink`; the reverse mark background. |

Keep it to these three — the contrast and the geometry are doing the heavy lifting.

## Geometry & Construction

- Square 1:1 viewBox, 1000 × 1000.
- All letterforms are stroked paths (no fills) with `stroke-linecap="round"` and
  `stroke-linejoin="round"` to lock in the soft, friendly silhouette.
- Uniform **stroke width = 95** across the M, E and smile — that's what makes the
  whole mark feel like one family.
- Letter cap height spans **y 290 → 660** (≈ 37% of the canvas).
- Smile is a single shallow quadratic curve; it should always feel like a smile, not
  a U.

## Sizing

- **Minimum size:** 32 × 32 px. Below that, the smile disappears — switch to the mono
  variants or a simplified favicon if you need a 16 × 16 favicon.
- **Clear space:** leave a margin equal to the height of one letter (≈ 1× the cap
  height) on all four sides. No text, no other marks in that zone.
- The mark is **square** by design. Don't stretch it.

## Don'ts

- Don't outline the letters — the round caps are the personality.
- Don't drop the smile. It's the emotional hook; without it the mark reads cold.
- Don't introduce extra colors, gradients, drop shadows or 3D bevels. The flat,
  high-contrast look is the point.
- Don't separate the M and E vertically or rotate the mark. Square, upright, smile
  at the bottom — that's the only orientation.

## Drop into the React app (Vite)

`public/` is the right home. Copy the SVG you need:

```bash
cp brand/logo-me.svg "Zeina Beauty Portal Lovable/public/me-logo.svg"
```

Then reference it anywhere:

```tsx
<img src="/me-logo.svg" alt="ME" width={64} height={64} />
```

If you want it to drive the existing `<Logo />` component, point `settings.logoUrl`
at `/me-logo.svg` from the site settings admin.
