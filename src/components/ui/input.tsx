import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  const hasValue = "value" in props;
  const value = hasValue ? (props.value ?? "") : undefined;

  return (
    <input
      suppressHydrationWarning
      {...props}
      {...(hasValue ? { value } : {})}
      className={cn(
        "h-10 w-full rounded-lg border border-border bg-card px-3 text-sm outline-none text-black dark:text-black placeholder:text-slate-500 dark:placeholder:text-slate-600 focus:ring-2 focus:ring-ring",
        className,
      )}
    />
  );
}

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-sm font-medium", className)} {...props} />;
}

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-border bg-card p-5 shadow-sm", className)} {...props} />;
}

export function Badge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium", className)}
      {...props}
    />
  );
}

export function Select({ className, ...props }: React.ComponentProps<"select">) {
  const hasValue = "value" in props;
  const value = hasValue ? (props.value ?? "") : undefined;

  return (
    <select
      suppressHydrationWarning
      {...props}
      {...(hasValue ? { value } : {})}
      className={cn(
        "h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-100 text-black dark:text-black font-semibold px-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500 [&>option]:text-black [&>option]:bg-white [&>option]:font-semibold",
        className,
      )}
    />
  );
}
