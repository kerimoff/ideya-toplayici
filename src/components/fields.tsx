"use client";

import { useState, type ComponentProps } from "react";
import { MAX_TEXT } from "@/lib/submission";

export function ErrorText({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-[0.9375rem] leading-snug text-terracotta">
      {children}
    </p>
  );
}

type FieldProps = { name: string; label: string; error?: string; optional?: boolean };

function Label({ name, label, optional }: FieldProps) {
  return (
    <label htmlFor={name} className="mb-1.5 block font-medium">
      {label}
      {optional && <span className="font-normal text-muted"> (istəyə bağlı)</span>}
    </label>
  );
}

export function TextField({
  name,
  label,
  error,
  optional,
  groupErrorId,
  ...input
}: FieldProps & { groupErrorId?: string } & Omit<ComponentProps<"input">, "name">) {
  const errorId = `${name}-error`;
  return (
    <div>
      <Label name={name} label={label} optional={optional} />
      <input
        {...input}
        id={name}
        name={name}
        aria-invalid={error || groupErrorId ? true : undefined}
        aria-describedby={error ? errorId : groupErrorId}
        className="field-input"
      />
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
}

export function TextArea({
  name,
  label,
  error,
  optional,
  onChange,
  ...textarea
}: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const [length, setLength] = useState(0);
  const errorId = `${name}-error`;
  return (
    <div>
      <Label name={name} label={label} optional={optional} />
      <textarea
        {...textarea}
        id={name}
        name={name}
        aria-required={!optional}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => {
          setLength(event.target.value.length);
          onChange?.(event);
        }}
        className="field-input field-ruled"
      />
      {/* No maxLength: it would silently cut pasted text. The counter appears near the limit;
          its element is always there because screen readers only announce changes inside it. */}
      <p
        aria-live="polite"
        className={`text-sm not-empty:mt-1.5 ${length > MAX_TEXT ? "text-terracotta" : "text-muted"}`}
      >
        {length > MAX_TEXT - 300 && `${length} / ${MAX_TEXT} simvol`}
      </p>
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
}
