import { render, screen } from "@testing-library/react";
import { useMessages } from "next-intl";
import { describe, expect, it } from "vitest";
import { ClientMessages } from "@/components/ClientMessages";

function Keys(): React.JSX.Element {
  const { pages, ...rest } = useMessages() as Record<string, object>;
  return <p>{[...Object.keys(rest), ...Object.keys(pages)].join(",")}</p>;
}

function keysFor(include?: ("home" | "betas")[]): string[] {
  render(
    <ClientMessages include={include} locale="he">
      <Keys />
    </ClientMessages>,
  );
  return screen.getByRole("paragraph").textContent?.split(",") ?? [];
}

describe("ClientMessages", () => {
  it("sends only shared namespaces by default", () => {
    const keys = keysFor();
    expect(keys).toContain("nav");
    expect(keys).toContain("notFound");
    for (const pageOnly of ["home", "betas", "privacy", "metadata"]) {
      expect(keys).not.toContain(pageOnly);
    }
  });

  it("adds the namespaces a page includes, never server-only ones", () => {
    const keys = keysFor(["home", "betas"]);
    expect(keys).toEqual(expect.arrayContaining(["nav", "home", "betas"]));
    expect(keys).not.toContain("androidBeta");
    expect(keys).not.toContain("privacy");
  });
});
