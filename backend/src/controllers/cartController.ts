import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { cartItemSchema } from '../validators/schemas';

async function loadPopulatedCart(userId: string) {
  const user = await User.findById(userId).populate({
    path: 'cart.product',
    select: 'name slug price salePrice packSize mainImage stockQuantity status',
    populate: { path: 'category', select: 'name slug' },
  });
  if (!user) throw new AppError(404, 'User not found');
  const validItems = user.cart.filter((item) => {
    const p = item.product as unknown as { status?: string } | null;
    return p && p.status === 'published';
  });
  if (validItems.length !== user.cart.length) {
    user.cart = validItems;
    await user.save();
  }
  return validItems;
}

export async function getCart(req: Request, res: Response) {
  const items = await loadPopulatedCart(req.user!.id);
  res.json({ items });
}

export async function addToCart(req: Request, res: Response) {
  const { productId, quantity } = cartItemSchema.parse(req.body);
  const product = await Product.findOne({ _id: productId, status: 'published' });
  if (!product) throw new AppError(404, 'Product not found');
  if (product.stockQuantity < 1) throw new AppError(400, 'Product is currently out of stock');

  const user = await User.findById(req.user!.id);
  if (!user) throw new AppError(404, 'User not found');

  const existing = user.cart.find((c) => String(c.product) === productId);
  const nextQty = Math.min(50, Math.min(product.stockQuantity, (existing?.quantity || 0) + quantity));

  if (existing) {
    existing.quantity = nextQty;
  } else {
    user.cart.push({ product: new Types.ObjectId(productId), quantity: nextQty });
  }
  await user.save();

  const items = await loadPopulatedCart(req.user!.id);
  res.json({ items });
}

export async function updateCartItem(req: Request, res: Response) {
  const { quantity } = cartItemSchema.pick({ quantity: true }).parse(req.body);
  const productId = req.params.productId;

  const product = await Product.findOne({ _id: productId, status: 'published' });
  if (!product) throw new AppError(404, 'Product not found');
  if (quantity > product.stockQuantity) {
    throw new AppError(400, `Only ${product.stockQuantity} units available`);
  }

  const user = await User.findById(req.user!.id);
  if (!user) throw new AppError(404, 'User not found');

  const existing = user.cart.find((c) => String(c.product) === productId);
  if (!existing) throw new AppError(404, 'Item not in cart');
  existing.quantity = quantity;
  await user.save();

  const items = await loadPopulatedCart(req.user!.id);
  res.json({ items });
}

export async function removeCartItem(req: Request, res: Response) {
  const productId = req.params.productId;
  await User.updateOne({ _id: req.user!.id }, { $pull: { cart: { product: productId } } });
  const items = await loadPopulatedCart(req.user!.id);
  res.json({ items });
}

export async function clearCart(req: Request, res: Response) {
  await User.updateOne({ _id: req.user!.id }, { $set: { cart: [] } });
  res.json({ items: [] });
}
