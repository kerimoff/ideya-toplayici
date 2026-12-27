# PLAN.md — İdeya Toplayıcı (Educator & Parent App Idea Collector)

## Goal
Build a fast, mobile-first, deploy-ready **Azerbaijani-only** web application where teachers, parents, and educators submit ideas for apps that would help them teach better. The project owner reviews submissions in **Notion** and develops the most promising ideas for free as part of an educational social media series.

## Tech Stack
- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS (configured with the warm editorial design tokens in `AGENTS.md`)
- **Validation:** Zod (shared client/server schema)
- **Storage:** Notion API (`POST /v1/pages` into a Notion database via `@notionhq/client` or clean typed fetch adapter)
- **Testing:** Vitest (unit + API route integration tests)
- **Package manager:** `pnpm`
- **Deployment target:** Vercel (zero-config deploy with `.env.example` and clear `README.md`)

## Page Structure & UX (Azerbaijani-Only)
1. **Top Editorial Header / Intro**
   - Small subtle label (e.g., `Birlikdə yaradaq` — no flashy badges or sparkle emojis).
   - Clear, warm headline in editorial serif: e.g., *"Öyrətməyi asanlaşdıracaq tətbiq hansı olardı?"*
   - Short 2-sentence explanation: teachers, parents, and educators share the real teaching problem they want solved; we review every idea and select the most promising ones to build for free. (Set expectations honestly: not every submission is built, selected ideas are developed and shared.)
   - Compact 3-step horizontal/vertical micro-guide ("1. İdeyanı yazın -> 2. Ən faydalılarını seçirik -> 3. Hazırlayıb paylaşırıq") with clean typography (no cheesy card boxes).

2. **Submission Form (Single calm paper card)**
   - **Kimsiniz?** (Role, required — 1-tap selectable pill buttons):
     - `Müəllim`
     - `Valideyn`
     - `Təhsil işçisi`
     - `Digər`
   - **Ad və Soyad** (`name`, required, max 100 chars)
   - **Əlaqə** (clear micro-note: *"Telefon və ya e-poçtdan ən azı birini yazın"* — at least one required, both allowed):
     - **Telefon / WhatsApp** (`phone`, optional if email given, placeholder `+994 50 123 45 67`, max 30 chars)
     - **E-poçt** (`email`, optional if phone given, placeholder `ad@numune.az`, max 150 chars)
   - **Tətbiq nə etməlidir?** (`what`, required, textarea, max 1500 chars, realistic Azerbaijani placeholder e.g. *"Məsələn: ibtidai sinif şagirdləri üçün gündəlik 5 dəqiqəlik vurma cədvəli məşqi..."*)
   - **Niyə lazımdır? Hansı çətinliyi həll edir?** (`why`, required, textarea, max 1500 chars)
   - **Necə istifadə edərdiniz?** (`how`, optional, textarea, max 1500 chars, placeholder explaining class/home usage)
   - **Hidden honeypot field** (`website` — hidden via CSS/aria-hidden/tabIndex=-1, never visible to humans; bots filling it get silently accepted without writing to Notion)
   - **Privacy note** (calm 1-line note under submit button): *"Əlaqə məlumatlarınız yalnız bu ideya və layihə yenilikləri üçün istifadə olunur, üçüncü tərəflərlə paylaşılmır."*
   - **Primary Submit Button:** Deep forest green `#1F5E4B`, full-width on mobile, clear loading state (*"Göndərilir..."*).

3. **Confirmation State**
   - Clean, warm thank-you state replacing the form with the submitter's first name, a brief note on what happens next, and a secondary button to submit another idea (*"Başqa ideya göndər"*).

## Backend API (`POST /api/submit`)
- Parses JSON safely (rejects invalid JSON or oversized payloads cleanly with 400).
- Applies simple in-memory IP rate limit (e.g., max 5 requests per 10 minutes per IP; returns 429 with polite Azerbaijani message).
- Validates body using shared Zod schema:
  - `name` required (2..100 chars)
  - `role` enum (`Müəllim`, `Valideyn`, `Təhsil işçisi`, `Digər`)
  - `phone` / `email`: at least one non-empty; valid email format if provided; reasonable phone characters/digits if provided
  - `what` required (10..1500 chars)
  - `why` required (10..1500 chars)
  - `how` optional (0..1500 chars)
  - `website` honeypot (if non-empty, return 200 `{ ok: true }` without calling Notion)
- Writes to Notion via a clean adapter module (`src/lib/notion.ts`):
  - Database columns:
    - `Ad` (Title)
    - `Rol` (Select)
    - `Telefon` (Phone number)
    - `Email` (Email)
    - `Nə (Təsvir)` (Rich text)
    - `Niyə (Problem)` (Rich text)
    - `Necə (İstifadə)` (Rich text)
    - `Status` (Select -> `"Yeni"`)
    - `Tarix` (Date -> ISO timestamp)
  - Supports `NOTION_DRY_RUN=true` ONLY when `NODE_ENV !== "production"` (logs sanitized submission summary locally so local testing works before Notion credentials are added). In production without `NOTION_API_KEY` or `NOTION_DATABASE_ID`, fails safely with 500 and generic Azerbaijani error.
- Never leaks Notion errors or stack traces to the client.

## Documentation & Deploy Readiness
- `.env.example` with `NOTION_API_KEY`, `NOTION_DATABASE_ID`, and commented `NOTION_DRY_RUN=true` for local dev.
- `README.md` (concise, practical) explaining:
  1. Local run (`pnpm install && pnpm dev`)
  2. Exact 2-minute Notion database & integration setup (with exact column names and types)
  3. Vercel deployment steps (import repo, set the 2 env vars, deploy)

## Multi-Model Verification Stages
- **Stage 1 (Claude):** Scaffold & build the complete app following `AGENTS.md` and `PLAN.md`.
- **Stage 2 (Codex):** Write & run comprehensive Vitest unit/API tests (validation, Azerbaijani UTF-8 characters, phone-or-email rule, honeypot, rate limiting, Notion payload mapping, error safety) and smoke-test the running app.
- **Stage 3 (Antigravity):** Perform a security, privacy, and code readability audit (plus UI visual quality review against anti-AI-slop standards), saving findings to `AUDIT.md`.
- **Stage 4 (Claude + Codex):** Fix worthwhile findings from `AUDIT.md`, re-run tests, typecheck, and `pnpm build`.
