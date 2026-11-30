export type ImageState = "empty" | "loading" | "decoding" | "ready" | "error";

export interface ImageSource {
  readonly src?: string | undefined;
  readonly srcSet?: string | undefined;
  readonly sizes?: string | undefined;
}

export function normalizeImageSource(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

export function imageSourceKey(source: ImageSource): string {
  return JSON.stringify([
    normalizeImageSource(source.src) ?? "",
    normalizeImageSource(source.srcSet) ?? "",
    normalizeImageSource(source.sizes) ?? "",
  ]);
}

export function initialImageState(source: ImageSource): ImageState {
  return normalizeImageSource(source.src) || normalizeImageSource(source.srcSet) ? "loading" : "empty";
}

/** Observe only the actual image's lifecycle; no DOM scanning, geometry reads or duplicate requests. */
export function observeImage(
  image: HTMLImageElement,
  onState: (state: ImageState) => void,
): () => void {
  let disposed = false;
  let generation = 0;

  const source = (): ImageSource => ({
    src: image.getAttribute("src") ?? undefined,
    srcSet: image.getAttribute("srcset") ?? undefined,
    sizes: image.getAttribute("sizes") ?? undefined,
  });
  const identity = () => `${imageSourceKey(source())}:${image.currentSrc}`;
  const emit = (state: ImageState) => { if (!disposed) onState(state); };

  const fail = () => {
    generation += 1;
    emit(initialImageState(source()) === "empty" ? "empty" : "error");
  };

  const decode = () => {
    if (initialImageState(source()) === "empty") {
      generation += 1;
      emit("empty");
      return;
    }
    if (image.naturalWidth === 0) {
      fail();
      return;
    }

    const ticket = ++generation;
    const resource = identity();
    emit("decoding");

    const current = () => !disposed && ticket === generation && resource === identity();
    try {
      const result = typeof image.decode === "function" ? image.decode() : Promise.resolve();
      void result.then(
        () => { if (current()) emit("ready"); },
        () => { if (current()) emit("error"); },
      );
    } catch {
      if (current()) emit("error");
    }
  };

  image.addEventListener("load", decode);
  image.addEventListener("error", fail);

  const initial = initialImageState(source());
  emit(initial);
  if (initial !== "empty" && image.complete) decode();

  return () => {
    disposed = true;
    generation += 1;
    image.removeEventListener("load", decode);
    image.removeEventListener("error", fail);
  };
}
