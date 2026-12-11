import * as React from "react";
import { cn } from "./button";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-[#283B33]/15 bg-white px-3.5 py-2 text-sm text-[#283B33] ring-offset-[#F7F7F1] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#283B33]/40 focus-visible:outline-none focus-visible:border-[#47765D] focus-visible:ring-2 focus-visible:ring-[#47765D]/20 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-sans transition-colors",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
