"use client";

import { useState } from "react";
import { createFoodArtwork } from "@/lib/images";

interface SafeImageProps {
  src?: string | null;
  alt: string;
  fallbackSubtitle?: string;
  className?: string;
}

export function SafeImage({
  src,
  alt,
  fallbackSubtitle = "CampusCrave",
  className,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc =
    !failed && src && src.trim().length > 0
      ? src
      : createFoodArtwork(alt, fallbackSubtitle);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
