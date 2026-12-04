import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import type { Db } from "@/lib/db/types";
import { RateLimiter } from "@/lib/rate-limit";
import { createTestDb } from "@/test/db";
import { inventedNumbers, isGrounded } from "./guard";
import type { AiProvider } from "./provider";
import { runAiTask, type AiTask } from "./run";

const schema = z.object({ text: z.string() });
type Out = z.infer<typeof schema>;

function fakeProvider(behaviour: (call: number) => Promise<unknown>): AiProvider & { calls: number } {
  const p = {
    name: "fake",
    calls: 0,
    async generate<T>() {
      p.calls += 1;
      return { data: (await behaviour(p.calls)) as T, model: "fake-model" };
    },
  };
  return p;
}

const task = (over: Partial<AiTask<{ q: string }, Out>> = {}): AiTask<{ q: string }, Out> => ({
  module: "test",
  input: { q: "socks" },
  actor: "u1",
  system: "sys",
  prompt: (i) => i.q,
  schema,
  fallback: () => ({ text: "rules text" }),
  ...over,
});

describe("runAiTask", () => {
  let db: Db;
  const logs: string[] = [];
  const deps = (provider: AiProvider | null, limiter = new RateLimiter(10, 60_000)) => ({
    db,
    provider,
    limiter,
    timeoutMs: 50,
    log: (e: { outcome: string }) => logs.push(e.outcome),
  });

  beforeEach(async () => {
    db = await createTestDb();
    logs.length = 0;
  });

  it("returns the rules fallback when no provider is configured", async () => {
    expect(await runAiTask(task(), deps(null))).toMatchObject({ engine: "rules", data: { text: "rules text" } });
  });

  it("returns validated AI output and caches it", async () => {
    const p = fakeProvider(async () => ({ text: "ai text" }));
    expect(await runAiTask(task(), deps(p))).toEqual({ engine: "ai", data: { text: "ai text" } });
    expect(await runAiTask(task(), deps(p))).toEqual({ engine: "ai", data: { text: "ai text" } });
    expect(p.calls).toBe(1);
    expect(logs).toEqual(["ok", "cache_hit"]);
  });

  it("falls back on timeout, invalid output, errors and guard rejection", async () => {
    const slow = fakeProvider(() => new Promise((r) => setTimeout(() => r({ text: "late" }), 200)));
    expect((await runAiTask(task(), deps(slow))).engine).toBe("rules");
    const invalid = fakeProvider(async () => ({ wrong: true }));
    expect((await runAiTask(task(), deps(invalid))).engine).toBe("rules");
    const failing = fakeProvider(async () => {
      throw new Error("503");
    });
    expect((await runAiTask(task(), deps(failing))).engine).toBe("rules");
    const ungrounded = fakeProvider(async () => ({ text: "weighs 12 kg" }));
    const result = await runAiTask(task({ guard: (o) => (isGrounded(o.text, ["10,88 kg"]) ? null : "invented number") }), deps(ungrounded));
    expect(result).toMatchObject({ engine: "rules", note: expect.stringContaining("invented number") });
    expect(logs).toEqual(["timeout", "invalid_output", "Error", "guard_rejected"]);
  });

  it("falls back once the actor's rate limit is reached", async () => {
    const p = fakeProvider(async (n) => ({ text: `ai ${n}` }));
    const limiter = new RateLimiter(1, 60_000);
    await runAiTask(task({ input: { q: "a" } }), deps(p, limiter));
    expect((await runAiTask(task({ input: { q: "b" } }), deps(p, limiter))).engine).toBe("rules");
  });
});

describe("grounding guard", () => {
  it("accepts sourced numbers in any decimal notation and flags invented ones", () => {
    expect(isGrounded("Weighs 10.88 kg in size M", ["Poids du vélo complet à 10,88 kg en taille M"])).toBe(true);
    expect(inventedNumbers("Weighs 12 kg with 11 speeds", ["10,88 kg", "12 vitesses"])).toEqual(["11"]);
  });
});
