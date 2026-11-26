import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold font-mono transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "bg-[#3CB84C]/15 text-[#006830] dark:text-emerald-400 border-[#3CB84C]/30",
        secondary:
          "bg-[#F2F7F3] dark:bg-[#0C2418] text-[#5E7A66] dark:text-[#86efac] border-[#E5EDE7] dark:border-[#1E4530]",
        destructive:
          "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30",
        outline:
          "border-[#E5EDE7] dark:border-[#1E4530] text-[#004d24] dark:text-[#F0FDF4]",
        coin:
          "bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-amber-950 border-amber-500/40 font-bold shadow-xs",
        streak:
          "bg-emerald-500/10 border-emerald-500/30 text-[#006830] dark:text-emerald-400 font-bold",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
