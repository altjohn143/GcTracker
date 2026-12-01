import mongoose from 'mongoose'

const giftCertificateSchema = new mongoose.Schema({
  receiptId: { type: String, required: true, unique: true, trim: true },
  receivedAt: Number,
  type: { type: String, required: true, trim: true },
  brand: { type: String, required: true, trim: true },
  amount: Number,
  amountNote: String,
  quantity: { type: Number, required: true, min: 0 },
  available: { type: Number, required: true, min: 0 },
  claimed: { type: Number, required: true, min: 0 },
  details: String,
  expiry: Number,
  expiryNote: String,
  sourceStatus: String,
}, { timestamps: true, versionKey: false })

export default mongoose.model('GiftCertificate', giftCertificateSchema)
