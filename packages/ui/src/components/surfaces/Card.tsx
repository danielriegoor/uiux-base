import {
  createElement,
  forwardRef,
  type ComponentPropsWithoutRef,
  type HTMLAttributes
} from "react";
import { cn } from "../../lib/cn";

const cardSurface = "grid min-w-0 gap-[var(--ui-space-surface,1rem)] rounded-[var(--ui-radius-surface,var(--radius-lg,0.5rem))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-[var(--ui-space-surface,1rem)] text-start text-[var(--ui-text-body)] font-[family-name:var(--ui-font-family,inherit)] shadow-[shadow:var(--ui-shadow-surface,0_0_transparent)]";
const cardAction = "transition-colors hover:border-[var(--ui-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-ring)] focus-visible:ring-offset-2 motion-reduce:transition-none";

export type CardProps = HTMLAttributes<HTMLElement> & {
  as?: "article" | "section" | "div";
};

export const Card = forwardRef<HTMLElement, CardProps>(({
  as = "article",
  className,
  ...props
}, ref) => createElement(as, { ...props, className: cn(cardSurface, className), ref }));

Card.displayName = "Card";

/** A whole-surface link for content without nested interactive elements. */
export type CardLinkProps = ComponentPropsWithoutRef<"a"> & { href: string };

export const CardLink = forwardRef<HTMLAnchorElement, CardLinkProps>(({
  className,
  ...props
}, ref) => (
  <a {...props} className={cn(cardSurface, cardAction, className)} ref={ref} />
));

CardLink.displayName = "CardLink";

/** A whole-surface action. Use phrasing content with no nested interactive elements. */
export type CardButtonProps = ComponentPropsWithoutRef<"button">;

export const CardButton = forwardRef<HTMLButtonElement, CardButtonProps>(({
  className,
  type = "button",
  ...props
}, ref) => (
  <button
    {...props}
    className={cn(cardSurface, cardAction, "disabled:pointer-events-none disabled:opacity-50", className)}
    ref={ref}
    type={type}
  />
));

CardButton.displayName = "CardButton";

type CardSlotProps = ComponentPropsWithoutRef<"div">;

export const CardHeader = forwardRef<HTMLDivElement, CardSlotProps>(({ className, ...props }, ref) => (
  <div {...props} className={cn("grid min-w-0 gap-[var(--ui-space-component-sm,0.5rem)]", className)} ref={ref} />
));

CardHeader.displayName = "CardHeader";

export type CardTitleProps = ComponentPropsWithoutRef<"h2"> & {
  as?: "h2" | "h3" | "h4";
};

export const CardTitle = forwardRef<HTMLHeadingElement, CardTitleProps>(({
  as: Heading = "h2",
  className,
  ...props
}, ref) => (
  <Heading
    {...props}
    className={cn("m-0 min-w-0 wrap-anywhere text-base font-semibold text-[var(--ui-text-strong)]", className)}
    ref={ref}
  />
));

CardTitle.displayName = "CardTitle";

export const CardDescription = forwardRef<HTMLParagraphElement, ComponentPropsWithoutRef<"p">>(({
  className,
  ...props
}, ref) => (
  <p
    {...props}
    className={cn("m-0 min-w-0 wrap-anywhere text-sm text-[var(--ui-text-muted)]", className)}
    ref={ref}
  />
));

CardDescription.displayName = "CardDescription";

export const CardBody = forwardRef<HTMLDivElement, CardSlotProps>(({ className, ...props }, ref) => (
  <div {...props} className={cn("min-w-0 wrap-anywhere", className)} ref={ref} />
));

CardBody.displayName = "CardBody";

export const CardFooter = forwardRef<HTMLDivElement, CardSlotProps>(({ className, ...props }, ref) => (
  <div
    {...props}
    className={cn("flex min-w-0 flex-wrap items-center gap-[var(--ui-space-component-sm,0.5rem)]", className)}
    ref={ref}
  />
));

CardFooter.displayName = "CardFooter";

export const CardMedia = forwardRef<HTMLDivElement, CardSlotProps>(({ className, ...props }, ref) => (
  <div
    {...props}
    className={cn("min-w-0 overflow-hidden rounded-[var(--ui-radius-media,var(--radius-lg,0.5rem))]", className)}
    ref={ref}
  />
));

CardMedia.displayName = "CardMedia";
