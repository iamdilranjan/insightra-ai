# Insightra — Design System (paste into any chat to replicate the look)

Redesign the target UI to match this **warm, editorial, "de-AI" SaaS** aesthetic. It must feel calm, premium, and hand-crafted — NOT like a generic AI-generated app.

## 0. The vibe (most important)
Warm cream paper + near-black ink + an editorial serif for headings. Ink-forward and almost monochrome; colour used only in tiny, soft doses. Tight corners, hairline borders, minimal shadow. Think "premium print / Notion-meets-editorial", not "startup gradient".

**Hard rules — never do these:**
- ❌ No gradients on buttons, backgrounds, icons, or brand marks
- ❌ No glowy / coloured drop-shadows (only subtle neutral shadows)
- ❌ No sparkle/emoji-spam icons as decoration
- ❌ No indigo/violet "AI purple" (#6366f1 etc.) as the primary
- ❌ No big blurry hero blobs, no oversized rounded-everything
- ✅ Ink-black primary, warm cream surfaces, serif headings, hairline warm borders, tight radii

## 1. Colour tokens (exact)
```
Paper / app background   #f3f1ec
Surface (cards)          #ffffff
Surface-2 (subtle)       #faf9f6  /  #fbfaf7
Ink (headings, primary)  #16150f   (buttons often #17181c, hover #000 / #2b2c33)
Body text                #3a3833
Muted text               #55534d
Faint text / labels      #8a8578
Border (warm hairline)   #e6e2d8   (lighter divider #ede9df)
```
**Functional accents — used sparingly, as soft tints only:**
```
success/teal  #2f8f74   amber  #c08a2e   coral  #cf5b3a
blue          #3f74c9   purple #8b5cc4   rose   #cf5f89
```
Each accent appears as a **pale tint background + saturated icon/text** (e.g. bg `#e9f4ef` + icon `#2f8f74`), never as a solid loud block or gradient.

Support both light & dark if asked, but the identity is the light cream theme.

## 2. Typography
- **Serif (headings, brand wordmark, section titles, big numbers):**
  `"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Times New Roman",serif`
  weight 600, letter-spacing about -0.3 to -0.6px.
- **Sans (body, UI, labels):** `"Golos Text",system-ui,-apple-system,"Segoe UI",sans-serif`
- Section labels: 10.5–11px, 700, UPPERCASE, letter-spacing .05em, faint colour.
- Body: 14–15px, line-height 1.6–1.75, colour `#3a3833`.
- Big hero headline: serif, 34–42px.

## 3. Shape & depth
```
Radius   pills 20px · cards 10–16px · buttons 7–10px · inputs 8–9px · chips/small 6–8px
Borders  1px solid #e6e2d8 (hairline, warm)
Shadow   rest: none or 0 1px 2px rgba(40,36,28,.05)
         hover card: 0 2px 8px -3px rgba(24,24,27,.10)
         modal/popover: 0 14px 38px rgba(30,27,20,.18)  (big modal 0 30px 70px -30px rgba(30,27,20,.5))
```
Transitions: .12–.2s ease. Hover = slight lift (translateY -1 to -3px) + border darken, no glow.

## 4. Core components
- **Buttons:** primary = ink `#16150f` bg, white text, radius 8–10px, hover `#000`. Secondary = white bg + hairline border, ink text, hover border darken. NEVER coloured/gradient.
- **Inputs:** white bg, hairline border, radius 8–9px; focus = ink/near-ink border + soft `0 0 0 3px rgba(...,.12)` ring (no bright glow).
- **Cards:** white, hairline border, radius 10–16px, flat; hover subtle shadow + border darken.
- **Pills / badges:** radius 20px; e.g. plan pill — free = light-gray, pro = ink-black bg white text, team = pale blue tint.
- **Section label:** small uppercase faint text above a group.
- **Dropdown / popover:** white, hairline border, radius 10–12px, soft shadow, ~0.13s fade+slide-in; a full-screen transparent scrim behind to close on outside-click.
- **Modal:** centered card, radius 16–18px, deep soft shadow, dim backdrop `rgba(20,18,14,.5)` + light blur.
- **Icons:** Tabler Icons (`ti ti-*`), 14–18px, muted by default, ink/accent on hover. When hiding one icon inside a container, scope with `> i` (direct child) so nested action icons aren't hidden.
- **Skeleton loaders:** warm shimmer `linear-gradient(100deg,#efece3 30%,#f7f4ee 50%,#efece3 70%)`, `background-size:200% 100%`, shimmer keyframe left→right ~1.3s.

## 5. Layout patterns
- **Landing:** sticky nav (translucent cream + blur, hairline bottom border), serif wordmark + ink "Get Started" button, nav links with an animated underline + scrollspy active state. Hero: serif big headline, muted subline, ink CTA. Content in reveal-on-scroll sections (fade-up + occasional scale-in). Pricing = 3 cards, middle "Most popular" (ink border/badge). Footer: brand + link columns (Product / Get started / Legal) + bottom bar. Optional: a thin top scroll-progress bar (ink).
- **App shell:** cream app bg; white panels with warm hairline borders + tiny radius. Left sidebar (compact ~290px): primary "Add" button, tap-to-toggle list rows (selected = ink check + tint, deselected = dimmed), a "Generated/library" list. Center = content/chat. Composer = rounded input with a subtle ↵ send, plus small pill launchers ("Create", "Explain") and an inline model selector; a tiny status dot/ring.
- **Chat:** user message = soft cream bubble right-aligned; assistant = ink avatar tile + serif name + body; answers editorial (serif sub-headings, 15px/1.75 body); small grounding badge (green/amber/red pill).
- **Legal/Docs:** sticky topbar, serif page title, sectioned prose (serif h2s), sticky side-nav with scrollspy for docs.

## 6. Motion
Reveal on scroll (`opacity 0→1`, `translateY 22px→0`, .7s cubic-bezier(.2,.7,.2,1)); stagger children ~.06s. Message entrance fade-up .24s. Everything else .12–.2s ease. Respect `prefers-reduced-motion` (disable transforms).

---
**Apply this system holistically** — palette, serif headings, tight radii, hairline warm borders, ink-forward with soft-tint accents, flat surfaces with subtle shadows, and the "hard rules" above. The result should look like one calm, editorial product.
