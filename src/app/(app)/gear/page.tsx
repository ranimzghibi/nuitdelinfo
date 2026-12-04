import { GitCompareArrows, Waves } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/display";
import { listProducts } from "@/features/smart-gear/server/catalog";

export const metadata = { title: "Smart Gear" };

export default function GearCatalogPage() {
  const products = listProducts();
  return (
    <>
      <PageHeader
        eyebrow="Smart Product Experience"
        title="Smart Gear"
        description="Product sheets that adapt to you: simple products stay simple, technical ones get technical — and every level changes the structure, not just the words."
        actions={
          products.length >= 2 ? (
            <Button asChild variant="secondary">
              <Link href={`/gear/compare?a=${products[0].slug}&b=${products[1].slug}`}>
                <GitCompareArrows /> Compare side by side
              </Link>
            </Button>
          ) : null
        }
      />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <li key={p.slug}>
            <Card className="relative flex h-full flex-col gap-3 p-0 transition-colors focus-within:border-teal-600 hover:border-teal-600/50 sm:p-0">
              <div className="overflow-hidden rounded-t-card bg-paper">
                {p.images[0] && (
                  // eslint-disable-next-line @next/next/no-img-element -- Decathlon CDN image from the product data
                  <img src={p.images[0]} alt="" loading="lazy" className="aspect-[4/3] w-full object-contain" />
                )}
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <div className="flex gap-2">
                  <Badge tone="sand">{p.brand}</Badge>
                  <Badge tone={p.complexity.level === "technical" ? "sun" : "aqua"}>{p.complexity.level}</Badge>
                </div>
                <h2 className="font-display text-lg">
                  <Link href={`/gear/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                    {p.name}
                  </Link>
                </h2>
                <p className="line-clamp-2 text-sm text-muted">{p.catchline}</p>
                <p className="mt-auto text-xs text-muted">
                  {p.sections.length} sections · {p.complexity.componentSections} components · {p.complexity.sizeMatrixRows} size-specific values
                </p>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <Card className="mt-8 flex gap-3">
        <Waves className="size-6 shrink-0 text-teal-600" aria-hidden />
        <p className="text-sm text-muted">
          <strong className="text-ink">Surf gear (boards, wetsuits, leashes, wax, ponchos)</strong> will use the same engine as soon as
          verifiable product data is available — any Decathlon product JSON dropped into <code className="text-teal-600">data/catalog</code>{" "}
          appears here automatically. We never invent specifications.
        </p>
      </Card>
    </>
  );
}
