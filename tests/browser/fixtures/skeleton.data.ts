import type { SkeletonListPlan } from "../../../src/index.js";

export interface Story {
  id: string;
  title: string;
  points: number;
}

/** Test application data, excluded from the runtime package. */
export const skeletonData = {
  stories: {
    scope: "stories",
    count: 3,
    createItem: (): Story => ({ id: "", title: "", points: 0 }),
    getKey: (story: Story) => story.id,
  } satisfies SkeletonListPlan<Story>,
};

export async function fetchStories(signal: AbortSignal): Promise<Story[]> {
  const response = await fetch("/api/stories", { signal });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}
