# AUDIT.md — Stage 3 Security, Readability & UI Craft Audit

**Audited scope:** Every file in `src/` (`src/app/api/submit/route.ts`, `src/app/globals.css`, `src/app/icon.svg`, `src/app/layout.tsx`, `src/app/not-found.tsx`, `src/app/page.tsx`, `src/components/fields.tsx`, `src/components/idea-form.tsx`, `src/lib/notion.ts`, `src/lib/rate-limit.ts`, `src/lib/submission.ts`), plus `next.config.ts`, `.env.example`, and `README.md`.

**Baseline checks:** `pnpm test` (34/34 passing), `pnpm typecheck` (passing). No application source files were modified during this audit.

## Executive Summary

The codebase is unusually small, clean, and well-crafted. Server-only secrets are strictly isolated, input sanitization handles Azerbaijani UTF-8 and control/bidi characters properly, client/server validation is shared cleanly, error responses never leak Notion internals or PII, and the UI adheres faithfully to the warm editorial notebook design rules in `AGENTS.md` with zero AI-slop clichés.

- **Critical:** 0
- **Medium:** 4
- **Minor:** 8

---

## Critical Findings

None.

Verified safe:
- `NOTION_API_KEY` and `NOTION_DATABASE_ID` are referenced only in `src/lib/notion.ts` (imported only by `src/app/api/submit/route.ts`), never prefixed with `NEXT_PUBLIC_`, and never logged.
- No `dangerouslySetInnerHTML`, dynamic `href`, or unsanitized HTML rendering; all user data is escaped by React.
- Notion API error bodies, stack traces, and PII are never returned to clients or logged to stderr/stdout.
- `NOTION_DRY_RUN=true` is blocked whenever `NODE_ENV === "production"`.

---

## Medium Findings

### M1. Missing `Content-Type` / Origin enforcement allows cross-origin simple-request spam
- **Where:** `src/app/api/submit/route.ts` (`POST`, `readJsonObject`)
- **Issue:** `POST /api/submit` parses JSON from the raw body stream without checking `Content-Type: application/json` or `Origin` / `Sec-Fetch-Site`. Any third-party website can submit JSON using a CORS simple request (`fetch(..., { mode: "no-cors", headers: { "Content-Type": "text/plain" } })` or `<form enctype="text/plain">`), bypassing CORS preflight and silently submitting spam to Notion using innocent visitors' residential IPs.
- **Recommendation:** Require the `Content-Type` header to start with `application/json` (return `415` or `400` otherwise) so browsers always trigger a CORS preflight, and reject `Sec-Fetch-Site: cross-site` (or mismatched `Origin` vs `Host` when `Origin` is present) with `403`. Update `tests/api.test.ts` to include `"content-type": "application/json"`.

### M2. Unbounded in-memory rate-limit map, O(N) sweep per request, and IP header edge cases
- **Where:** `src/lib/rate-limit.ts` (`visits`, `rateLimit`), `src/app/api/submit/route.ts` (`clientIp`)
- **Issue:**
  1. `visits` has no upper size cap and iterates over every entry on every request (`for (const [key, visit] of visits)`). Under IP rotation (botnet, IPv6 `/64` addresses, or spoofed `x-forwarded-for` behind an appending proxy), memory grows unboundedly for 10 minutes and every request pays O(N) CPU.
  2. `clientIp` takes the leftmost value of `x-forwarded-for` (`split(",")[0]`). While Vercel overwrites `x-forwarded-for`, any non-overwriting reverse proxy makes the leftmost entry client-spoofable (trivial rate-limit bypass and unbounded key length).
  3. If both headers are absent (e.g., direct Node server or misconfigured proxy), every visitor shares a single `"unknown"` bucket, allowing 5 requests to lock out the entire site for 10 minutes.
- **Recommendation:**
  - Cap `visits` (e.g., max 5,000 entries) and prune only periodically or when at capacity (evicting the oldest `Map` entry if still full).
  - Prefer `x-vercel-forwarded-for` / `x-real-ip` before `x-forwarded-for` and cap/validate the extracted IP string length (e.g., max 64 chars).
  - Keep the proxy warning in `README.md` aligned with the chosen header precedence.

### M3. Honeypot field `name="website"` risks silently dropping real submissions via browser autofill
- **Where:** `src/components/idea-form.tsx` (lines 167–170), `src/app/api/submit/route.ts` (line 59)
- **Issue:** Modern browsers and password managers (Chrome, Safari, 1Password, LastPass) frequently ignore `autoComplete="off"` on inputs named `website` (a common profile field) and may autofill the user's personal or school URL alongside `name`/`tel`/`email`. Because `POST /api/submit` silently returns `{ ok: true }` whenever `body.website` is truthy, an autofilled user sees `"Təşəkkür edirik!"` while their idea is silently discarded.
- **Recommendation:** Add `autoComplete="new-password"` (or `"nope"`), `data-1p-ignore="true"`, and `data-lpignore="true"` to the honeypot input to deter password-manager/profile autofill. Also prefer Tailwind's `sr-only pointer-events-none` (already generated in CSS) instead of `-left-[9999px]`.

### M4. `README.md` troubleshooting log table contradicts actual server logging
- **Where:** `README.md` (lines 44–51), `src/app/api/submit/route.ts` (lines 69–75), `src/lib/notion.ts` (lines 44–59)
- **Issue:** `README.md` instructs operators to search server logs for `[submit]` entries containing `NOTION_API_KEY or NOTION_DATABASE_ID is not set`, `401 (unauthorized)`, `404 (object_not_found)`, or `400 (validation_error)`. In reality, `route.ts` discards the thrown error (`catch {`) and logs only `[submit] Could not save submission`, and `notion.ts` never reads Notion's error `code`. In production, an operator cannot tell whether a failure is a missing env var, bad token, wrong database ID, column mismatch, or timeout.
- **Recommendation:** Either:
  - Log a strictly allowlisted, PII-free diagnostic code alongside `[submit]` (e.g., `missing_env`, `timeout`, `network_error`, or Notion HTTP status `401`/`404`/`400`/`429`/`5xx` — never logging Notion's `message`, request body, or secrets), and update `README.md` to match those exact strings; **or**
  - Update `README.md` so the troubleshooting table accurately matches what the server actually logs.

---

## Minor Findings

### m1. Add minimal `Content-Security-Policy` (and `Cache-Control: no-store` on API)
- **Where:** `next.config.ts`, `src/app/api/submit/route.ts`
- **Issue:** `next.config.ts` includes all four headers required by `AGENTS.md` plus `poweredByHeader: false`, which is solid. Adding a minimal CSP (`frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`) strengthens clickjacking and base/form-hijacking protection without breaking Next.js inline hydration scripts. API responses in `route.ts` also omit `Cache-Control: no-store`.
- **Recommendation:** Add the non-breaking structural CSP directives in `next.config.ts` and `"Cache-Control": "no-store"` in `reply()` in `src/app/api/submit/route.ts`.

### m2. Dry-run guard is fail-open if `NODE_ENV` is unset; Notion env vars are not trimmed
- **Where:** `src/lib/notion.ts` (lines 29, 42–43, 57–59)
- **Issue:**
  1. `process.env.NODE_ENV !== "production"` would allow dry-run if a host accidentally runs with `NODE_ENV` unset. Checking `process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test"` is fail-closed.
  2. `NOTION_API_KEY` and `NOTION_DATABASE_ID` are not `.trim()`med; an accidental trailing newline pasted in dashboard settings causes header/ID failures.
  3. On `!response.ok`, `response.body` is not cancelled (`await response.body?.cancel()`), which can keep sockets busy briefly under repeated errors.
- **Recommendation:** Switch dry-run to an explicit `development`/`test` allowlist, `.trim()` both env vars, and cancel unread Notion error streams.

### m3. Rate-limit error copy hardcodes `"10 dəqiqə sonra"` regardless of `Retry-After`
- **Where:** `src/app/api/submit/route.ts` (line 43)
- **Issue:** Even when only 10 seconds remain in the window (`Retry-After: 10`), the user is told `"10 dəqiqə sonra yenidən cəhd edin."`
- **Recommendation:** Either compute remaining minutes (`const mins = Math.max(1, Math.ceil(retryAfter / 60))` → `${mins} dəqiqə sonra`) or use `"bir neçə dəqiqə sonra"`.

### m4. Client submit handler lacks `response.ok` check and fallback for empty `body.error`
- **Where:** `src/components/idea-form.tsx` (lines 62–72)
- **Issue:** If a proxy/edge layer returns a JSON error without an `error` string, `setFormError(body.error)` sets `undefined` and displays no error banner at all.
- **Recommendation:** Check `if (response.ok && body.ok)` and fall back via `setFormError(body.error || SEND_FAILED)`.

### m5. Latent prop bugs and counter accessibility in `fields.tsx`
- **Where:** `src/components/fields.tsx` (lines 26–44, 54–78)
- **Issue:**
  1. `TextField` accepts `FieldProps` (which includes `optional?: boolean`) but does not destructure `optional`, so passing `optional` would forward an invalid DOM attribute onto `<input>` instead of rendering `(istəyə bağlı)` in `Label`.
  2. `TextArea` defines `onChange={(event) => setLength(...)}` after `{...textarea}`, silently swallowing any caller-provided `onChange`.
  3. The character counter (`{length} / 1500 simvol`) is not exposed via `aria-live="polite"` or `aria-describedby`, so screen-reader users are not notified as they approach or exceed the limit.
- **Recommendation:** Pass `optional` through in `TextField`, call `textarea.onChange?.(event)` in `TextArea`, and add `aria-live="polite"` to the counter `<p>`.

### m6. Minor readability & accessibility polish in `idea-form.tsx`
- **Where:** `src/components/idea-form.tsx` (lines 26–43, 78–79, 177)
- **Issue:**
  1. `clearError` uses a double cast `(event.target as unknown as HTMLInputElement).name`; an `instanceof` guard (`HTMLInputElement | HTMLTextAreaElement`) is cleaner and safer.
  2. `showErrors` checks `name in next`, which would still be truthy if a key held `undefined`; `Boolean(next[name as keyof FieldErrors])` is safer.
  3. Clicking `"Başqa ideya göndər"` unmounts `ThankYou` and drops keyboard focus back to `<body>`.
  4. The submit button does not set `aria-busy={sending}`.
- **Recommendation:** Replace the cast with an `instanceof` check, check truthiness in `showErrors`, move focus into the form when resetting from `ThankYou`, and add `aria-busy={sending}`.

### m7. Subtle Azerbaijani copy & punctuation polish
- **Where:** `src/app/page.tsx` (lines 5–6), `src/lib/submission.ts` (lines 26–27)
- **Issue:** Overall Azerbaijani copy is impressively natural, warm, and idiomatic with accurate `ə, ö, ü, ğ, ş, ç, ı, İ` everywhere. Three tiny refinements would make the register completely seamless:
  1. `src/app/page.tsx:5`: `"Daha çox adamın işinə yarayacaq ideyalara üstünlük veririk."` — `"adamın"` feels slightly colloquial next to the warm editorial tone; `"insanın"` (or `"müəllim və valideynin"`) fits the register better.
  2. `src/app/page.tsx:6`: `"sosial şəbəkələrdə göstəririk."` — `"təqdim edirik."` or `"paylaşırıq."` sounds more natural for releasing an app than `"göstəririk"`.
  3. `src/lib/submission.ts:26–27`: `PHONE_INVALID` and `EMAIL_INVALID` omit trailing periods while all other field errors end with a period.
- **Recommendation:** Polish those three strings for consistent editorial tone and punctuation.

### m8. Minor note on `field-sizing: content` browser coverage
- **Where:** `src/app/globals.css` (line 35)
- **Issue:** `field-sizing-content` (`field-sizing: content`) is not supported in Firefox and older iOS WebViews (common for Instagram/TikTok bio-link traffic). Because `min-h-28` and `resize-y` are already set, degradation is clean (scrolls neatly inside a 112px box with aligned notebook lines), so no JS polyfill is needed—just worth keeping `min-h-28` intact in future CSS edits.

---

## Pillar-by-Pillar & File Coverage Summary

| File | Security & Privacy | Simplicity & Readability | Copy & Anti-AI-Slop UI Craft |
| --- | --- | --- | --- |
| `src/app/api/submit/route.ts` | **M1, M2, M4**, m1, m3 | Clean, compact | Calm, natural Azerbaijani errors (see m3) |
| `src/lib/rate-limit.ts` | **M2** | Very simple | N/A |
| `src/lib/notion.ts` | **M4**, m2 (dry-run safe in prod) | Very clean | N/A |
| `src/lib/submission.ts` | Strong UTF-8/NFC/control/bidi sanitization | Very readable | Natural errors (see m7 punctuation) |
| `src/components/idea-form.tsx` | **M3** (honeypot autofill), m4 | m6 (minor cast & focus) | Strong craft, accessible tap targets, warm tone |
| `src/components/fields.tsx` | Clean | m5 (`optional`, `onChange`) | Clean ruled-notebook craft; m5 (`aria-live`) |
| `src/app/page.tsx` | Clean | Minimal, clear | Excellent anti-AI-slop layout; m7 (2 word tweaks) |
| `src/app/layout.tsx` | Clean | Minimal | `Source Serif 4` + `IBM Plex Sans` (`latin-ext` covers `ə/Ə`), `lang="az"` |
| `src/app/not-found.tsx` | Clean | Minimal | Natural Azerbaijani, 44px tap target |
| `src/app/globals.css` | Clean | Locked custom palette | Exact `AGENTS.md` tokens, WCAG AA+ contrast, m8 note |
| `src/app/icon.svg` | Clean static SVG | Minimal | Bespoke forest-green `İ` emblem, no AI sparkles |
| `next.config.ts` | m1 (4 required headers present) | Minimal | N/A |
| `.env.example` | Clean, no secrets | Clear | Accurate Azerbaijani comments |
| `README.md` | **M4** (log table mismatch) | Clear, practical | Notion columns match `notion.ts` 100% |
