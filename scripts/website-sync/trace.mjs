// Optional Langfuse tracing of the editor's model calls, so a run's prompts and
// replies can be read in a UI. Off unless LANGFUSE_PUBLIC_KEY and
// LANGFUSE_SECRET_KEY are set (LANGFUSE_BASE_URL picks the region). The
// packages load only when it is on, and a tracing failure never fails a run.
let root = null;
let sdk = null;

const server = process.env.GITHUB_SERVER_URL ?? "https://github.com";
const runUrl = process.env.GITHUB_RUN_ID
  ? `${server}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
  : undefined;

export async function initTracing() {
  if (!process.env.LANGFUSE_PUBLIC_KEY || !process.env.LANGFUSE_SECRET_KEY)
    return;
  try {
    const [{ NodeSDK }, { LangfuseSpanProcessor }, { startObservation }] =
      await Promise.all([
        import("@opentelemetry/sdk-node"),
        import("@langfuse/otel"),
        import("@langfuse/tracing"),
      ]);
    sdk = new NodeSDK({ spanProcessors: [new LangfuseSpanProcessor()] });
    sdk.start();
    root = startObservation("website-sync", { metadata: { runUrl } });
  } catch (e) {
    console.warn(`Langfuse tracing is off: ${e.message}`);
  }
}

// Returns { end(output, usageDetails) }. Both are no-ops when tracing is off.
export function startGeneration(name, { model, system, content }) {
  try {
    const g = root?.startObservation(
      name,
      {
        model,
        input: [
          { role: "system", content: system },
          { role: "user", content },
        ],
      },
      { asType: "generation" },
    );
    return {
      end(output, usageDetails) {
        try {
          g?.update({ output, usageDetails }).end();
        } catch {}
      },
    };
  } catch {
    return { end() {} };
  }
}

export async function shutdownTracing() {
  try {
    root?.end();
    // Spans are batched, so a short-lived script has to flush before it exits.
    await Promise.race([
      sdk?.shutdown(),
      new Promise((resolve) => setTimeout(resolve, 10_000)),
    ]);
  } catch (e) {
    console.warn(`Langfuse flush failed: ${e.message}`);
  }
}
