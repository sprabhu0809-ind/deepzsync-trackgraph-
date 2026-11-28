import { createFileRoute, redirect } from "@tanstack/react-router";

import { pageHead } from "@/components/app/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "TrackGraph",
      "Unique ID and NFC food tracking — Pan-India Food Safety & QA/QC Traceability into Tamil Nadu.",
    ),
  beforeLoad: () => {
    throw redirect({ to: "/home" });
  },
});
