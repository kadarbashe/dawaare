import { deleteImage, uploadImage } from "@/lib/upload";

// The same limits as the upload route.
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const PHOTO_ACCEPT = PHOTO_TYPES.join(",");
export const PHOTO_HINT = "JPG, PNG, WebP or GIF, up to 5 MB";
export const UPLOAD_FAILED =
  "The photo didn't upload. Check the connection and try again.";

/** Why a file can't be used as a photo, or null when it can. */
export function photo_problem(file: File) {
  if (!PHOTO_TYPES.includes(file.type)) {
    return "That file can't be used. Choose a JPG, PNG, WebP or GIF.";
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return "That photo is over 5 MB. Choose a smaller one.";
  }
  return null;
}

/** Null when the upload fails. */
export async function upload_photo(file: File) {
  try {
    return await uploadImage(file);
  } catch {
    return null;
  }
}

/**
 * Removes an uploaded photo that was never saved. If it fails the photo only
 * takes up storage, which isn't worth interrupting anyone for.
 */
export function discard_photo(public_id: string) {
  deleteImage(public_id).catch(() => {});
}
