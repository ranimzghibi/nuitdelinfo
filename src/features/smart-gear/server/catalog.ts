import "server-only";
import { toProductFacts } from "../domain/adapter";
import type { ProductFacts } from "../domain/types";

/**
 * Product source of truth: Decathlon JSON files in data/catalog (any file
 * dropped there becomes a product). Bundled at build time rather than read from
 * disk, so it does not depend on `process.cwd()` on serverless hosts.
 */
const CATALOG = import.meta.glob<unknown>("/data/catalog/*.json", { import: "default", eager: true });
let cache: ProductFacts[] | undefined;

export function listProducts(): ProductFacts[] {
  if (!cache) {
    cache = Object.keys(CATALOG)
      .sort()
      .flatMap((key) => {
        const file = key.slice(key.lastIndexOf("/") + 1);
        try {
          return [toProductFacts(file.replace(/\.json$/, ""), CATALOG[key])];
        } catch (error) {
          console.error(`[catalog] skipped ${file}:`, error instanceof Error ? error.message : error);
          return [];
        }
      });
  }
  return cache;
}

export function getProduct(slug: string): ProductFacts | null {
  return listProducts().find((p) => p.slug === slug) ?? null;
}
