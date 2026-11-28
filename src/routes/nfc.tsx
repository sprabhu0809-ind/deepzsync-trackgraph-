import { createFileRoute, redirect } from "@tanstack/react-router";
import { pageHead } from "@/components/app/seo";
export const Route = createFileRoute("/nfc")({
  head: () =>
    pageHead("NFC Scanner Redirect", "Pure NFC and QA/QC Pack Code tracking for TrackGraph."),
  beforeLoad: () => {
    throw redirect({ to: "/scan" });
  },
});
