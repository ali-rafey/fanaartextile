"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { isAdminRequest } from "@/lib/admin-guard";
import { deleteThread, seedThreadsFromContent, upsertThread } from "@/lib/db/threads";
import { pingIndexNow } from "@/lib/indexnow";
import { revalidateSite } from "@/lib/revalidate-site";

async function assertAdmin() {
  if (!(await isAdminRequest())) throw new Error("Unauthorized.");
}

const str = (data: FormData, key: string) => String(data.get(key) ?? "").trim();

const lines = (data: FormData, key: string) =>
  str(data, key)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Threads also appear in the navbar panel on every page, the sitemap and
// llms.txt — refresh the whole site, not just /threads.
const refresh = revalidateSite;

export async function saveThread(formData: FormData) {
  await assertAdmin();

  const id = str(formData, "id");
  const name = str(formData, "name");
  if (!name) throw new Error("Name is required.");
  const slug = slugify(str(formData, "slug") || name);

  await upsertThread({
    ...(id ? { id } : {}),
    slug,
    name,
    description: str(formData, "description"),
    properties: lines(formData, "properties"),
    image: str(formData, "image") || null,
    alt: str(formData, "alt"),
    sort_order: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
  });

  refresh();
  after(() => pingIndexNow([`/threads/${slug}`, "/threads"]));
  redirect("/admin/threads");
}

export async function removeThread(id: string) {
  await assertAdmin();
  await deleteThread(id);
  refresh();
}

export async function seedThreads() {
  await assertAdmin();
  await seedThreadsFromContent();
  refresh();
}
