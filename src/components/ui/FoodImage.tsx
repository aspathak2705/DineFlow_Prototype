"use client";

import React, { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

interface FoodImageProps {
  src: string;
  alt: string;
  categoryName?: string;
  className?: string;
  priority?: boolean;
}

export function FoodImage({
  src,
  alt,
  categoryName,
  className = "h-full w-full",
  priority = false,
}: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-green p-4 text-center text-oat ${className}`}
      >
        <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-[3px] border-2 border-oat bg-orange text-oat-light">
          <UtensilsCrossed className="h-5 w-5" />
        </div>
        <p className="font-display text-lg leading-tight tracking-tight text-oat">
          {alt}
        </p>
        {categoryName && (
          <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-oat-deep">
            {categoryName}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
