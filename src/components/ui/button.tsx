import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white font-bold shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.02] active:scale-[0.98]",
        destructive:
          "bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 hover:bg-red-500/20 font-bold",
        outline:
          "border border-[#E5EDE7] dark:border-[#1E4530] bg-transparent text-[#004d24] dark:text-[#F0FDF4] hover:bg-[#F2F7F3] dark:hover:bg-[#0C2418]",
        secondary:
          "bg-[#3CB84C]/10 dark:bg-[#3CB84C]/20 text-[#006830] dark:text-emerald-300 border border-[#3CB84C]/30 hover:bg-[#3CB84C]/25",
        ghost:
          "hover:bg-[#3CB84C]/10 text-[#004d24] dark:text-emerald-300",
        link: "text-[#006830] dark:text-[#86efac] underline-offset-4 hover:underline",
        emerald:
          "bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] text-white font-bold shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-[1.02] active:scale-[0.98]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 rounded-lg px-3 text-xs",
        lg: "h-11 rounded-xl px-6 font-bold",
        pill: "h-9 rounded-full px-4 text-xs font-bold",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
