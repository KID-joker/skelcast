import {
  computed,
  defineComponent,
  h,
  onMounted,
  onUnmounted,
  shallowRef,
  toValue,
  watch,
  type ImgHTMLAttributes,
  type MaybeRefOrGetter,
  type PropType,
} from "vue";
import { createSkeletonPreviewController, type SkeletonPreviewControllerOptions } from "./preview.js";
import {
  imageSourceKey,
  initialImageState,
  normalizeImageSource,
  observeImage,
  type ImageSource,
  type ImageState,
} from "./image.js";

/** Call in setup; reactive options replace the controller and unmount restores its root. */
export function useSkeletonPreview(options: MaybeRefOrGetter<SkeletonPreviewControllerOptions>): void {
  let stop: (() => void) | undefined;
  onMounted(() => {
    stop = watch(() => ({ ...toValue(options) }), (current, _previous, onCleanup) => {
      const controller = createSkeletonPreviewController(current);
      onCleanup(controller.dispose);
    }, { immediate: true });
  });
  onUnmounted(() => { stop?.(); });
}

export function useSkeletonImage(source: MaybeRefOrGetter<ImageSource>) {
  const imageRef = shallowRef<HTMLImageElement | null>(null);
  const key = computed(() => imageSourceKey(toValue(source)));
  const snapshot = shallowRef<{ key: string; state: ImageState }>({
    key: key.value,
    state: initialImageState(toValue(source)),
  });

  watch([imageRef, key], ([image, resourceKey], _previous, onCleanup) => {
    if (!image) return;
    onCleanup(observeImage(image, (state) => {
      snapshot.value = { key: resourceKey, state };
    }));
  }, { immediate: true, flush: "post" });

  const state = computed(() => snapshot.value.key === key.value
    ? snapshot.value.state
    : initialImageState(toValue(source)));

  return {
    imageRef,
    state,
    pending: computed(() => state.value === "loading" || state.value === "decoding"),
    failed: computed(() => state.value === "empty" || state.value === "error"),
  };
}

export const SkeletonImage = defineComponent({
  name: "SkeletonImage",
  inheritAttrs: false,
  props: {
    src: String,
    srcSet: String,
    sizes: String,
    alt: { type: String, required: true },
    moduleLoading: Boolean,
    shape: { type: String as PropType<"rect" | "circle">, default: "rect" },
    loading: { type: String as PropType<"eager" | "lazy">, default: "lazy" },
    imgProps: {
      type: Object as PropType<Omit<ImgHTMLAttributes, "src" | "srcset" | "sizes" | "alt" | "loading">>,
      default: () => ({}),
    },
  },
  setup(props, { attrs }) {
    const source = computed(() => ({ src: props.src, srcSet: props.srcSet, sizes: props.sizes }));
    const { imageRef, state, pending, failed } = useSkeletonImage(source);

    return () => {
      const busy = props.moduleLoading || pending.value;
      const accessiblePlaceholder = (state.value !== "ready" || props.moduleLoading) && props.alt !== "";
      return h("div", {
        ...attrs,
        "data-sk": "image",
        "data-sk-shape": props.shape,
        "data-sk-state": state.value,
        "data-sk-loading": String(busy),
        "data-sk-fallback": String(!busy && failed.value),
        "aria-busy": String(busy),
        role: accessiblePlaceholder ? "img" : attrs.role,
        "aria-label": accessiblePlaceholder ? props.alt : attrs["aria-label"],
      }, [h("img", {
        ...props.imgProps,
        key: imageSourceKey(source.value),
        ref: imageRef,
        src: normalizeImageSource(props.src),
        srcset: normalizeImageSource(props.srcSet),
        sizes: normalizeImageSource(props.sizes),
        alt: props.alt,
        loading: props.loading,
        "data-sk-image": "true",
        "aria-hidden": state.value !== "ready" || props.moduleLoading ? "true" : undefined,
      })]);
    };
  },
});
