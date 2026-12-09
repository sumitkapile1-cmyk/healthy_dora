import { Request, Response } from 'express';
import { Address } from '../models/Address';
import { AppError } from '../utils/AppError';
import { addressSchema } from '../validators/schemas';

export async function listAddresses(req: Request, res: Response) {
  const addresses = await Address.find({ user: req.user!.id }).sort({ isDefault: -1, updatedAt: -1 });
  res.json({ addresses });
}

export async function createAddress(req: Request, res: Response) {
  const data = addressSchema.parse(req.body);
  const count = await Address.countDocuments({ user: req.user!.id });
  const isDefault = data.isDefault ?? count === 0;
  if (isDefault) {
    await Address.updateMany({ user: req.user!.id }, { isDefault: false });
  }
  const address = await Address.create({ ...data, isDefault, user: req.user!.id });
  res.status(201).json({ address });
}

export async function updateAddress(req: Request, res: Response) {
  const data = addressSchema.partial().parse(req.body);
  const address = await Address.findOne({ _id: req.params.id, user: req.user!.id });
  if (!address) throw new AppError(404, 'Address not found');
  if (data.isDefault) {
    await Address.updateMany({ user: req.user!.id }, { isDefault: false });
  }
  Object.assign(address, data);
  await address.save();
  res.json({ address });
}

export async function deleteAddress(req: Request, res: Response) {
  const deleted = await Address.findOneAndDelete({ _id: req.params.id, user: req.user!.id });
  if (!deleted) throw new AppError(404, 'Address not found');
  if (deleted.isDefault) {
    const next = await Address.findOne({ user: req.user!.id }).sort('-updatedAt');
    if (next) {
      next.isDefault = true;
      await next.save();
    }
  }
  res.json({ message: 'Address removed' });
}
