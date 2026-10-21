export async function readBoundedJson(request: Request, maxBytes = 1_000_000): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > maxBytes) throw new Error("Request too large");
  if (!request.body) throw new Error("Body required");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0, text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) { await reader.cancel(); throw new Error("Request too large"); }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}