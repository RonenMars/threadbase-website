"use client";

import { useDocsSearch } from "fumadocs-core/search/client";
import { fetchClient } from "fumadocs-core/search/client/fetch";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
} from "fumadocs-ui/components/dialog/search";
import type { SharedProps } from "fumadocs-ui/contexts/search";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

const client = fetchClient({ api: "/api/search" });

/** Quiet time after the last keystroke before a search counts as submitted. */
export const SEARCH_SETTLE_MS = 1000;

/**
 * Fumadocs' default search dialog, copied only to see what is typed: Fumadocs
 * exposes no hook for it. Reports `docs_search` once typing settles, with the
 * query length and never the text.
 */
export function DocsSearchDialog(props: SharedProps): React.JSX.Element {
  const search = useDocsSearch({ client });
  const typed = search.search;

  useEffect(() => {
    if (typed.length < 2) return;
    const timer = setTimeout(
      () => track("docs_search", { query_length: typed.length }),
      SEARCH_SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [typed]);

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  );
}
