import { isIP } from "node:net";
import { SaveError, saveSubmission } from "@/lib/notion";
import { rateLimit } from "@/lib/rate-limit";
import { validateSubmission, type SubmitResponse } from "@/lib/submission";

const MAX_BODY_BYTES = 32 * 1024;

const UNREADABLE = "Məlumatları oxuya bilmədik. Zəhmət olmasa, yenidən cəhd edin.";

function reply(body: SubmitResponse, status = 200, headers?: Record<string, string>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function isJson(request: Request) {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  return type === "application/json";
}

// Vercel sets both headers itself. Elsewhere the last forwarded address is the one
// added by the nearest proxy; earlier ones can be made up by the visitor.
function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").at(-1);
  const ip = (request.headers.get("x-real-ip") ?? forwarded ?? "").trim();
  return isIP(ip) ? ip : "unknown";
}

/** Returns null when the body is too large or is not a JSON object. */
async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.body) return null;

  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    // Leaving the loop early cancels the stream, so oversized bodies are never fully read.
    for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > MAX_BODY_BYTES) return null;
      chunks.push(chunk);
    }
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  // Other websites must not send ideas through their visitors' browsers. Requiring JSON
  // makes browsers ask for CORS permission first, which this route never gives.
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return reply({ ok: false, error: UNREADABLE }, 403);
  }
  if (!isJson(request)) return reply({ ok: false, error: UNREADABLE }, 415);

  const retryAfter = rateLimit(clientIp(request));
  if (retryAfter > 0) {
    const minutes = Math.ceil(retryAfter / 60);
    return reply(
      {
        ok: false,
        error: `Qısa müddətdə bir neçə dəfə göndərdiniz. Zəhmət olmasa, ${minutes} dəqiqə sonra yenidən cəhd edin.`,
      },
      429,
      { "Retry-After": String(retryAfter) },
    );
  }

  const body = await readJsonObject(request);
  if (!body) return reply({ ok: false, error: UNREADABLE }, 400);

  // Honeypot: people never see this field, so a filled one means a bot.
  // The log line makes it possible to notice if browser autofill ever trips it.
  if (body.website) {
    console.info("[submit] honeypot");
    return reply({ ok: true });
  }

  const result = validateSubmission(body);
  if (!result.ok) {
    return reply(
      { ok: false, error: "Bəzi xanaları yoxlamaq lazımdır.", fieldErrors: result.fieldErrors },
      400,
    );
  }

  try {
    await saveSubmission(result.data);
  } catch (error) {
    console.error(`[submit] ${error instanceof SaveError ? error.message : "unexpected_error"}`);
    return reply(
      { ok: false, error: "İdeyanızı indi qəbul edə bilmədik. Zəhmət olmasa, bir azdan yenidən cəhd edin." },
      500,
    );
  }

  return reply({ ok: true });
}
