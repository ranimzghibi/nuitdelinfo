import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/*
 * Square, uppercase, widely tracked — the "ALL STORIES" button of the reference.
 * primary: solid ink · secondary/outline: thin ink outline · water: teal fill.
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-none text-[0.72rem] font-bold tracking-[0.16em] whitespace-nowrap uppercase transition-[background-color,color,border-color,box-shadow,transform] duration-200 select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-ink text-white hover:bg-teal-600",
        secondary: "border border-ink/80 bg-transparent text-ink hover:bg-ink hover:text-white",
        outline: "border border-ink/80 bg-transparent text-ink hover:bg-ink hover:text-white",
        ghost: "text-ink hover:bg-paper",
        sand: "bg-white text-ink hover:bg-paper",
        water: "bg-teal-600 text-white hover:bg-teal-700",
        danger: "bg-coral-600 text-white hover:bg-coral-600/90",
        link: "px-0 tracking-[0.12em] text-teal-600 underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-4",
        md: "h-11 px-6",
        lg: "h-13 px-8 text-[0.78rem]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-variant={variant ?? "primary"} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
