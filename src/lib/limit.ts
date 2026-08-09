export const MAX_TOOL_BODY_BYTES = 50 * 1024 * 1024; // 50 MB

export async function rejectOversized(req: Request): Promise<Response | null> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_TOOL_BODY_BYTES) {
    return Response.json({ error: "Payload too large" }, { status: 413 });
  }
  return null;
}
