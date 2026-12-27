import type { Submission } from "./submission";

const NOTION_PAGES_URL = "https://api.notion.com/v1/pages";
const NOTION_VERSION = "2022-06-28";
const TIMEOUT_MS = 8000;

function richText(content: string) {
  return { rich_text: content ? [{ text: { content } }] : [] };
}

export function buildNotionPage(submission: Submission, databaseId: string, now = new Date()) {
  return {
    parent: { database_id: databaseId },
    properties: {
      Ad: { title: [{ text: { content: submission.name } }] },
      Rol: { select: { name: submission.role } },
      Telefon: { phone_number: submission.phone || null },
      Email: { email: submission.email || null },
      "Nə (Təsvir)": richText(submission.what),
      "Niyə (Problem)": richText(submission.why),
      "Necə (İstifadə)": richText(submission.how),
      Status: { select: { name: "Yeni" } },
      Tarix: { date: { start: now.toISOString() } },
    },
  };
}

/** Its message is always a short code that is safe to log. README.md explains each one. */
export class SaveError extends Error {}

function isDryRun() {
  const { NODE_ENV, NOTION_DRY_RUN } = process.env;
  return NOTION_DRY_RUN === "true" && (NODE_ENV === "development" || NODE_ENV === "test");
}

/** Saves an idea to Notion, or throws a SaveError. */
export async function saveSubmission(submission: Submission): Promise<void> {
  if (isDryRun()) {
    const { role, what, why, how } = submission;
    console.info("[dry-run] Submission accepted, nothing sent to Notion:", {
      role,
      whatLength: what.length,
      whyLength: why.length,
      howLength: how.length,
    });
    return;
  }

  const apiKey = process.env.NOTION_API_KEY?.trim();
  const databaseId = process.env.NOTION_DATABASE_ID?.trim();
  if (!apiKey || !databaseId) throw new SaveError("missing_env");

  const response = await fetch(NOTION_PAGES_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Notion-Version": NOTION_VERSION,
    },
    body: JSON.stringify(buildNotionPage(submission, databaseId)),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch((error: unknown) => {
    // The original error is dropped because it can quote request details.
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new SaveError(timedOut ? "timeout" : "network_error");
  });

  // The body is never needed; cancelling it frees the connection.
  response.body?.cancel().catch(() => {});
  if (!response.ok) throw new SaveError(`notion_${response.status}`);
}
