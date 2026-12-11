import * as React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "secondary" | "ghost" | "link" | "warm";
  size?: "default" | "sm" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#47765D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F7F1] disabled:opacity-50 disabled:pointer-events-none active:scale-[0.99]";

    const variantStyles = {
      default:
        "bg-[#47765D] text-white hover:bg-[#375D49] shadow-subtle hover:shadow-card",
      secondary:
        "bg-[#DCE9DF] text-[#283B33] hover:bg-[#C2D7C7] border border-[#283B33]/10",
      warm:
        "bg-[#C86D51] text-white hover:bg-[#A6543B] shadow-subtle hover:shadow-card",
      outline:
        "border border-[#283B33]/15 bg-[#FDFDFB] hover:bg-[#DCE9DF]/40 text-[#283B33] hover:border-[#283B33]/25",
      ghost:
        "hover:bg-[#DCE9DF]/40 text-[#283B33]",
      link:
        "text-[#47765D] underline-offset-4 hover:underline hover:text-[#375D49] p-0 h-auto",
    };

    const sizeStyles = {
      default: "h-11 px-5 py-2.5 text-sm rounded-xl",
      sm: "h-9 px-3.5 text-xs rounded-lg",
      lg: "h-13 px-7 text-base rounded-2xl font-semibold",
      icon: "h-10 w-10 rounded-xl",
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

