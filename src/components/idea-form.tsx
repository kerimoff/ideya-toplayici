"use client";

import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import {
  ROLES,
  validateSubmission,
  type FieldErrors,
  type Submission,
  type SubmitResponse,
} from "@/lib/submission";
import { ErrorText, TextArea, TextField } from "./fields";

const SEND_FAILED =
  "Göndərmək alınmadı. Yazdıqlarınız yerindədir: internet bağlantınızı yoxlayıb yenidən cəhd edin.";

export function IdeaForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  // Kept after sending, so a second idea does not mean retyping contact details.
  const [person, setPerson] = useState<Submission>();

  function showErrors(next: FieldErrors) {
    flushSync(() => setErrors(next));
    const inputs = Array.from(formRef.current?.elements ?? []) as HTMLInputElement[];
    inputs
      .find(({ name }) => next[name as keyof FieldErrors] || (name === "phone" && next.contact))
      ?.focus();
  }

  function clearError(event: ChangeEvent<HTMLFormElement>) {
    const target: EventTarget = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    const field = target.name as keyof FieldErrors;
    const isContact = field === "phone" || field === "email";
    if (!errors[field] && !(isContact && errors.contact)) return;
    setErrors({
      ...errors,
      [field]: undefined,
      contact: isContact ? undefined : errors.contact,
    });
  }

  function startAnother() {
    flushSync(() => setSent(false));
    // Contact details are still filled in, so go straight to the new idea.
    formRef.current?.querySelector<HTMLElement>("#what")?.focus();
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const values = Object.fromEntries(new FormData(event.currentTarget));
    setFormError("");
    const result = validateSubmission(values);
    if (!result.ok) return showErrors(result.fieldErrors);

    setErrors({});
    setSending(true);
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body: SubmitResponse = await response.json();
      if (response.ok && body.ok) {
        setPerson(result.data);
        setSent(true);
      } else {
        // A proxy in between may answer without our error text.
        setFormError(("error" in body && body.error) || SEND_FAILED);
        if ("fieldErrors" in body && body.fieldErrors) showErrors(body.fieldErrors);
      }
    } catch {
      setFormError(SEND_FAILED);
    } finally {
      setSending(false);
    }
  }

  if (sent && person) {
    return <ThankYou firstName={person.name.split(" ")[0]} onAgain={startAnother} />;
  }

  const contactErrorId = errors.contact ? "contact-error" : undefined;

  return (
    // method="post" keeps personal data out of the URL if someone submits before the script loads.
    <form
      ref={formRef}
      method="post"
      noValidate
      onSubmit={handleSubmit}
      onChange={clearError}
      aria-label="İdeya forması"
      className="space-y-7 rounded-lg border border-stone bg-card px-5 py-7 sm:p-9"
    >
      <fieldset aria-describedby={errors.role ? "role-error" : undefined}>
        <legend className="mb-2.5 font-medium">Kimsiniz?</legend>
        <div className="flex flex-wrap gap-2.5">
          {ROLES.map((role) => (
            <label
              key={role}
              className={`relative flex min-h-11 cursor-pointer items-center rounded-full border px-4.5 transition-colors hover:border-forest has-checked:border-forest has-checked:bg-sage has-checked:font-medium has-checked:text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest ${errors.role ? "border-terracotta" : "border-stone-deep"}`}
            >
              <input
                type="radio"
                name="role"
                value={role}
                required
                defaultChecked={person?.role === role}
                className="sr-only"
              />
              {role}
            </label>
          ))}
        </div>
        <ErrorText id="role-error">{errors.role}</ErrorText>
      </fieldset>

      <TextField
        name="name"
        label="Ad və soyad"
        autoComplete="name"
        aria-required
        defaultValue={person?.name}
        error={errors.name}
      />

      <fieldset aria-describedby="contact-note">
        <legend className="font-medium">Əlaqə</legend>
        <p id="contact-note" className="mt-0.5 mb-4 text-[0.9375rem] text-muted">
          Telefon və ya e-poçtdan ən azı birini yazın.
        </p>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <TextField
            name="phone"
            label="Telefon / WhatsApp"
            type="tel"
            autoComplete="tel"
            placeholder="+994 50 123 45 67"
            defaultValue={person?.phone}
            error={errors.phone}
            groupErrorId={contactErrorId}
          />
          <TextField
            name="email"
            label="E-poçt"
            type="email"
            autoComplete="email"
            placeholder="ad@numune.az"
            defaultValue={person?.email}
            error={errors.email}
            groupErrorId={contactErrorId}
          />
        </div>
        <ErrorText id="contact-error">{errors.contact}</ErrorText>
      </fieldset>

      <TextArea
        name="what"
        label="Tətbiq nə etməlidir?"
        placeholder="Məsələn: ibtidai sinif şagirdləri üçün gündəlik 5 dəqiqəlik vurma cədvəli məşqi..."
        error={errors.what}
      />
      <TextArea
        name="why"
        label="Niyə lazımdır? Hansı çətinliyi həll edir?"
        placeholder="Məsələn: uşaqlar vurma cədvəlini tez unudur, dərsdə isə təkrara vaxt çatmır..."
        error={errors.why}
      />
      <TextArea
        name="how"
        label="Necə istifadə edərdiniz?"
        optional
        placeholder="Məsələn: dərsin əvvəlində bütün siniflə, axşam isə evdə valideynlə birlikdə..."
        error={errors.how}
      />

      <div aria-hidden="true" className="pointer-events-none sr-only">
        <label htmlFor="website">Bu xananı boş saxlayın</label>
        {/* Autofill here would lose a real idea, hence the hints for browsers and password managers. */}
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="new-password"
          data-1p-ignore="true"
          data-lpignore="true"
        />
      </div>

      <div>
        <p role="alert" className="text-terracotta not-empty:mb-4">
          {formError}
        </p>
        <button
          type="submit"
          disabled={sending}
          aria-busy={sending}
          className="min-h-13 w-full cursor-pointer rounded-md bg-forest px-8 text-[1.0625rem] font-medium text-card transition-colors hover:bg-forest-deep disabled:cursor-wait disabled:bg-forest-deep sm:w-auto"
        >
          {sending ? "Göndərilir..." : "İdeyanı göndər"}
        </button>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Əlaqə məlumatlarınız yalnız bu ideya və layihə yenilikləri üçün istifadə olunur, üçüncü
          tərəflərlə paylaşılmır.
        </p>
      </div>
    </form>
  );
}

function ThankYou({ firstName, onAgain }: { firstName: string; onAgain: () => void }) {
  return (
    <section className="rounded-lg border border-stone bg-card px-5 py-9 sm:p-10">
      {/* Focus moves here so the message is on screen and read aloud once the form is gone. */}
      <h2
        ref={(heading) => heading?.focus()}
        tabIndex={-1}
        className="scroll-mt-16 font-serif text-3xl font-semibold wrap-anywhere outline-none"
      >
        Təşəkkür edirik, {firstName}!
      </h2>
      <p className="mt-4 max-w-prose leading-relaxed text-muted">
        İdeyanız bizə çatdı, onu diqqətlə oxuyacağıq. Hazırlamaq üçün seçsək, yazdığınız əlaqə
        vasitəsilə sizə xəbər verəcəyik.
      </p>
      <button
        type="button"
        onClick={onAgain}
        className="mt-7 min-h-12 w-full cursor-pointer rounded-md border border-forest px-6 font-medium text-forest transition-colors hover:bg-sage sm:w-auto"
      >
        Başqa ideya göndər
      </button>
    </section>
  );
}
