"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

const control =
  "w-full rounded-lg border border-line bg-surface px-3 text-sm text-fg placeholder:text-muted/70 transition-colors hover:border-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
  className?: string;
  badge?: ReactNode;
}

export function Field({ label, hint, error, children, className = "", badge }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-fg">
          {label}
        </label>
        {badge}
      </div>
      {children(id, describedBy)}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type TextProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & { label: string; hint?: string; error?: string; badge?: ReactNode; wrapperClassName?: string };

export function TextInput({ label, hint, error, badge, wrapperClassName, className = "", ...rest }: TextProps) {
  return (
    <Field label={label} hint={hint} error={error} badge={badge} className={wrapperClassName}>
      {(id, d) => <input id={id} aria-describedby={d} aria-invalid={Boolean(error) || undefined} className={`${control} h-10 ${className}`} {...rest} />}
    </Field>
  );
}

type AreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & { label: string; hint?: string; error?: string; badge?: ReactNode; wrapperClassName?: string };

export function TextArea({ label, hint, error, badge, wrapperClassName, className = "", rows = 4, ...rest }: AreaProps) {
  return (
    <Field label={label} hint={hint} error={error} badge={badge} className={wrapperClassName}>
      {(id, d) => <textarea id={id} rows={rows} aria-describedby={d} aria-invalid={Boolean(error) || undefined} className={`${control} py-2 leading-relaxed ${className}`} {...rest} />}
    </Field>
  );
}

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & { label: string; hint?: string; wrapperClassName?: string; options: { value: string; label: string }[] };

export function SelectInput({ label, hint, wrapperClassName, options, className = "", ...rest }: SelectProps) {
  return (
    <Field label={label} hint={hint} className={wrapperClassName}>
      {(id, d) => (
        <select id={id} aria-describedby={d} className={`${control} h-10 ${className}`} {...rest}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? "bg-accent" : "bg-line"}`}
    >
      <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

export const inputClass = control;
