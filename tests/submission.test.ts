import { describe, expect, it } from "vitest";
import { MAX_TEXT, validateIdea, validateSubmission } from "@/lib/submission";
import { validInput } from "./helpers";

function errorsFor(change: Record<string, unknown>) {
  const result = validateSubmission({ ...validInput, ...change });
  return result.ok ? [] : Object.keys(result.fieldErrors);
}

describe("validateIdea", () => {
  it("checks only the idea before asking for contact details", () => {
    const { why, what } = validInput;
    expect(validateIdea({ why, what })).toEqual({});
    expect(validateIdea({ why, what, email: "invalid" })).toEqual({});
    expect(validateSubmission({ why, what }).ok).toBe(false);
  });

  it("uses the same validation messages and limits as the final submission", () => {
    const idea = { why: "  ", what: "qısa", how: "ə".repeat(MAX_TEXT + 1) };
    const result = validateSubmission({ ...validInput, ...idea });
    expect(Object.keys(validateIdea(idea)).sort()).toEqual(["how", "what", "why"]);
    expect(validateIdea(idea)).toEqual(!result.ok && result.fieldErrors);
  });
});

describe("validateSubmission", () => {
  it("keeps every Azerbaijani letter intact", () => {
    const what = "əƏ öÖ üÜ ğĞ şŞ çÇ ıI iİ";
    const result = validateSubmission({ ...validInput, what });
    expect(result.ok && result.data.what).toBe(what);
  });

  it("trims, joins split accents and removes control characters but keeps line breaks", () => {
    const result = validateSubmission({
      ...validInput,
      name: "  Gu\u0308nel \u0000\n Əliyeva ",
      why: "Birinci sətir\u0007\r\nikinci sətir\u202E",
    });
    expect(result.ok && result.data.name).toBe("Günel Əliyeva");
    expect(result.ok && result.data.why).toBe("Birinci sətir\nikinci sətir");
  });

  it("needs a phone or an email, and accepts either or both", () => {
    expect(errorsFor({ phone: " ", email: "" })).toEqual(["contact"]);
    expect(errorsFor({ phone: undefined, email: "ad@numune.az" })).toEqual([]);
    expect(errorsFor({ email: "ad@numune.az" })).toEqual([]);
  });

  it("rejects malformed contacts without also calling them missing", () => {
    expect(errorsFor({ phone: "salam" })).toEqual(["phone"]);
    expect(errorsFor({ phone: "", email: "ad@" })).toEqual(["email"]);
  });

  it("enforces roles and length limits", () => {
    expect(errorsFor({ role: "Admin" })).toEqual(["role"]);
    expect(errorsFor({ name: "Ə" })).toEqual(["name"]);
    expect(errorsFor({ what: "qısa" })).toEqual(["what"]);
    expect(errorsFor({ why: "ə".repeat(MAX_TEXT) })).toEqual([]);
    expect(errorsFor({ how: "ə".repeat(MAX_TEXT + 1) })).toEqual(["how"]);
  });

  it("reports all problems at once, in our own words", () => {
    for (const input of [{}, null, { name: 1, role: 2, phone: 3, what: [], why: {} }]) {
      const result = validateSubmission(input);
      expect(result.ok).toBe(false);
      expect(JSON.stringify(result)).not.toMatch(/invalid|expected/i);
    }
    const result = validateSubmission({});
    expect(!result.ok && Object.keys(result.fieldErrors).sort()).toEqual(
      ["contact", "name", "role", "what", "why"],
    );
  });
});

describe("contact and text boundaries", () => {
  it.each([
    [{ phone: undefined, email: undefined }, ["contact"]],
    [{ phone: "\u0000 ", email: "\t\u007f" }, ["contact"]],
    [{ phone: "1234567", email: undefined }, []],
    [{ phone: "+123456789012345" }, []],
    [{ phone: "123456", email: "test@example.org" }, ["phone"]],
    [{ phone: "1234567890123456" }, ["phone"]],
    [{ email: "test@" }, ["email"]],
  ] as const)("checks both contact fields after cleaning %j", (change, errors) => {
    expect(errorsFor(change)).toEqual(errors);
  });

  it("reports the email length limit in Azerbaijani", () => {
    const email = "a".repeat(138) + "@example.org";
    expect(errorsFor({ email })).toEqual([]);
    const result = validateSubmission({ ...validInput, email: "a" + email });
    expect(!result.ok && result.fieldErrors.email).toBe("E-poçt ünvanı 150 simvoldan uzun olmamalıdır.");
  });

  it.each(["what", "why", "how"])("checks %s length after stripping controls", (field) => {
    const full = "ğ".repeat(MAX_TEXT);
    expect(errorsFor({ [field]: full + "\u0085" })).toEqual([]);
    expect(errorsFor({ [field]: full + "İ" })).toEqual([field]);
    expect(errorsFor({ [field]: "ə".repeat(9) + "\u0000" })).toEqual(field === "how" ? [] : [field]);
  });
});
