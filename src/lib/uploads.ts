import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED = new Set(["jpeg", "png", "webp", "heif"]); // decided from file content, never from the name (heif = AVIF)
export const MEDIA_NAME = /^[a-f0-9]{32}\.webp$/;

export function uploadDir() {
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads");
}

export type UploadResult = { ok: true; url: string; width: number; height: number } | { ok: false; message: string };

/** Validates, re-encodes to WebP (which removes EXIF/GPS data and any hidden payload) and stores under a random name. */
export async function saveImage(file: unknown, maxSize = 2000): Promise<UploadResult> {
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Please choose an image." };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, message: "The image is larger than 8 MB." };
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input, { limitInputPixels: 50_000_000 }).metadata();
    if (!meta.format || !ALLOWED.has(meta.format)) return { ok: false, message: "Only JPG, PNG, WebP or AVIF images are allowed." };
    const { data, info } = await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: maxSize, height: maxSize, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    const name = `${randomBytes(16).toString("hex")}.webp`;
    await mkdir(uploadDir(), { recursive: true });
    await writeFile(path.join(uploadDir(), name), data, { flag: "wx" });
    return { ok: true, url: `/media/${name}`, width: info.width, height: info.height };
  } catch {
    return { ok: false, message: "This file could not be read as an image. Use a JPG, PNG, WebP or AVIF file." };
  }
}

/** Deletes only files this module created; anything else is ignored. */
export async function deleteImage(url: string | null | undefined) {
  const name = url?.startsWith("/media/") ? url.slice(7) : "";
  if (MEDIA_NAME.test(name)) await unlink(path.join(uploadDir(), name)).catch(() => {});
}
