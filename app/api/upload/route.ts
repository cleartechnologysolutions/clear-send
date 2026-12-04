import { env } from "cloudflare:workers";
import { getDb } from "../../../db";
import { fileShares } from "../../../db/schema";

// Fresh, unguessable share per upload. Never overwrites an existing share.
export async function POST(request: Request) {
  const size = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(size) || size <= 0 || !request.body) {
    return Response.json({ error: "Send a nonempty file with Content-Length." }, { status: 400 });
  }
  if (size > 500 * 1024 * 1024) {
    return Response.json({ error: "File exceeds 500 MB." }, { status: 413 });
  }
  let fileName: string;
  try {
    fileName = decodeURIComponent(request.headers.get("x-file-name") || "download")
      .replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g, "_").trim().slice(0, 140) || "download";
  } catch {
    return Response.json({ error: "Invalid encoded filename." }, { status: 400 });
  }
  const bucket = (env as unknown as { BUCKET: R2Bucket }).BUCKET;
  if (!bucket) return Response.json({ error: "File storage is not configured." }, { status: 503 });
  const slug = crypto.randomUUID().replaceAll("-", "");
  const objectKey = `${slug}/${crypto.randomUUID()}-${fileName}`;
  const uploadedAt = new Date();
  const expiresAt = new Date(uploadedAt.getTime() + 86400000);
  const contentType = request.headers.get("content-type") || "application/octet-stream";
  try {
    await bucket.put(objectKey, request.body, { httpMetadata: { contentType } });
    await getDb().insert(fileShares).values({ slug, objectKey, fileName, fileSize: size,
      contentType, uploadedAt, expiresAt, downloadsRemaining: 2 });
    return Response.json({ ok: true, url: new URL(`/${slug}`, request.url).href,
      expiresAt: expiresAt.toISOString(), downloadsRemaining: 2 }, { status: 201 });
  } catch (error) {
    await bucket.delete(objectKey).catch(() => undefined);
    console.error("Upload failed", error);
    return Response.json({ error: "Upload failed. Please retry." }, { status: 500 });
  }
}
