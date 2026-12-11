import * as React from "react";
import { cn } from "./button";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "warm" | "gold" | "outline";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variantStyles = {
    default: "bg-[#47765D]/10 text-[#283B33] border-[#47765D]/25",
    secondary: "bg-[#DCE9DF] text-[#283B33] border-[#B2CCB8]",
    warm: "bg-[#C86D51]/15 text-[#A6543B] border-[#C86D51]/30",
    gold: "bg-[#B8973E]/15 text-[#8F742B] border-[#B8973E]/30",
    outline: "text-[#283B33] border-[#283B33]/20 bg-[#FDFDFB]",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors font-sans tracking-wide",
        variantStyles[variant],
        className
      )}
      {...props}
    />
  );
}
