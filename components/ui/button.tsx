import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
import { clsx } from "clsx";
const styles = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-2",
  {
    variants: {
      variant: {
        default: "primary",
        outline: "outline-btn",
        ghost: "ghost",
        link: "link",
      },
      size: { default: "px-5 py-3", icon: "size-11", sm: "px-3 py-2" },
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
}: React.ComponentProps<"button"> &
  VariantProps<typeof styles> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={twMerge(clsx(styles({ variant, size }), className))}
      {...props}
    />
  );
}
