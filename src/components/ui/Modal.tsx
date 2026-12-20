"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  variant?: "sheet" | "dialog";
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  variant = "sheet",
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-cocoa/70 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={[
          "animate-sheet-up flex max-h-[90vh] w-full flex-col border-[3px] border-cocoa bg-oat-light shadow-brutal-lg",
          variant === "sheet"
            ? "rounded-t-[6px] sm:max-w-lg sm:rounded-[4px]"
            : "max-w-md rounded-[4px] mx-3",
        ].join(" ")}
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-cocoa bg-oat px-3.5 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="font-display text-2xl text-cocoa">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-cocoa/75">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border-2 border-cocoa bg-oat-light text-cocoa shadow-brutal-sm brutal-press cursor-pointer hover:bg-orange hover:text-oat-light"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-4 sm:px-5">{children}</div>

        {footer && (
          <div className="border-t-2 border-cocoa bg-oat px-3.5 py-3.5 sm:px-5 sm:py-4">{footer}</div>
        )}
      </div>
    </div>
  );
}
