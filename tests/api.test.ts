import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/submit/route";
import { resetRateLimit } from "@/lib/rate-limit";
import { validInput } from "./helpers";

const fetchMock = vi.fn<typeof fetch>();
const errorLog = vi.spyOn(console, "error");
const infoLog = vi.spyOn(console, "info");

function submit(body: unknown, ip = "203.0.113.1", headers: Record<string, string> = {}) {
  return POST(
    new Request("http://localhost/api/submit", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetRateLimit();
  vi.stubGlobal("fetch", fetchMock.mockReset().mockResolvedValue(Response.json({})));
  vi.stubEnv("NOTION_API_KEY", "test-key");
  vi.stubEnv("NOTION_DATABASE_ID", "test-db");
  vi.stubEnv("NOTION_DRY_RUN", "");
  errorLog.mockReset().mockReturnValue(undefined);
  infoLog.mockReset().mockReturnValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/submit", () => {
  it("writes a valid idea to the documented Notion columns", async () => {
    const response = await submit(validInput);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });

    const page = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(page.parent).toEqual({ database_id: "test-db" });
    expect(page.properties).toMatchObject({
      Ad: { title: [{ text: { content: validInput.name } }] },
      Rol: { select: { name: "Müəllim" } },
      Telefon: { phone_number: validInput.phone },
      Email: { email: null },
      "Nə (Təsvir)": { rich_text: [{ text: { content: validInput.what } }] },
      "Niyə (Problem)": { rich_text: [{ text: { content: validInput.why } }] },
      "Necə (İstifadə)": { rich_text: [] },
      Status: { select: { name: "Yeni" } },
      Tarix: { date: { start: expect.any(String) } },
    });
  });

  it("quietly accepts bots without calling Notion", async () => {
    const response = await submit({ ...validInput, website: "https://spam.example" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(infoLog.mock.calls).toEqual([["[submit] honeypot"]]);
  });

  it("rejects requests other websites could send, without using up the visitor's limit", async () => {
    for (let i = 0; i < 6; i++) {
      expect((await submit(validInput, undefined, { "content-type": "text/plain" })).status).toBe(415);
      expect((await submit(validInput, undefined, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    }
    expect(fetchMock).not.toHaveBeenCalled();

    const own = { "content-type": "Application/JSON; charset=utf-8", "sec-fetch-site": "same-origin" };
    expect((await submit(validInput, undefined, own)).status).toBe(200);
  });

  it("does not let visitors dodge the limit with made-up addresses", async () => {
    for (let i = 0; i < 5; i++) await submit(validInput, `198.51.100.${i}, 203.0.113.1`);
    expect((await submit(validInput, "198.51.100.9, 203.0.113.1")).status).toBe(429);
    for (let i = 0; i < 5; i++) await submit(validInput, `made-up-${i}`);
    expect((await submit(validInput, "made-up-9")).status).toBe(429);
    expect((await submit(validInput, "203.0.113.1", { "x-real-ip": "2001:db8::1" })).status).toBe(200);
  });

  it("never lets responses be cached", async () => {
    expect((await submit(validInput)).headers.get("Cache-Control")).toBe("no-store");
    expect((await submit("{")).headers.get("Cache-Control")).toBe("no-store");
  });

  it("rejects broken, non-object, oversized and invalid bodies", async () => {
    const bodies = ["{", "[]", "null", "", "x".repeat(40_000), {}];
    for (const [index, body] of bodies.entries()) {
      expect((await submit(body, `203.0.113.${index}`)).status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("limits each IP to 5 requests", async () => {
    for (let i = 0; i < 5; i++) expect((await submit(validInput)).status).toBe(200);
    const blocked = await submit(validInput);
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toContain(" 10 dəqiqə sonra");
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await submit(validInput, "203.0.113.2")).status).toBe(200);
  });

  it("keeps Notion errors and personal data out of responses and logs", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ code: "validation_error", message: `bad ${validInput.phone}` }, { status: 400 }),
    );
    const response = await submit(validInput);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toMatch(/notion|validation_error/i);

    expect(errorLog.mock.calls).toEqual([["[submit] notion_400"]]);
  });

  it("supports dry-run locally without logging personal data", async () => {
    vi.stubEnv("NOTION_DRY_RUN", "true");
    expect((await submit(validInput)).status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(JSON.stringify(infoLog.mock.calls)).not.toContain(validInput.name);
  });

  it.each(["production", "staging", undefined])("ignores dry-run when NODE_ENV is %s", async (env) => {
    vi.stubEnv("NODE_ENV", env);
    vi.stubEnv("NOTION_DRY_RUN", "true");
    vi.stubEnv("NOTION_API_KEY", " ");
    expect((await submit(validInput)).status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(errorLog.mock.calls).toEqual([["[submit] missing_env"]]);
  });

  it("trims credentials pasted with a trailing newline", async () => {
    vi.stubEnv("NOTION_API_KEY", "test-key\n");
    vi.stubEnv("NOTION_DATABASE_ID", " test-db\n");
    await submit(validInput);
    const options = fetchMock.mock.calls[0][1];
    expect(options?.headers).toMatchObject({ Authorization: "Bearer test-key" });
    expect(JSON.parse(String(options?.body)).parent).toEqual({ database_id: "test-db" });
  });

  it("tells timeouts apart in the log", async () => {
    fetchMock.mockRejectedValueOnce(new DOMException("private detail", "TimeoutError"));
    expect((await submit(validInput)).status).toBe(500);
    expect(errorLog.mock.calls).toEqual([["[submit] timeout"]]);
  });

  it("counts UTF-8 bytes even without Content-Length", async () => {
    const json = JSON.stringify({ ...validInput, extra: "ə".repeat(15000) });
    const exact = json + " ".repeat(32768 - Buffer.byteLength(json));
    expect((await submit(exact)).status).toBe(200);
    expect((await submit(exact + " ")).status).toBe(400);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed JSON without echoing the body", async () => {
    const response = await submit('{"name":"private",');
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: expect.stringMatching(/^Məlumatları/) });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("resets exactly ten minutes after the first request, even after retries", async () => {
    vi.useFakeTimers();
    for (let i = 0; i < 5; i++) await submit(validInput);
    vi.advanceTimersByTime(599999);
    const blocked = await submit(validInput);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBe("1");
    expect((await blocked.json()).error).toContain(" 1 dəqiqə sonra");
    expect(fetchMock).toHaveBeenCalledTimes(5);
    vi.advanceTimersByTime(1);
    expect((await submit(validInput)).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it("writes sanitized email-only submissions even with production dry-run set", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NOTION_DRY_RUN", "true");
    vi.useFakeTimers();
    const how = "ə ö ü ğ ş ç ı İ\nİkinci sətir";
    const response = await submit({
      ...validInput, phone: undefined, email: " test\u0000@example.org ", how: how + "\u007f",
    });
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.notion.com/v1/pages");
    expect(options?.method).toBe("POST");
    expect(JSON.parse(String(options?.body)).properties).toMatchObject({
      Telefon: { phone_number: null },
      Email: { email: "test@example.org" },
      "Necə (İstifadə)": { rich_text: [{ text: { content: how } }] },
      Tarix: { date: { start: new Date().toISOString() } },
    });
  });

  it("requires a database in production even with dry-run enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NOTION_DRY_RUN", "true");
    vi.stubEnv("NOTION_DATABASE_ID", "");
    expect((await submit(validInput)).status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([401, 429, 500, 503, "network"])("masks upstream failure %s", async (status) => {
    const detail = "private-upstream-detail";
    if (typeof status === "string") fetchMock.mockRejectedValueOnce(new Error(detail));
    else if (status === 503) fetchMock.mockResolvedValueOnce(new Response(detail, { status }));
    else fetchMock.mockResolvedValueOnce(Response.json({ code: detail, message: detail }, { status }));
    const response = await submit(validInput);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      ok: false,
      error: "İdeyanızı indi qəbul edə bilmədik. Zəhmət olmasa, bir azdan yenidən cəhd edin.",
    });
    const code = typeof status === "string" ? "network_error" : `notion_${status}`;
    expect(errorLog.mock.calls).toEqual([[`[submit] ${code}`]]);
  });
});
