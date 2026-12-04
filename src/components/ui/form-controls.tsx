import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full rounded-none border border-ink/15 bg-white px-4 text-ink placeholder:text-muted/80 transition-colors hover:border-ink/40 focus-visible:border-teal-600 focus-visible:shadow-[0_0_0_1px_var(--color-teal-600)] focus-visible:outline-none aria-invalid:border-coral-600 disabled:opacity-60";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldBase, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldBase, "min-h-28 py-3", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(fieldBase, "h-11 appearance-none bg-white", className)} {...props}>
      {children}
    </select>
  );
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("label-caps text-ink", className)} {...props} />;
}

type FieldProps = {
  id: string;
  label: string;
  hint?: ReactNode;
  errors?: string[];
  children: ReactNode;
  className?: string;
};

/** Label + control + hint + error, wired with aria attributes by id convention. */
export function Field({ id, label, hint, errors, children, className }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !errors?.length && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {errors?.length ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-coral-600">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}

/** Spread onto the control inside a <Field> to link hint/error text. */
export function fieldAria(id: string, errors?: string[]) {
  return {
    id,
    name: id,
    "aria-invalid": errors?.length ? true : undefined,
    "aria-describedby": errors?.length ? `${id}-error` : `${id}-hint`,
  } as const;
}
