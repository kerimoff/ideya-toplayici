import { useState } from "react";
import type { FieldErrors } from "@/lib/submission";
import { TextArea } from "./fields";

const examples = [
  {
    why: "Uşaqlar vurma cədvəlini tez unudurlar. Təkrara vaxt çatmır.",
    what: "Uşaqlar hər gün 5 dəqiqəlik oyunda çətin misalları təkrar etsinlər.",
    how: "Dərsin əvvəlində bütün siniflə birlikdə oynayardıq.",
  },
  {
    why: "Oğlum hekayədə hadisələrin ardıcıllığını qarışdırır.",
    what: "Oğlum hekayəyə uyğun şəkilləri düzgün ardıcıllıqla düzsün.",
    how: "Axşamlar bir hekayə oxuyub şəkilləri birlikdə düzərdik.",
  },
  {
    why: "Həmişə eyni uşaqlar əl qaldırır. Hamıya söz vermək istəyirəm.",
    what: "Hər sual üçün bir şagird seçsin. Adlar təkrarlanmasın.",
    how: "Dərsin sonunda mövzunu təkrarlayanda istifadə edərdim.",
  },
];

export function IdeaFields({ errors }: { errors: FieldErrors }) {
  const [index, setIndex] = useState(0);
  const example = examples[index];
  const optionalLabel = "Necə istifadə edərdiniz?";

  return (
    <div className="idea-fields">
      <TextArea
        name="why"
        label="Sizi ən çox nə çətinliyə salır?"
        placeholder={example.why}
        error={errors.why}
      />
      <div className="mb-1 flex min-h-11 justify-end">
        <button
          type="button"
          className="text-action"
          onClick={() => setIndex((index + 1) % examples.length)}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 8a7 7 0 0 1 12-3l2 2m0-5v5h-5M17 12a7 7 0 0 1-12 3l-2-2m0 5v-5h5" />
          </svg>
          Başqa nümunə
        </button>
        <span className="sr-only" aria-live="polite">
          {example.why} {example.what}
        </span>
      </div>
      <TextArea
        name="what"
        label="Tətbiq sizə necə kömək edə bilər?"
        placeholder={example.what}
        error={errors.what}
      />
      <details className="group mt-1">
        <summary className="text-action w-fit text-[0.9375rem]">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            stroke="currentColor"
            strokeWidth="1.5"
            className="shrink-0"
          >
            <path d="M2 8h12" />
            <path d="M8 2v12" className="group-open:hidden" />
          </svg>
          {optionalLabel} (istəyə bağlı)
        </summary>
        <TextArea
          name="how"
          label={optionalLabel}
          optional
          placeholder={example.how}
          error={errors.how}
        />
      </details>
      <div className="mt-3 flex flex-col-reverse items-center justify-between gap-2 sm:mt-4 sm:flex-row">
        <p className="text-center text-sm text-muted sm:text-left">
          Növbəti addımda əlaqə məlumatlarınızı yazın.
        </p>
        <button type="submit" className="primary-action w-full sm:w-auto">
          Davam et
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 20 20"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 10h15m-6-6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
