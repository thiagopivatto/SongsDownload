"use client";

import { useState } from "react";

const SIZES = {
  sm: { className: "h-12 w-12", px: 48 },
  md: { className: "h-20 w-20", px: 80 },
  lg: { className: "h-28 w-28", px: 112 },
} as const;

export function CoverArt({
  src,
  alt,
  size = "md",
}: {
  src: string | null | undefined;
  alt: string;
  size?: "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const dimension = SIZES[size];
  const initial = alt.trim().slice(0, 1).toUpperCase() || "?";

  if (!src || failed) {
    return (
      <div
        className={`${dimension.className} flex shrink-0 items-center justify-center self-start rounded-md bg-muted text-lg font-semibold text-muted-foreground`}
        style={{ width: dimension.px, height: dimension.px }}
        aria-hidden
      >
        {initial}
      </div>
    );
  }

  return (
    // Cover Art Archive redirects to the image host; a plain img avoids remote-pattern config.
    // Explicit pixels beat Tailwind preflight's `img { max-width: 100%; height: auto }`.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={dimension.px}
      height={dimension.px}
      className={`${dimension.className} max-w-none shrink-0 self-start rounded-md object-cover`}
      style={{ width: dimension.px, height: dimension.px }}
      onError={() => setFailed(true)}
    />
  );
}
