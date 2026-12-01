"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { isAdminRequest } from "@/lib/admin-guard";
import { deletePost, seedPostsFromContent, upsertPost } from "@/lib/db/blogs";
import { pingIndexNow } from "@/lib/indexnow";
import { revalidateSite } from "@/lib/revalidate-site";

async function assertAdmin() {
  if (!(await isAdminRequest())) throw new Error("Unauthorized.");
}

const str = (data: FormData, key: string) => String(data.get(key) ?? "").trim();

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Articles also appear on the homepage, the navbar's Journal panel, the
// sitemap and llms.txt — refresh the whole site, not just /blogs.
const refresh = revalidateSite;

export async function savePost(formData: FormData) {
  await assertAdmin();

  const id = str(formData, "id");
  const title = str(formData, "title");
  if (!title) throw new Error("Title is required.");
  const slug = slugify(str(formData, "slug") || title);

  await upsertPost({
    ...(id ? { id } : {}),
    slug,
    title,
    category: str(formData, "category"),
    excerpt: str(formData, "excerpt"),
    body: str(formData, "body"),
    read_time: str(formData, "read_time"),
    published_on: str(formData, "published_on"),
    image: str(formData, "image") || null,
    alt: str(formData, "alt"),
    sort_order: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
  });

  refresh();
  after(() => pingIndexNow([`/blogs/${slug}`, "/blogs"]));
  redirect("/admin/blogs");
}

export async function removePost(id: string) {
  await assertAdmin();
  await deletePost(id);
  refresh();
}

export async function seedPosts() {
  await assertAdmin();
  await seedPostsFromContent();
  refresh();
}
