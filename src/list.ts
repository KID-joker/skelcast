export interface SkeletonListPlan<T> {
  /** Stable name of the list, authored alongside its placeholder factory. */
  readonly scope: string;
  readonly count: number;
  readonly createItem: () => T;
  readonly getKey: (item: T) => string | number;
}

export interface SkeletonRow<T> {
  readonly key: string;
  readonly value: T;
  readonly placeholder: boolean;
}

/** Instantiate a pre-authored plan. Never inspect or infer the shape of data. */
export function skList<T>(
  items: readonly T[] | null | undefined,
  loading: boolean,
  plan: SkeletonListPlan<T>,
): SkeletonRow<T>[] {
  if (!loading) {
    return (items ?? []).map((value) => {
      const key = plan.getKey(value);
      return {
        key: `real:${plan.scope}:${typeof key}:${key}`,
        value,
        placeholder: false,
      };
    });
  }

  if (!plan.scope.trim()) throw new TypeError("A skeleton list needs a non-empty scope.");
  if (!Number.isSafeInteger(plan.count) || plan.count < 0) {
    throw new RangeError("Skeleton count must be a non-negative safe integer.");
  }

  return Array.from({ length: plan.count }, (_, index) => ({
    key: `sk:${plan.scope}:${index}`,
    value: plan.createItem(),
    placeholder: true,
  }));
}
