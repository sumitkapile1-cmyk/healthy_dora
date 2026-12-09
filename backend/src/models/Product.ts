import { Document, Schema, Types, model } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  slug: string;
  sku?: string;
  category: Types.ObjectId;
  description?: string;
  ingredients?: string;
  packSize?: string;
  price: number; // INR. 0 = not set (allowed for drafts only)
  salePrice?: number;
  stockQuantity: number;
  status: 'draft' | 'published' | 'archived';
  mainImage?: string;
  gallery: string[];
  storageInstructions?: string;
  allergenInfo?: string;
  nutritionInfo?: string;
  badges?: string[];
  isFeatured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  isSampleData: boolean;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    sku: { type: String, unique: true, sparse: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    description: String,
    ingredients: String,
    packSize: String,
    price: { type: Number, default: 0, min: 0 },
    salePrice: { type: Number, min: 0 },
    stockQuantity: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    mainImage: String,
    gallery: { type: [String], default: [] },
    storageInstructions: String,
    allergenInfo: String,
    nutritionInfo: String,
    badges: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false },
    seoTitle: String,
    seoDescription: String,
    isSampleData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// A product cannot be published without a real price and pack size.
productSchema.pre('validate', function (next) {
  if (this.status === 'published') {
    if (!(this.price > 0)) return next(new Error('Published products need a price greater than 0'));
    if (!this.packSize) return next(new Error('Published products need a pack size'));
    if (this.salePrice != null && this.salePrice >= this.price) {
      return next(new Error('Sale price must be lower than price'));
    }
  }
  next();
});

export const Product = model<IProduct>('Product', productSchema);
