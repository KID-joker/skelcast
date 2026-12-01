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

export interface SkeletonPreviewControllerOptions {
  /** Pass the application's development flag; disabled controllers perform no work. */
  readonly enabled: boolean;
  readonly root?: HTMLElement;
  readonly parameter?: string;
  /** Defaults to the root document's location.search, including for hash routers. */
  readonly getSearch?: () => string;
  /** Subscribe to application navigation, including pushState-based router changes. */
  readonly subscribe?: (sync: () => void) => () => void;
}

export interface SkeletonPreviewController {
  readonly sync: () => void;
  readonly dispose: () => void;
}

const previewOwners = new WeakSet<HTMLElement>();

/** Own one preview root until disposal; never changes content or loading state. */
export function createSkeletonPreviewController(
  options: SkeletonPreviewControllerOptions,
): SkeletonPreviewController {
  const inert = { sync() {}, dispose() {} };
  if (!options.enabled) return inert;
  const root = options.root ?? (typeof document === "undefined" ? undefined : document.documentElement);
  if (!root) return inert;
  const parameter = options.parameter ?? "sk-preview";
  if (!parameter.trim()) throw new TypeError("Preview parameter must not be empty.");
  if (previewOwners.has(root)) throw new Error("A preview controller already owns this root.");

  const previousMode = root.getAttribute("data-sk-preview");
  const previousOpacity = root.style.getPropertyValue("--sk-preview-opacity");
  const previousPriority = root.style.getPropertyPriority("--sk-preview-opacity");
  const view = root.ownerDocument.defaultView;
  const getSearch = options.getSearch ?? (() => view?.location.search ?? "");
  let disposed = false;
  let unsubscribe: (() => void) | undefined;

  const restoreOpacity = () => {
    if (previousOpacity) root.style.setProperty("--sk-preview-opacity", previousOpacity, previousPriority);
    else root.style.removeProperty("--sk-preview-opacity");
  };
  const sync = () => {
    if (disposed) return;
    const raw = new URLSearchParams(getSearch()).get(parameter);
    const opacity = raw?.trim() ? Number(raw) : NaN;
    if (Number.isFinite(opacity) && opacity >= 0 && opacity <= 1) {
      setSkeletonPreview(true, { root, opacity });
    } else {
      root.removeAttribute("data-sk-preview");
      restoreOpacity();
    }
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    view?.removeEventListener("popstate", sync);
    view?.removeEventListener("hashchange", sync);
    try {
      unsubscribe?.();
    } finally {
      if (previousMode === null) root.removeAttribute("data-sk-preview");
      else root.setAttribute("data-sk-preview", previousMode);
      restoreOpacity();
      previewOwners.delete(root);
    }
  };

  previewOwners.add(root);
  view?.addEventListener("popstate", sync);
  view?.addEventListener("hashchange", sync);
  try {
    unsubscribe = options.subscribe?.(sync);
    sync();
  } catch (error) {
    dispose();
    throw error;
  }
  return { sync, dispose };
}
