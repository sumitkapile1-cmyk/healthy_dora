import { Request, Response } from 'express';
import { Enquiry } from '../models/Enquiry';
import { enquirySchema } from '../validators/schemas';

export async function submitEnquiry(req: Request, res: Response) {
  const data = enquirySchema.parse(req.body);
  const enquiry = await Enquiry.create(data);
  res.status(201).json({
    enquiry,
    message:
      data.type === 'bulk'
        ? 'Thank you! Our B2B wholesale team will send a tailored quote within 24 hours.'
        : 'Thank you for reaching out! We will reply shortly.',
  });
}
