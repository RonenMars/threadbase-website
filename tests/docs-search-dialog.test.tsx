import { act, fireEvent, render, screen } from "@testing-library/react";
import { FrameworkProvider } from "fumadocs-core/framework";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DocsSearchDialog,
  SEARCH_SETTLE_MS,
} from "@/components/DocsSearchDialog";

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ track }));

function type(value: string) {
  fireEvent.change(screen.getByRole("combobox"), { target: { value } });
}

describe("DocsSearchDialog", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    track.mockClear();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("[]", { status: 200 })),
    );
    render(
      <FrameworkProvider
        usePathname={() => "/docs"}
        useParams={() => ({})}
        useRouter={() => ({ push: () => {}, refresh: () => {} })}
      >
        <DocsSearchDialog open onOpenChange={() => {}} />
      </FrameworkProvider>,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("reports the query length once typing settles, never the text", () => {
    type("install");
    act(() => vi.advanceTimersByTime(SEARCH_SETTLE_MS - 1));
    expect(track).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("docs_search", { query_length: 7 });
  });

  it("counts a burst of keystrokes as one search", () => {
    type("in");
    act(() => vi.advanceTimersByTime(400));
    type("install");
    act(() => vi.advanceTimersByTime(SEARCH_SETTLE_MS));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("docs_search", { query_length: 7 });
  });

  it("ignores a single character", () => {
    type("i");
    act(() => vi.advanceTimersByTime(SEARCH_SETTLE_MS * 2));
    expect(track).not.toHaveBeenCalled();
  });
});
