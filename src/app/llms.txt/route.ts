import { buildLlmsTxt, llmsResponse } from "@/lib/llms";

/** /llms.txt — the site briefing for AI assistants (see lib/llms.ts). */
export const revalidate = 3600;

export async function GET() {
  return llmsResponse(await buildLlmsTxt({ full: false }));
}
