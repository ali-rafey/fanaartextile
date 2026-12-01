import { buildLlmsTxt, llmsResponse } from "@/lib/llms";

/** /llms-full.txt — every specification and article in one file (see lib/llms.ts). */
export const revalidate = 3600;

export async function GET() {
  return llmsResponse(await buildLlmsTxt({ full: true }));
}
