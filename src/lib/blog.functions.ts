// Server functions for the WordPress blog. These always run on the server,
// so the browser never talks to cms.revlyn.io directly.
import { createServerFn } from "@tanstack/react-start";
import { getPostBySlug, getPostsPage } from "./wordpress";

const POSTS_PER_PAGE = 24;

export const fetchBlogPosts = createServerFn({ method: "GET" })
  .validator((page: number) => (Number.isInteger(page) && page > 0 ? page : 1))
  .handler(async ({ data: page }) => getPostsPage(page, POSTS_PER_PAGE));

export const fetchBlogPost = createServerFn({ method: "GET" })
  .validator((slug: string) => String(slug))
  .handler(async ({ data: slug }) => {
    // Anything that cannot be a post address is simply not found.
    if (!/^[a-z0-9-]{1,200}$/i.test(slug)) return null;
    return getPostBySlug(slug);
  });
