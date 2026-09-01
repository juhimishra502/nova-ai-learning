import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Shared full-bleed frame for Nova's original option artwork. The selected
 * world supplies the accent grade through CSS variables, while each option
 * keeps its own character, setting, and intellectual action.
 */
export function CinematicOptionArt({
  src,
  alt = "",
  position = "center",
  sizes = "(min-width: 1024px) 520px, (min-width: 640px) 50vw, 100vw",
  className,
  children,
}: {
  src: string;
  alt?: string;
  position?: string;
  sizes?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "nova-option-cinema relative overflow-hidden bg-space-950",
        className,
      )}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className="nova-option-cinema-image object-cover transition duration-1000 ease-[var(--ease-out)]"
        style={{ objectPosition: position }}
      />
      <div className="nova-option-cinema-grade absolute inset-0" />
      <div className="nova-option-cinema-light absolute inset-0" />
      {children ? <div className="relative z-10 h-full">{children}</div> : null}
    </div>
  );
}
