import { BookOpen, Bot, FileText, Info, ListChecks } from "lucide-react";
import { MotionBlock } from "@/components/shared/motion/motion-block";
import { Badge, Card } from "@/components/ui/display";
import type { ProductFacts } from "../domain/types";
import type { Sheet } from "../server/sheet";

function SizeMatrixTable({ product }: { product: ProductFacts }) {
  const m = product.sizeMatrix!;
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="sr-only">Values per size, parsed from the product data</caption>
          <thead className="text-xs text-muted">
            <tr>
              <th scope="col" className="py-2 pr-3 font-normal">Value</th>
              {m.sizes.map((s) => (
                <th key={s} scope="col" className="px-2 py-2 text-center font-semibold text-ink">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {m.rows.map((row) => (
              <tr key={row.label} className="border-t border-line">
                <th scope="row" className="py-2 pr-3 font-normal text-muted">{row.label}</th>
                {m.sizes.map((s) => (
                  <td key={s} className="px-2 py-2 text-center tabular-nums">
                    {row.values[s] ?? <span className="text-muted" aria-label="not specified">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {m.uncovered.length > 0 && (
        <p className="flex gap-2 text-xs text-gold-600">
          <Info className="size-4 shrink-0" aria-hidden /> Size {m.uncovered.join(", ")} is sold but not covered by the size data — ask in store
          rather than guessing.
        </p>
      )}
    </div>
  );
}

export function ProductSheet({ product, sheet }: { product: ProductFacts; sheet: Sheet }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
        {sheet.engine === "ai" ? (
          <Badge tone="aqua">
            <Bot aria-hidden /> AI-assisted text, grounded in product data
          </Badge>
        ) : (
          <Badge tone="outline">
            <FileText aria-hidden /> Rules-based text (verbatim from product data)
          </Badge>
        )}
        {sheet.engineNote && <span>{sheet.engineNote}</span>}
      </p>

      {sheet.blocks.map((block) => (
        <MotionBlock key={block.id}>
          <Card className={block.mode === "summary" ? "p-4 sm:p-5" : undefined}>
            <h2 className="font-display text-xl">{block.title}</h2>
            {block.id === "size_matrix" ? (
              <div className="mt-4">
                <SizeMatrixTable product={product} />
              </div>
            ) : (
              <>
                {block.text && <p className="mt-2 text-ink">{block.text}</p>}
                {block.facts.length > 0 && (
                  <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                    {block.facts.map((f) => (
                      <div key={`${f.source}-${f.label}-${f.value}`} className="border-t border-line pt-2">
                        <dt className="text-xs text-muted capitalize">{f.label}</dt>
                        <dd className="text-sm">{f.value}</dd>
                        {sheet.showSources && <dd className="mt-0.5 font-mono text-[11px] text-teal-600">{f.source}</dd>}
                      </div>
                    ))}
                  </dl>
                )}
                {block.verbatim.map((v) => (
                  <details key={v.source} className="mt-3 rounded-sm bg-paper p-3 text-sm">
                    <summary className="cursor-pointer text-muted">
                      {v.label} <span className="font-mono text-[11px] text-teal-600">· {v.source}</span>
                    </summary>
                    <p className="mt-2 whitespace-pre-line">{v.value}</p>
                  </details>
                ))}
              </>
            )}
          </Card>
        </MotionBlock>
      ))}

      {sheet.glossary.length > 0 && (
        <MotionBlock>
          <Card>
            <h2 className="flex items-center gap-2 font-display text-xl">
              <BookOpen className="size-5 text-teal-600" aria-hidden /> Words explained
            </h2>
            <p className="mt-1 text-xs text-muted">General definitions, not product specifications.</p>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {sheet.glossary.map((g) => (
                <div key={g.term}>
                  <dt className="text-sm font-medium text-teal-600">{g.term}</dt>
                  <dd className="text-sm text-muted">{g.definition}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </MotionBlock>
      )}
      {sheet.hiddenHint && (
        <p className="flex gap-2 text-sm text-muted">
          <ListChecks className="size-4 shrink-0 text-teal-600" aria-hidden /> {sheet.hiddenHint}
        </p>
      )}
    </div>
  );
}
