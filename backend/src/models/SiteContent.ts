import { Document, Schema, model } from 'mongoose';

export interface ISiteContent extends Document {
  key: string;
  announcement: string;
  heroTitle: string;
  heroSubtitle: string;
  contactEmail: string;
  supportPhone: string;
  businessAddress: string;
  instagramUrl: string;
  whatsappUrl: string;
  promoBannerTitle: string;
  promoBannerImage: string;
  promoBannerLink: string;
  promoVideoUrl: string;
  updatedAt: Date;
}

const siteContentSchema = new Schema<ISiteContent>(
  {
    key: { type: String, default: 'main', unique: true },
    announcement: { type: String, default: 'Welcome to DORA Naturals: natural dehydrated fruits & powders from Pune.' },
    heroTitle: { type: String, default: 'DORA Naturals' },
    heroSubtitle: { type: String, default: 'Dehydrated Fruits, Vegetables & Superfood Powders' },
    contactEmail: { type: String, default: '' },
    supportPhone: { type: String, default: '' },
    businessAddress: { type: String, default: 'Pune, Maharashtra, India' },
    instagramUrl: { type: String, default: '' },
    whatsappUrl: { type: String, default: '' },
    promoBannerTitle: { type: String, default: '' },
    promoBannerImage: { type: String, default: '' },
    promoBannerLink: { type: String, default: '/categories' },
    promoVideoUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

export const SiteContent = model<ISiteContent>('SiteContent', siteContentSchema);
