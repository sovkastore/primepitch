import type { Metadata } from "next";
import MovieTest from "./MovieTest";

// Private test page for the CloudWave Media movie player.
//
// Reachable only by its direct address — it is not linked from any menu,
// page, footer or sitemap, and the random path keeps it from being guessed.
// Search engines are told not to index or follow it. It does not touch the
// football site in any way: no shared data, no API calls of its own.
export const metadata: Metadata = {
  title: "Movie test · CloudWave",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  referrer: "strict-origin-when-cross-origin",
};

export default function Page() {
  return <MovieTest />;
}
