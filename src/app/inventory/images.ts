import cloudinary from "@/lib/cloudinary";
import { prisma } from "@/lib/db";

/** True while a product or somebody's profile still shows the photo. */
export async function is_image_in_use(public_id: string) {
  const [products, users] = await Promise.all([
    prisma.product.count({ where: { public_id } }),
    prisma.user.count({ where: { image_id: public_id } }),
  ]);
  return products + users > 0;
}

/**
 * Tidies up after a photo was replaced or its product deleted. The change
 * itself is already saved, and a leftover photo only wastes storage, so a
 * failure here is logged rather than reported.
 */
export async function delete_image_if_unused(public_id: string) {
  try {
    if (await is_image_in_use(public_id)) return;
    await cloudinary.uploader.destroy(public_id);
  } catch (error) {
    console.error("Failed to delete product image:", error);
  }
}
