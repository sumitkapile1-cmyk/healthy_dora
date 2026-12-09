import { Document, Schema, model } from 'mongoose';

export interface IEnquiry extends Document {
  type: 'contact' | 'bulk';
  name: string;
  email: string;
  phone?: string;
  company?: string;
  productInterest?: string;
  quantityKg?: number;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  adminNote?: string;
}

const enquirySchema = new Schema<IEnquiry>(
  {
    type: { type: String, enum: ['contact', 'bulk'], default: 'contact' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    company: { type: String, trim: true },
    productInterest: { type: String, trim: true },
    quantityKg: { type: Number, min: 0 },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['new', 'in_progress', 'resolved'], default: 'new', index: true },
    adminNote: String,
  },
  { timestamps: true }
);

export const Enquiry = model<IEnquiry>('Enquiry', enquirySchema);
