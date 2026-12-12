import { describe, expect, it } from "vitest";
import {
  initTracing,
  shutdownTracing,
  startGeneration,
} from "../../scripts/website-sync/trace.mjs";

describe("tracing", () => {
  it("is a no-op without Langfuse keys", async () => {
    delete process.env.LANGFUSE_PUBLIC_KEY;
    delete process.env.LANGFUSE_SECRET_KEY;
    await initTracing();
    const g = startGeneration("write", {
      model: "m",
      system: "s",
      content: "c",
    });
    expect(() => g.end("out", { input: 1, output: 2 })).not.toThrow();
    await expect(shutdownTracing()).resolves.toBeUndefined();
  });
});
