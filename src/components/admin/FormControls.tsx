"use client";

import { cn } from "@/lib/cn";

const inputBase =
  "h-11 w-full rounded-xl border bg-white px-4 text-[15px] text-ink-900 placeholder:text-ink-300 focus:outline-none focus:ring-4";

function ring(error?: string) {
  return error
    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
    : "border-ink-200 focus:border-brand-500 focus:ring-brand-500/15";
}

export function TextInput({
  label,
  name,
  hint,
  error,
  prefix,
  className,
  ...rest
}: {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  prefix?: string;
  className?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-semibold text-ink-800">
        {label}
      </label>
      <div className="relative mt-1.5">
        {prefix && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-400">
            {prefix}
          </span>
        )}
        <input
          id={name}
          name={name}
          aria-invalid={error ? true : undefined}
          className={cn(inputBase, ring(error), prefix && "pl-9")}
          {...rest}
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-ink-400">{hint}</p>
      )}
    </div>
  );
}

export function TextArea({
  label,
  name,
  hint,
  error,
  className,
  ...rest
}: {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  className?: string;
} & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-semibold text-ink-800">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        className={cn(
          "mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-ink-900 placeholder:text-ink-300 focus:outline-none focus:ring-4",
          ring(error),
        )}
        {...rest}
      />
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-ink-400">{hint}</p>
      )}
    </div>
  );
}

export function Select({
  label,
  name,
  options,
  error,
  hint,
  className,
  ...rest
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  error?: string;
  hint?: string;
  className?: string;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-semibold text-ink-800">
        {label}
      </label>
      <select
        id={name}
        name={name}
        className={cn(inputBase, ring(error), "mt-1.5")}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-ink-400">{hint}</p>
      )}
    </div>
  );
}

export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink-200 bg-white p-4">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
      />
      <span>
        <span className="block text-sm font-semibold text-ink-800">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs text-ink-500">{description}</span>
        )}
      </span>
    </label>
  );
}

/** Edits a string[] as one item per line — simpler than a repeater widget. */
export function ListInput({
  label,
  value,
  onChange,
  hint,
  rows = 8,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  hint?: string;
  rows?: number;
}) {
  return (
    <div>
      <label htmlFor="features" className="block text-sm font-semibold text-ink-800">
        {label}
      </label>
      <textarea
        id="features"
        rows={rows}
        value={value.join("\n")}
        onChange={(e) =>
          onChange(
            e.target.value
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean),
          )
        }
        className={cn(
          "mt-1.5 w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-[15px] text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15",
        )}
      />
      <p className="mt-1.5 text-xs text-ink-400">{hint ?? "One per line."}</p>
    </div>
  );
}

export function Banner({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: React.ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl border p-3.5 text-sm",
        tone === "error"
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700",
      )}
    >
      {children}
    </div>
  );
}
