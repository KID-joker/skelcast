export interface SkeletonPreviewOptions {
  readonly root?: HTMLElement;
  readonly opacity?: number;
}

/** Call from a development-only entry. Changes no loading state or application data. */
export function setSkeletonPreview(enabled: boolean, options: SkeletonPreviewOptions = {}): void {
  const { opacity } = options;
  if (opacity !== undefined && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1)) {
    throw new RangeError("Preview opacity must be between 0 and 1.");
  }
  const root = options.root ?? (typeof document === "undefined" ? undefined : document.documentElement);
  if (!root) return;
  if (opacity !== undefined) root.style.setProperty("--sk-preview-opacity", String(opacity));
  if (enabled) root.setAttribute("data-sk-preview", "overlay");
  else root.removeAttribute("data-sk-preview");
}
