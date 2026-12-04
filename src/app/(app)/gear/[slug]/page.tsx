import { ExternalLink, GitCompareArrows, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/display";
import { ActivityTracker } from "@/features/ocean-quest/components/activity-tracker";
import { LevelSwitch } from "@/features/smart-gear/components/level-switch";
import { ProductSheet } from "@/features/smart-gear/components/product-sheet";
import { LEVELS, type Level } from "@/features/smart-gear/domain/layouts";
import { getProduct, listProducts } from "@/features/smart-gear/server/catalog";
import { buildSheet } from "@/features/smart-gear/server/sheet";
import { getCurrentUser } from "@/lib/auth/current-user";

export default function GearPage({ params, searchParams }: PageProps<"/gear/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem]" />}>
      <Gear slug={params.then((p) => p.slug)} requested={searchParams.then((p) => p.level)} />
    </Suspense>
  );
}

async function Gear({ slug, requested }: { slug: Promise<string>; requested: Promise<string | string[] | undefined> }) {
  const product = getProduct(await slug);
  if (!product) notFound();
  const user = await getCurrentUser();
  const asked = await requested;
  const level: Level = typeof asked === "string" && (LEVELS as readonly string[]).includes(asked) ? (asked as Level) : (user?.gearLevel ?? "beginner");
  const sheet = await buildSheet(product, level, user?.id);
  const other = listProducts().find((p) => p.slug !== product.slug);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-sm border border-line bg-paper">
          {product.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element -- Decathlon CDN image from the product data
            <img src={product.images[0]} alt={product.name} className="aspect-square w-full object-contain" />
          ) : (
            <div className="aspect-square" />
          )}
        </div>
        {product.images.length > 1 && (
          <ul className="grid grid-cols-4 gap-2" aria-label="More photos">
            {product.images.slice(1, 5).map((src) => (
              <li key={src} className="overflow-hidden rounded-sm bg-paper">
                {/* eslint-disable-next-line @next/next/no-img-element -- Decathlon CDN image from the product data */}
                <img src={src} alt="" loading="lazy" className="aspect-square w-full object-contain" />
              </li>
            ))}
          </ul>
        )}
        {product.colors.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Colours">
            {product.colors.map((c) => (
              <li key={c.label} className="flex items-center gap-1.5 text-xs text-muted">
                <span className="size-4 rounded-full border border-line" style={{ background: c.hexa }} aria-hidden /> {c.label}
              </li>
            ))}
          </ul>
        )}
      </aside>

      <div className="flex min-w-0 flex-col gap-6">
        <ActivityTracker event="gear.viewed" signedIn={Boolean(user)} />
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Badge tone="sand">{product.brand}</Badge>
            <Badge tone={product.complexity.level === "technical" ? "sun" : "aqua"}>
              {product.complexity.level === "technical" ? "Technical product" : "Simple product"}
            </Badge>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl">{product.name}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
            {product.price && (
              <span className="text-lg text-ink">
                {product.price.min === product.price.max ? `${product.price.min.toFixed(2)} €` : `${product.price.min.toFixed(2)} – ${product.price.max.toFixed(2)} €`}
              </span>
            )}
            {product.rating && (
              <span className="flex items-center gap-1">
                <Star className="size-4 fill-gold-300 text-gold-600" aria-hidden /> {product.rating.value} ({product.rating.count} reviews)
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LevelSwitch level={level} signedIn={Boolean(user)} />
            {other && (
              <Button asChild variant="ghost" size="sm">
                <Link href={`/gear/compare?a=${product.slug}&b=${other.slug}`}>
                  <GitCompareArrows /> Compare
                </Link>
              </Button>
            )}
            {product.manualUrl && level !== "beginner" && (
              <Button asChild variant="ghost" size="sm">
                <a href={product.manualUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink /> User manual (PDF)
                </a>
              </Button>
            )}
          </div>
        </header>
        <ProductSheet product={product} sheet={sheet} />
        <p className="text-xs text-muted">
          Every fact comes from the Decathlon product data; nothing is added. Prices and availability are those of the data
          snapshot, not live store values.
        </p>
      </div>
    </div>
  );
}
