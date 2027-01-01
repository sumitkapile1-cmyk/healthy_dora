import { Request, Response } from 'express';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { AppError } from '../utils/AppError';
import { escapeRegex, slugify } from '../utils/slugify';
import { productSchema } from '../validators/schemas';

const SORTS: Record<string, Record<string, 1 | -1>> = {
  featured: { isFeatured: -1, createdAt: -1 },
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

export async function listCategories(_req: Request, res: Response) {
  const categories = await Category.find().sort('name').lean();
  const counts = await Product.aggregate([
    { $match: { status: 'published' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count as number]));
  res.json({
    categories: categories.map((c) => ({
      ...c,
      productCount: countMap.get(String(c._id)) || 0,
    })),
  });
}

export async function listProducts(req: Request, res: Response) {
  const { q, category, inStock, featured, sort = 'featured' } = req.query as Record<string, string | undefined>;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 24));

  const filter: Record<string, unknown> = { status: 'published' };
  if (q) {
    const rx = escapeRegex(q);
    filter.$or = [
      { name: { $regex: rx, $options: 'i' } },
      { description: { $regex: rx, $options: 'i' } },
      { ingredients: { $regex: rx, $options: 'i' } },
    ];
  }
  if (category) {
    const cat = await Category.findOne({ slug: category });
    filter.category = cat ? cat._id : null;
  }
  if (inStock === 'true') filter.stockQuantity = { $gt: 0 };
  if (featured === 'true') filter.isFeatured = true;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(SORTS[sort] ?? SORTS.featured)
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
}

export async function getProduct(req: Request, res: Response) {
  const product = await Product.findOne({ slug: req.params.slug, status: 'published' }).populate('category', 'name slug');
  if (!product) throw new AppError(404, 'Product not found');
  const related = await Product.find({
    status: 'published',
    category: product.category._id,
    _id: { $ne: product._id },
  })
    .populate('category', 'name slug')
    .limit(4);
  res.json({ product, related });
}

// ---- Admin ----
export async function adminListProducts(req: Request, res: Response) {
  const { q, status } = req.query as Record<string, string | undefined>;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 30;
  const filter: Record<string, unknown> = {};
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort('-updatedAt').skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
}

export async function adminCreateProduct(req: Request, res: Response) {
  const data = productSchema.parse(req.body);
  if (!(await Category.exists({ _id: data.category }))) throw new AppError(400, 'Category not found');
  const product = await Product.create({ ...data, slug: slugify(data.name) });
  res.status(201).json({ product });
}

export async function adminUpdateProduct(req: Request, res: Response) {
  const data = productSchema.partial().parse(req.body);
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError(404, 'Product not found');
  Object.assign(product, data);
  await product.save();
  res.json({ product });
}

export async function adminArchiveProduct(req: Request, res: Response) {
  if (req.query.permanent === 'true') {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) throw new AppError(404, 'Product not found');
    res.json({ deleted: true, id: deleted.id });
    return;
  }
  const product = await Product.findByIdAndUpdate(req.params.id, { status: 'archived' }, { new: true });
  if (!product) throw new AppError(404, 'Product not found');
  res.json({ product });
}
