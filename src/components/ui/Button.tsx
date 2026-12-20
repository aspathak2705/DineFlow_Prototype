"use client";

import React from "react";

type ButtonVariant = "primary" | "secondary" | "dark" | "outline" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-orange text-oat-light border-2 border-cocoa shadow-brutal-sm hover:bg-orange-dark",
  secondary:
    "bg-green text-oat border-2 border-cocoa shadow-brutal-sm hover:bg-green-dark",
  dark: "bg-cocoa text-oat border-2 border-cocoa shadow-brutal-sm hover:bg-cocoa-dark",
  outline:
    "bg-oat-light text-cocoa border-2 border-cocoa shadow-brutal-sm hover:bg-oat-deep",
  danger:
    "bg-cocoa-dark text-orange border-2 border-cocoa shadow-brutal-sm hover:bg-cocoa",
  ghost: "bg-transparent text-cocoa border-2 border-transparent hover:bg-oat-deep",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-3.5 text-sm font-bold",
  md: "min-h-[46px] px-5 text-sm font-bold",
  lg: "min-h-[52px] px-6 text-base font-bold",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-[3px] uppercase tracking-wider cursor-pointer select-none",
        "brutal-press",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:transform-none",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
