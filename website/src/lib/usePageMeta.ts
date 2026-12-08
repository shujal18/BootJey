import { useEffect } from "react";

/** Keeps the document title and description in sync with the active page. */
export function usePageMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = `${title} · Universal USB Boot Creator`;
    if (description) {
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute("content", description);
    }
  }, [title, description]);
}
