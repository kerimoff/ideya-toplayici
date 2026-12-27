"use client";

import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import {
  ROLES,
  validateIdea,
  validateSubmission,
  type FieldErrors,
  type Submission,
  type SubmitResponse,
} from "@/lib/submission";
import { IdeaFields } from "./idea-fields";
import { ErrorText, TextField } from "./fields";

const SEND_FAILED =
  "Göndərmək alınmadı. Yazdıqlarınız yerindədir. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.";

export function IdeaForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [step, setStep] = useState<"idea" | "contact" | "sent">("idea");
  // Kept after sending, so a second idea does not mean retyping contact details.
  const [person, setPerson] = useState<Pick<Submission, "name" | "role" | "phone" | "email">>();

  function goTo(next: "idea" | "contact") {
    flushSync(() => {
      setStep(next);
      setFormError("");
      setErrors({});
    });
    formRef.current?.querySelector<HTMLElement>('[aria-current="step"]')?.focus();
  }

  function showErrors(next: FieldErrors) {
    flushSync(() => {
      setSending(false);
      setErrors(next);
      setStep(next.why || next.what || next.how ? "idea" : "contact");
    });
    const details = formRef.current?.querySelector("details");
    if (details && next.how) details.open = true;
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

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (step === "idea") {
      const ideaErrors = validateIdea(values);
      if (Object.keys(ideaErrors).length) return showErrors(ideaErrors);
      return goTo("contact");
    }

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
        const { name, role, phone, email } = result.data;
        setPerson({ name, role, phone, email });
        setStep("sent");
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

  if (step === "sent" && person) {
    return <ThankYou firstName={person.name.split(" ")[0]} onAgain={() => goTo("idea")} />;
  }

  const isIdea = step === "idea";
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
      className="notebook"
    >
      <ol aria-label="Addımlar" className="steps">
        <li tabIndex={-1} aria-current={isIdea ? "step" : undefined}>
          <span aria-hidden="true">
            {isIdea ? (
              1
            ) : (
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path className="checkmark" d="M2 8l4 4 8-8" pathLength="1" />
              </svg>
            )}
          </span>
          İdeyanız
        </li>
        <li tabIndex={-1} aria-current={!isIdea ? "step" : undefined}>
          <span aria-hidden="true">2</span>
          Haqqınızda
        </li>
      </ol>

      {/* Keep both pages mounted so going back preserves answers and the browser's undo history. */}
      <div hidden={!isIdea} className="form-page">
        <IdeaFields errors={errors} />
      </div>
      <fieldset hidden={isIdea} disabled={sending} className="form-page min-w-0 space-y-5">
        <legend className="sr-only">Haqqınızda</legend>
        <fieldset aria-describedby={errors.role ? "role-error" : undefined}>
          <legend className="mb-2.5 font-semibold sm:text-[1.0625rem]">Kimsiniz?</legend>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
            {ROLES.map((role) => (
              <label
                key={role}
                className={`relative flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-2 sm:px-4.5 transition-colors hover:border-forest has-checked:border-forest has-checked:bg-sage has-checked:font-medium has-checked:text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest ${errors.role ? "border-terracotta" : "border-stone-deep"}`}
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
          label="Adınız və soyadınız"
          autoComplete="name"
          aria-required
          defaultValue={person?.name}
          error={errors.name}
        />

        <fieldset aria-describedby="contact-note">
          <legend className="font-semibold sm:text-[1.0625rem]">Əlaqə</legend>
          <p id="contact-note" className="mt-0.5 mb-4 text-[0.9375rem] text-muted">
            Telefon nömrənizi və ya e-poçt ünvanınızı yazın.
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" className="text-action px-1" onClick={() => goTo("idea")}>
              <span aria-hidden="true">←</span> Geri
            </button>
            <button
              type="submit"
              disabled={sending}
              aria-busy={sending}
              className="primary-action flex-1 sm:flex-none"
            >
              {sending ? "Göndərilir..." : "İdeyanı göndər"}
            </button>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Əlaqə məlumatlarınızı yalnız ideyanız və layihə yenilikləri barədə sizə yazmaq üçün
            istifadə edirik. Onları başqaları ilə paylaşmırıq.
          </p>
        </div>
      </fieldset>
      <p role="alert" className="text-terracotta not-empty:mt-4">
        {formError}
      </p>
    </form>
  );
}

function ThankYou({ firstName, onAgain }: { firstName: string; onAgain: () => void }) {
  return (
    <section className="notebook overflow-hidden">
      <svg
        aria-hidden="true"
        viewBox="0 0 170 60"
        width="170"
        height="60"
        className="mb-3"
        stroke="#233f35"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M2 51C50 50 80 25 61 19S38 53 99 30" strokeDasharray="4 5" />
        <g className="paper-plane">
          <path d="M100 26L165 3L140 55L127 39L120 49L117 34Z" fill="#f7be55" />
          <path d="M117 34L165 3L127 39L120 49Z" fill="#fff4d6" />
          <path d="M120 49L127 39L131 44Z" fill="#1f5e4b" />
        </g>
      </svg>
      {/* Focus moves here so the message is on screen and read aloud once the form is gone. */}
      <h2
        ref={(heading) => heading?.focus()}
        tabIndex={-1}
        className="scroll-mt-16 font-serif text-3xl font-semibold wrap-anywhere outline-none"
      >
        Təşəkkür edirik, {firstName}!
      </h2>
      <p className="mt-4 max-w-prose leading-relaxed text-muted">
        İdeyanız bizə çatdı. Onu diqqətlə oxuyacağıq. İdeyanızı seçsək, sizinlə əlaqə saxlayacağıq.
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
