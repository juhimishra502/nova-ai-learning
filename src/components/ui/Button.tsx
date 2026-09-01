import { forwardRef } from "react";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "nova-button inline-flex items-center justify-center gap-2 rounded-[0.8rem] font-display font-semibold tracking-[-0.01em] " +
  "select-none transition-[transform,box-shadow,background-color,opacity] duration-[var(--duration-base)] " +
  "ease-[var(--ease-out)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 " +
  "aria-disabled:pointer-events-none aria-disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary:
    "border border-white/20 bg-primary text-on-primary shadow-glow-cyan hover:bg-cyan-300 hover:shadow-[0_0_0_1px_rgba(235,237,239,0.35),0_10px_36px_-6px_rgba(220,223,226,0.28)]",
  secondary:
    "bg-surface-raised text-ink ring-1 ring-border hover:bg-surface-hover hover:ring-border-strong",
  ghost: "bg-transparent text-ink-muted hover:bg-space-800/70 hover:text-ink",
  danger:
    "bg-danger text-space-950 hover:brightness-110 shadow-[0_8px_28px_-8px_rgba(220,223,226,0.3)]",
};

/* Sizes keep a >=44px touch target on md/lg for large fingers. */
const sizes: Record<ButtonSize, string> = {
  sm: "min-h-[2.25rem] px-4 text-sm",
  md: "min-h-touch px-6 text-base",
  lg: "min-h-[3.25rem] px-8 text-lg",
};

/** Shared class recipe so <Button> and <ButtonLink> look identical. */
export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  block = false,
  className?: string,
): string {
  return cn(base, variants[variant], sizes[size], block && "w-full", className);
}

type IconProps = { leadingIcon?: ReactNode; trailingIcon?: ReactNode };

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  IconProps & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    block?: boolean;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      block = false,
      leadingIcon,
      trailingIcon,
      className,
      children,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={buttonClasses(variant, size, block, className)}
        {...props}
      >
        {leadingIcon ? (
          <span aria-hidden="true" className="text-[1.15em] leading-none">
            {leadingIcon}
          </span>
        ) : null}
        {children}
        {trailingIcon ? (
          <span aria-hidden="true" className="text-[1.15em] leading-none">
            {trailingIcon}
          </span>
        ) : null}
      </button>
    );
  },
);

export type ButtonLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "href"
> &
  IconProps & {
    href: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    block?: boolean;
    className?: string;
    children?: ReactNode;
    "aria-label"?: string;
  };

/** A resilient document link styled as a button. Use for navigation actions. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  block = false,
  leadingIcon,
  trailingIcon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <a className={buttonClasses(variant, size, block, className)} {...props}>
      {leadingIcon ? (
        <span aria-hidden="true" className="text-[1.15em] leading-none">
          {leadingIcon}
        </span>
      ) : null}
      {children}
      {trailingIcon ? (
        <span aria-hidden="true" className="text-[1.15em] leading-none">
          {trailingIcon}
        </span>
      ) : null}
    </a>
  );
}
