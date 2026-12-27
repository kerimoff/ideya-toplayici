# AGENTS.md — Project Rules for İdeya Toplayıcı

## Core Principles
- Keep code simple, readable, and small. Avoid unnecessary abstractions, libraries, or boilerplate.
- All user-facing copy MUST be natural, warm, idiomatic **Azerbaijani** (correct `ə, ö, ü, ğ, ş, ç, ı, İ` everywhere, no robotic literal translations).
- Never invent fake stats, fake testimonials, fake teacher counts, or placeholder lorem ipsum.

## Anti-AI-Slop UI Rules
- **Aesthetic:** Warm editorial notebook / education craft feel. Calm, trustworthy, genuinely human.
- **Color palette:**
  - Canvas background: warm paper `#FAF7F2`
  - Card / form surface: crisp off-white `#FFFFFF` with quiet stone border `#E6DFD3`
  - Primary text: deep charcoal ink `#1D2320`
  - Secondary text: muted slate-olive `#5A635D`
  - Primary accent: deep forest green `#1F5E4B` (hover `#184C3C`), soft sage tint `#EBF3EF` for selected chips
  - Error / attention: warm terracotta `#B94A2C` (never harsh neon red)
- **Typography:** Pair an editorial serif with native Azerbaijani `ə/Ə` glyph support (`Source Serif 4` or `Noto Serif`) for headings with a clean humanist sans (`Plus Jakarta Sans` or `IBM Plex Sans`) for body and inputs. Load `latin-ext` subsets so `ə, ö, ü, ğ, ş, ç, ı, İ` never fall back to a mismatched system font.
- **Strictly forbidden:** Purple/indigo/cyan gradients, dark-mode neon glows, glassmorphism blur cards, generic AI sparkle icons, floating decorative blobs, multi-column marketing buzzword grids, or centered SaaS template clichés.
- **Mobile-first craft:** Most visitors arrive from an Instagram or TikTok bio link on a phone. Keep generous breathing room, comfortable tap targets (min 44px), smooth keyboard flow, and zero horizontal scroll.

## Security & Privacy Rules
- `NOTION_API_KEY` and `NOTION_DATABASE_ID` are strictly server-only. Never prefix with `NEXT_PUBLIC_` and never log secret values.
- Validate and sanitize every input server-side with Zod (enforce sensible max lengths, trim whitespace, strip control characters, support full UTF-8 Azerbaijani characters).
- Never leak stack traces, Notion error internals, or raw API responses to the client. Return calm Azerbaijani error messages to the user.
- Include honeypot spam protection and server-side IP rate limiting on `/api/submit`.
- Add standard HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) in `next.config`.
- Never enable dry-run/mock Notion mode silently in production (`NODE_ENV === "production"` must require real Notion credentials).

## Testing & Verification
- Every change must keep `pnpm test`, `pnpm typecheck` (or `tsc --noEmit`), and `pnpm build` passing.
- Do not hardcode secrets or personal user data in tests.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
