import Image from "next/image";
import Link from "next/link";
import { MEDIA } from "@/config/media";

export const metadata = { title: "Credits" };

/** Attribution for every photograph (required by CC BY / CC BY-SA), third-party data and design inspiration. */
export default function CreditsPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-5xl px-4 pt-36 pb-20 sm:px-6">
        <p className="label-caps text-teal-600">Credits</p>
        <h1 className="chapter-word mt-3 text-6xl text-ink sm:text-8xl">Thank you</h1>
        <p className="mt-6 max-w-2xl text-ink-soft">
          Ocean Pulse uses freely licensed photographs from Wikimedia Commons. Each image below keeps its author and licence. Product photos come
          from the Decathlon product data; map data © OpenStreetMap contributors.
        </p>
        <p className="mt-3 max-w-2xl text-sm text-muted">
          Art direction inspired by the “Surfing – Landing Page” concept by Mario Wahl for HY.AM Studios (Dribbble). Layout ideas only: no
          images, logos or text from that concept are used.
        </p>
        <ul className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {MEDIA.map((m) => (
            <li key={m.slot} className="flex gap-4 border-t border-ink pt-4">
              <span className="relative size-24 shrink-0 overflow-hidden bg-paper">
                <Image src={m.file} alt="" fill sizes="96px" className="object-cover" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-mono font-extrabold text-ink">{m.title.replace(/\.(jpe?g)$/i, "")}</p>
                <p className="mt-1 text-ink-soft">
                  {m.author} ·{" "}
                  {m.licenseUrl ? (
                    <a className="underline" href={m.licenseUrl} target="_blank" rel="noopener noreferrer">
                      {m.license}
                    </a>
                  ) : (
                    m.license
                  )}
                </p>
                {m.slot.endsWith("-cutout") && <p className="mt-1 text-xs text-muted">{m.description}</p>}
                <a className="label-caps mt-2 inline-block text-teal-600 hover:underline" href={m.source} target="_blank" rel="noopener noreferrer">
                  Source on Wikimedia Commons
                </a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-14">
          <Link href="/" className="label-caps inline-flex h-12 items-center border border-ink px-8 text-ink hover:bg-ink hover:text-white">
            Back to the ocean
          </Link>
        </p>
      </div>
    </div>
  );
}
