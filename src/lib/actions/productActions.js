'use server';

import { revalidatePath } from 'next/cache';
import { runAction } from './runAction';
import {
  createProduct,
  updateProduct,
  uploadProductImage,
  deleteProductImage,
  deleteProduct,
} from '@/lib/services/productService';

// Server Action errors are masked in production builds, so failures are returned, not thrown.
const run = (fn) => runAction(['admin'], fn);

export async function createProductAction(data) {
  const result = await run(() => createProduct(data));
  if (result.ok) revalidatePath('/products', 'layout');
  return result;
}

export async function updateProductAction(id, data) {
  const result = await run(() => updateProduct(id, data));
  if (result.ok) revalidatePath('/products', 'layout');
  return result;
}

export async function uploadProductImageAction(id, formData) {
  const file = formData.get('file');
  const result = await run(() => uploadProductImage(id, file));
  if (result.ok) revalidatePath('/products', 'layout');
  return result;
}

export async function deleteProductImageAction(id, imageId) {
  const result = await run(() => deleteProductImage(id, imageId));
  if (result.ok) revalidatePath('/products', 'layout');
  return result;
}

export async function deleteProductAction(id) {
  const result = await run(() => deleteProduct(id));
  // Already gone (deleted elsewhere) is the outcome the admin wanted.
  const gone = result.ok || result.status === 404;
  if (gone) revalidatePath('/products', 'layout');
  return gone ? { ok: true } : result;
}
