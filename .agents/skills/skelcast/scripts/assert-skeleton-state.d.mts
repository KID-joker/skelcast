import type { Page } from "@playwright/test";

interface CommonChecks {
  /** One request-owning container, with an explicit aria-busy attribute. */
  scope: string;
  /** Page-relative exclusions, including headings, descriptions and fixed labels. */
  staticContent: { selector: string; text: string }[];
  controls?: string[];
  /** Scope-relative, distinct terminal-state selectors. */
  empty: string;
  error: string;
  spinner?: string;
  /** Scope-relative regions with separate request/native-image owners. Test them separately. */
  independentRegions?: string[];
  rows?: { selector: string; count: number };
  timeout?: number;
}

export type SkeletonStateContract = CommonChecks & (
  | { state: "loading"; placeholderCount: number; fields: { selector: string; count: number }[] }
  | { state: "success"; fields: { selector: string; values: string[] }[] }
  | { state: "empty" | "error"; fields?: never }
);

export function assertSkeletonState(page: Page, contract: SkeletonStateContract): Promise<void>;
