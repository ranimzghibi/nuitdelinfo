import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { toProductFacts } from "../domain/adapter";
import type { ProductFacts } from "../domain/types";

/**
 * Product source of truth: Decathlon JSON files in data/catalog (any file
 * dropped there becomes a product). Read once per server process.
 */
const CATALOG_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "data", "catalog");
let cache: ProductFacts[] | undefined;

export function listProducts(): ProductFacts[] {
  if (!cache) {
    cache = readdirSync(CATALOG_DIR)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .flatMap((file) => {
        try {
          return [toProductFacts(file.replace(/\.json$/, ""), JSON.parse(readFileSync(path.join(CATALOG_DIR, file), "utf8")))];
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
