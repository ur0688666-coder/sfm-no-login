import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-bold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer select-none text-black",
  {
    variants: {
      variant: {
        default: "bg-indigo-500 text-black hover:bg-indigo-400 shadow-sm dark:bg-indigo-400 dark:text-black dark:hover:bg-indigo-300",
        secondary: "bg-slate-200 text-black hover:bg-slate-300 dark:bg-slate-200 dark:text-black dark:hover:bg-slate-300",
        outline: "border border-slate-300 bg-white text-black hover:bg-slate-100 dark:bg-slate-100 dark:text-black dark:hover:bg-slate-200 shadow-2xs",
        ghost: "text-black hover:bg-slate-200 dark:text-white dark:hover:bg-slate-800",
        destructive: "bg-rose-500 text-black hover:bg-rose-400 shadow-sm",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp suppressHydrationWarning className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
