import { createFileRoute } from "@tanstack/react-router";
import { Scanner } from "@/components/app/Scanner";
import { pageHead } from "@/components/app/seo";
export const Route = createFileRoute("/scan")({
  head: () =>
    pageHead(
      "CNF / NFC Tap-to-Scan",
      "Read a supported Web NFC tag, simulate a phone handoff, or look up a CNF shipment into Tamil Nadu.",
    ),
  component: Scanner,
});
