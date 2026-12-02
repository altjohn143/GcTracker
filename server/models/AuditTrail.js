import mongoose from 'mongoose'

const auditTrailSchema = new mongoose.Schema({
  action: { type: String, enum: ['RECEIVED', 'CLAIMED', 'EDITED'], required: true },
  receiptId: { type: String, required: true },
  claimId: String,
  sourceSheetRow: Number,
  brand: String,
  type: String,
  quantity: Number,
  claimant: String,
  purpose: String,
  details: String,
  occurredAt: { type: Date, default: Date.now },
}, { timestamps: true })

export default mongoose.model('AuditTrail', auditTrailSchema)
