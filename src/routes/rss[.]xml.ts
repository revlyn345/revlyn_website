// https://revlyn.io/rss.xml: the newest blog posts, for feed readers.
import { createFileRoute } from "@tanstack/react-router";
import { SITE_URL } from "../lib/seo";
import { getPostsPage } from "../lib/wordpress";

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const Route = createFileRoute("/rss.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { posts } = await getPostsPage(1, 24);
        const items = posts.map((post) => {
          const url = `${SITE_URL}/blog/${post.slug}`;
          return `<item><title>${escapeXml(post.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(post.date).toUTCString()}</pubDate><description>${escapeXml(post.excerpt)}</description></item>`;
        });
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Revlyn blog</title><link>${SITE_URL}/blog</link><atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/><description>Practical notes on CRM, HubSpot and revenue operations.</description><language>en</language>\n${items.join("\n")}\n</channel></rss>\n`;
        return new Response(xml, {
          headers: {
            "Content-Type": "application/rss+xml; charset=utf-8",
            "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=3600",
          },
        });
      },
    },
  },
});
