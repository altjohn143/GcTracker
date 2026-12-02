import 'dotenv/config'
import mongoose from 'mongoose'
import { spreadsheetInventory } from '../src/data/inventory.js'
import { spreadsheetClaims } from '../src/data/claims.js'
import GiftCertificate from './models/GiftCertificate.js'
import AuditTrail from './models/AuditTrail.js'

try {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gc-tracker', { serverSelectionTimeoutMS: 5000 })
  // `__v` is Mongoose's internal document-version field. It is not inventory data.
  // Remove it from existing documents so Compass only shows business fields.
  await GiftCertificate.collection.updateMany({}, { $unset: { __v: '' } })
  await GiftCertificate.bulkWrite(spreadsheetInventory.map(record => ({ updateOne: { filter: { receiptId: record.receiptId }, update: { $set: record }, upsert: true } })))
  await AuditTrail.bulkWrite(spreadsheetInventory.map(record => ({ updateOne: { filter: { action: 'RECEIVED', receiptId: record.receiptId }, update: { $setOnInsert: { action: 'RECEIVED', receiptId: record.receiptId, brand: record.brand, type: record.type, quantity: record.quantity, details: record.details, occurredAt: record.receivedAt ? new Date(Date.UTC(1899, 11, 30) + record.receivedAt * 86400000) : new Date() } }, upsert: true } })))
  await AuditTrail.bulkWrite(spreadsheetClaims.map(record => ({ updateOne: { filter: { action: 'CLAIMED', sourceSheetRow: record.sourceSheetRow }, update: { $setOnInsert: { ...record, occurredAt: new Date(record.occurredAt) } }, upsert: true } })))
  console.log(`Seeded ${spreadsheetInventory.length} inventory and ${spreadsheetClaims.length} claimed-activity records.`)
} catch (error) {
  console.error(`MongoDB seed failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
