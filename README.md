# İdeya Toplayıcı

A small Azerbaijani-only site where teachers, parents and educators send in ideas for apps that would help them teach. Each idea lands in a Notion database.

Next.js (App Router), TypeScript, Tailwind CSS, Zod, Vitest.

## 1. Run it locally

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

To try the form before Notion is ready, uncomment `NOTION_DRY_RUN=true` in `.env.local`. Nothing is sent to Notion; the terminal shows the role and text lengths only. Dry-run works only with `pnpm dev` and in tests; a production build always needs real Notion credentials.

| Command | What it does |
| --- | --- |
| `pnpm test` | Validation and API tests |
| `pnpm typecheck` | TypeScript check |
| `pnpm build` | Production build (downloads the fonts, so it needs internet access) |

## 2. Set up Notion

1. Create an internal integration at <https://www.notion.so/my-integrations> with the **Insert content** capability. Copy its secret into `NOTION_API_KEY`.
2. Create a full-page database with exactly these columns. Names are case-sensitive, including the Azerbaijani letters and brackets.

   | Column | Type |
   | --- | --- |
   | `Ad` | Title (rename the default `Name` column) |
   | `Rol` | Select |
   | `Telefon` | Phone |
   | `Email` | Email |
   | `Nə (Təsvir)` | Text |
   | `Niyə (Problem)` | Text |
   | `Necə (İstifadə)` | Text |
   | `Status` | **Select** (not Notion's separate "Status" type) |
   | `Tarix` | Date |

   Select options (`Müəllim`, `Yeni` and so on) are created by the first submission that uses them.
3. In the database, open **••• → Connections** and add your integration.
4. Open the database as a full page and copy the 32-character ID from its URL, the part before `?v=`, into `NOTION_DATABASE_ID`:
   `https://www.notion.so/workspace/`**`0123456789abcdef0123456789abcdef`**`?v=...`

If an idea does not arrive, look for `[submit]` in the server log:

| Log | Usual cause |
| --- | --- |
| `[submit] missing_env` | `NOTION_API_KEY` or `NOTION_DATABASE_ID` is not set |
| `[submit] notion_401` | Wrong secret |
| `[submit] notion_403` | The integration lacks the **Insert content** capability |
| `[submit] notion_404` | Wrong ID, or the integration is not connected to the database |
| `[submit] notion_400` | A column name or type differs from the table above, or the ID is malformed |
| `[submit] notion_429`, `notion_5xx` | Notion is busy or down; try again later |
| `[submit] timeout` | Notion did not answer within 8 seconds; check the database, the idea may still have been saved |
| `[submit] network_error` | Notion could not be reached, or the secret contains stray characters |
| `[submit] honeypot` | A bot filled the hidden field, so the idea was ignored on purpose |

Names, contacts and idea texts are never logged.

## 3. Deploy to Vercel

1. Push the repository to GitHub and import it at <https://vercel.com/new>. The defaults are fine.
2. Add `NOTION_API_KEY` and `NOTION_DATABASE_ID` under **Environment Variables**.
3. Deploy, send one test idea and check that it appears in Notion.

## Good to know

- Validation lives in `src/lib/submission.ts` and is shared by the form and the API.
- The limit of 5 requests per 10 minutes per IP is kept in memory, so each Vercel instance counts separately. It slows down casual spam; add a Vercel Firewall rule if you need a strict limit.
- The IP comes from `x-real-ip`, then from the last address in `x-forwarded-for`. Vercel sets both itself. On another host, make sure your proxy overwrites `x-real-ip`, otherwise visitors can fake it.
