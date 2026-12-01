import { useCallback, useEffect, useState, type CSSProperties, type ImgHTMLAttributes } from "react";
import { createSkeletonPreviewController, type SkeletonPreviewControllerOptions } from "./preview.js";
import {
  imageSourceKey,
  initialImageState,
  normalizeImageSource,
  observeImage,
  type ImageSource,
  type ImageState,
} from "./image.js";

export type SkeletonStyle = CSSProperties & { [key: `--sk-${string}`]: string | number | undefined };

/** Mount once at the application boundary; supply a stable router subscription if needed. */
export function useSkeletonPreview(options: SkeletonPreviewControllerOptions): void {
  useEffect(() => {
    const controller = createSkeletonPreviewController(options);
    return controller.dispose;
  }, [options.enabled, options.root, options.parameter, options.getSearch, options.subscribe]);
}

export function useSkeletonImage(source: ImageSource) {
  const key = imageSourceKey(source);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [snapshot, setSnapshot] = useState<{ key: string; state: ImageState }>(() => ({
    key,
    state: initialImageState(source),
  }));
  const imageRef = useCallback((node: HTMLImageElement | null) => { setImage(node); }, []);

  useEffect(() => {
    if (!image) return;
    return observeImage(image, (state) => { setSnapshot({ key, state }); });
  }, [image, key]);

  // A changed URL is pending immediately, before the passive effect can run.
  const state = snapshot.key === key ? snapshot.state : initialImageState(source);
  return {
    imageRef,
    state,
    pending: state === "loading" || state === "decoding",
    failed: state === "empty" || state === "error",
  };
}

export interface SkeletonImageProps extends ImageSource {
  alt: string;
  moduleLoading?: boolean;
  /** className/style apply to the stable layout wrapper. */
  className?: string;
  style?: SkeletonStyle;
  shape?: "rect" | "circle";
  loading?: "eager" | "lazy";
  imgProps?: Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "sizes" | "alt" | "loading" | "children">;
}

export function SkeletonImage({
  src,
  srcSet,
  sizes,
  alt,
  moduleLoading = false,
  className,
  style,
  shape = "rect",
  loading = "lazy",
  imgProps,
}: SkeletonImageProps) {
  const source = { src, srcSet, sizes };
  const { imageRef, state, pending, failed } = useSkeletonImage(source);
  const busy = moduleLoading || pending;
  const accessiblePlaceholder = (state !== "ready" || moduleLoading) && alt !== "";

  return (
    <div
      className={className}
      style={style}
      data-sk="image"
      data-sk-shape={shape}
      data-sk-state={state}
      data-sk-loading={busy}
      data-sk-fallback={!busy && failed}
      aria-busy={busy}
      role={accessiblePlaceholder ? "img" : undefined}
      aria-label={accessiblePlaceholder ? alt : undefined}
    >
      <img
        {...imgProps}
        key={imageSourceKey(source)}
        ref={imageRef}
        src={normalizeImageSource(src)}
        srcSet={normalizeImageSource(srcSet)}
        sizes={normalizeImageSource(sizes)}
        alt={alt}
        loading={loading}
        data-sk-image="true"
        aria-hidden={state !== "ready" || moduleLoading ? true : undefined}
      />
    </div>
  );
}
