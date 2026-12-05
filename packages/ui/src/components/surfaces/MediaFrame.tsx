import { forwardRef, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "../../lib/cn";

export type MediaFrameFit = "contain" | "cover";
export type MediaFrameDimensions = Readonly<{ width: number; height: number }>;

export type MediaFrameImageProps = Omit<
  ComponentPropsWithoutRef<"img">,
  "alt" | "children" | "dangerouslySetInnerHTML" | "height" | "src" | "width"
> & {
  alt: string;
  src: string;
  width?: number;
  height?: number;
};

type ImageOptions = Omit<MediaFrameImageProps, "alt" | "height" | "src" | "width">;

export type MediaFrameProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "dangerouslySetInnerHTML"> & {
  alt: string;
  src: string;
  dimensions?: MediaFrameDimensions;
  /** Positive width to height ratio. Defaults to the intrinsic ratio or 1. */
  ratio?: number;
  fit?: MediaFrameFit;
  position?: CSSProperties["objectPosition"];
  imageProps?: ImageOptions;
  renderImage?: (props: MediaFrameImageProps) => ReactNode;
};

function isPositiveFinite(value: number | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export const MediaFrame = forwardRef<HTMLDivElement, MediaFrameProps>(({
  alt,
  src,
  dimensions,
  ratio,
  fit = "contain",
  position = "center",
  imageProps,
  renderImage,
  className,
  style,
  ...props
}, ref) => {
  const intrinsic = dimensions && isPositiveFinite(dimensions.width) && isPositiveFinite(dimensions.height)
    ? dimensions
    : undefined;
  const intrinsicRatio = intrinsic ? intrinsic.width / intrinsic.height : undefined;
  const layoutRatio = isPositiveFinite(ratio) ? ratio : isPositiveFinite(intrinsicRatio) ? intrinsicRatio : 1;
  const mediaImage: MediaFrameImageProps = {
    ...imageProps,
    alt,
    src,
    width: intrinsic?.width,
    height: intrinsic?.height,
    className: cn("absolute inset-0 block size-full", imageProps?.className),
    style: { ...imageProps?.style, objectFit: fit, objectPosition: position }
  };

  return (
    <div
      {...props}
      className={cn("relative min-w-0 overflow-hidden rounded-[var(--ui-radius-media,var(--radius-lg,0.5rem))]", className)}
      ref={ref}
      style={{ ...style, aspectRatio: layoutRatio }}
    >
      {renderImage ? renderImage(mediaImage) : <img {...mediaImage} />}
    </div>
  );
});

MediaFrame.displayName = "MediaFrame";
