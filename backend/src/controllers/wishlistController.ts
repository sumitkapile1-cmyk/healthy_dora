import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Product } from '../models/Product';
import { Wishlist } from '../models/Wishlist';
import { AppError } from '../utils/AppError';

async function loadWishlist(userId: string) {
  const doc = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    match: { status: 'published' },
    populate: { path: 'category', select: 'name slug' },
  });
  return doc?.products || [];
}

export async function getWishlist(req: Request, res: Response) {
  const products = await loadWishlist(req.user!.id);
  res.json({ products });
}

export async function toggleWishlist(req: Request, res: Response) {
  const { productId } = req.params;
  if (!(await Product.exists({ _id: productId, status: 'published' }))) {
    throw new AppError(404, 'Product not found');
  }

  let doc = await Wishlist.findOne({ user: req.user!.id });
  if (!doc) {
    doc = new Wishlist({ user: req.user!.id, products: [] });
  }

  const idx = doc.products.findIndex((id) => String(id) === productId);
  const added = idx === -1;
  if (added) {
    doc.products.push(new Types.ObjectId(productId));
  } else {
    doc.products.splice(idx, 1);
  }
  await doc.save();

  const products = await loadWishlist(req.user!.id);
  res.json({ added, products });
}
