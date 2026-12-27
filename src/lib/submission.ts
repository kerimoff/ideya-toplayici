import { z } from "zod";

export const ROLES = ["Müəllim", "Valideyn", "Təhsil işçisi", "Digər"] as const;
export const MAX_TEXT = 1500;

// Control characters, lone surrogates, invisible bidi overrides and the BOM.
// Newlines and tabs are handled separately because textareas need them.
const UNSAFE_CHARS = /[\p{Cc}\p{Cs}\u202A-\u202E\u2066-\u2069\uFEFF]/gu;

function cleanText(value: string) {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .split("\n")
    .map((line) => line.replace(UNSAFE_CHARS, ""))
    .join("\n")
    .trim();
}

function cleanLine(value: string) {
  return cleanText(value).replace(/\s+/g, " ");
}

const NAME_REQUIRED = "Adınızı və soyadınızı yazın.";
const PHONE_INVALID = "Telefon nömrəsini yoxlayın, məsələn: +994 50 123 45 67.";
const EMAIL_INVALID = "E-poçt ünvanını yoxlayın, məsələn: ad@numune.az.";
const TEXT_TOO_LONG = `Mətn ${MAX_TEXT} simvoldan uzun olmamalıdır.`;

function isPhone(value: string) {
  const digits = value.replace(/\D/g, "").length;
  return /^\+?[\d\s().-]+$/.test(value) && digits >= 7 && digits <= 15;
}

function requiredText(message: string) {
  return z
    .string({ error: message })
    .transform(cleanText)
    .pipe(z.string().min(10, message).max(MAX_TEXT, TEXT_TOO_LONG));
}

const fields = z.object({
  name: z
    .string({ error: NAME_REQUIRED })
    .transform(cleanLine)
    .pipe(z.string().min(2, NAME_REQUIRED).max(100, "Ad və soyad 100 simvoldan uzun olmamalıdır.")),
  role: z.enum(ROLES, { error: "Kim olduğunuzu seçin." }),
  phone: z
    .string({ error: PHONE_INVALID })
    .default("")
    .transform(cleanLine)
    .pipe(
      z
        .string()
        .max(30, PHONE_INVALID)
        .refine((value) => value === "" || isPhone(value), PHONE_INVALID),
    ),
  email: z
    .string({ error: EMAIL_INVALID })
    .default("")
    .transform(cleanLine)
    .pipe(z.union([z.literal(""), z.email().max(150, "E-poçt ünvanı 150 simvoldan uzun olmamalıdır.")], { error: EMAIL_INVALID })),
  what: requiredText("Tətbiqin sizə necə kömək edəcəyini bir az ətraflı yazın (ən azı 10 simvol)."),
  why: requiredText("Qarşılaşdığınız çətinliyi bir az ətraflı yazın (ən azı 10 simvol)."),
  how: z
    .string({ error: "Mətni yoxlayın." })
    .default("")
    .transform(cleanText)
    .pipe(z.string().max(MAX_TEXT, TEXT_TOO_LONG)),
});

export type Submission = z.infer<typeof fields>;
export type FieldErrors = Partial<Record<keyof Submission | "contact", string>>;
export type SubmitResponse = { ok: true } | { ok: false; error: string; fieldErrors?: FieldErrors };

type Result = { ok: true; data: Submission } | { ok: false; fieldErrors: FieldErrors };

function isBlank(value: unknown) {
  return value == null || (typeof value === "string" && cleanLine(value) === "");
}

const ideaFields = fields.pick({ why: true, what: true, how: true });

function errorsFrom(error?: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error?.issues ?? []) {
    const field = issue.path[0] as keyof Submission | undefined;
    if (field) fieldErrors[field] ??= issue.message;
  }
  return fieldErrors;
}

export function validateIdea(input: Record<string, unknown>): FieldErrors {
  return errorsFrom(ideaFields.safeParse(input).error);
}

/** Shared by the form and the API, so both always apply the same rules and messages. */
export function validateSubmission(input: unknown): Result {
  const result = fields.safeParse(input);
  const fieldErrors = errorsFrom(result.error);

  // Checked outside the schema: Zod skips object-level rules while any field is invalid,
  // and people should see every problem at once.
  const { phone, email } = (input ?? {}) as Record<string, unknown>;
  if (isBlank(phone) && isBlank(email)) {
    fieldErrors.contact = "Sizinlə əlaqə saxlaya bilməyimiz üçün telefon və ya e-poçt yazın.";
  }

  if (result.success && !fieldErrors.contact) return { ok: true, data: result.data };
  return { ok: false, fieldErrors };
}
