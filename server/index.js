import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import mongoose from 'mongoose'
import GiftCertificate from './models/GiftCertificate.js'
import AuditTrail from './models/AuditTrail.js'
import { normalizeProviderNames } from './normalizeProviders.js'

const app = express()
const allowedOrigins = (process.env.CORS_ORIGIN || process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)

app.set('trust proxy', 1)
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('This origin is not allowed to access the API.'))
  },
  methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
}))
app.use(express.json())
app.get('/api/health', (_, res) => res.json({ ok: true }))
app.get('/api/gift-certificates', async (_, res, next) => { try { res.json(await GiftCertificate.find().sort({ receiptId: 1 })) } catch (error) { next(error) } })
app.get('/api/audit', async (_, res, next) => { try { res.json(await AuditTrail.find().sort({ occurredAt: -1 })) } catch (error) { next(error) } })
app.post('/api/gift-certificates', async (req, res, next) => { try { const item = await GiftCertificate.create(req.body); await AuditTrail.create({ action: 'RECEIVED', receiptId: item.receiptId, brand: item.brand, type: item.type, quantity: item.quantity, details: item.details }); res.status(201).json(item) } catch (error) { next(error) } })
app.post('/api/gift-certificates/:id/claim', async (req, res, next) => { try { const quantity = Number(req.body.quantity || 1); const item = await GiftCertificate.findOneAndUpdate({ _id: req.params.id, available: { $gte: quantity } }, { $inc: { available: -quantity, claimed: quantity } }, { new: true }); if (!item) return res.status(400).json({ message: 'This item is unavailable.' }); if (!item.sourceStatus?.startsWith('Manual:')) item.sourceStatus = item.available ? 'Partially Claimed' : 'Fully Claimed'; await item.save(); await AuditTrail.create({ action: 'CLAIMED', receiptId: item.receiptId, brand: item.brand, type: item.type, quantity, claimant: req.body.claimant, purpose: req.body.purpose }); res.json(item) } catch (error) { next(error) } })
app.patch('/api/gift-certificates/:id/status', async (req, res, next) => { try { const status = req.body.status || ''; if (status && !['Expired', 'Expiring soon', 'Low stock', 'Partially Claimed', 'Available', 'Fully Claimed'].includes(status)) return res.status(400).json({ message: 'Choose a valid inventory status.' }); const item = await GiftCertificate.findByIdAndUpdate(req.params.id, { sourceStatus: status ? `Manual:${status}` : null }, { new: true, runValidators: true }); if (!item) return res.status(404).json({ message: 'This inventory item was not found.' }); await AuditTrail.create({ action: 'EDITED', receiptId: item.receiptId, brand: item.brand, type: item.type, quantity: item.available, details: status ? `Status manually set to ${status}.` : 'Manual status cleared; automatic status restored.' }); res.json(item) } catch (error) { next(error) } })
app.patch('/api/gift-certificates/:id/expiry', async (req, res, next) => { try { const expiry = req.body.expiry; if (expiry !== null && (!Number.isFinite(expiry) || expiry < 1)) return res.status(400).json({ message: 'Enter a valid expiry date or clear the field.' }); const item = await GiftCertificate.findByIdAndUpdate(req.params.id, { expiry }, { new: true, runValidators: true }); if (!item) return res.status(404).json({ message: 'This inventory item was not found.' }); await AuditTrail.create({ action: 'EDITED', receiptId: item.receiptId, brand: item.brand, type: item.type, quantity: item.available, details: expiry ? `Expiry date set to ${new Date(Date.UTC(1899, 11, 30) + expiry * 86400000).toISOString().slice(0, 10)}.` : 'Expiry date cleared.' }); res.json(item) } catch (error) { next(error) } })
app.use((error, _, res, __) => {
  const status = error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 500
  if (status === 500) console.error(error)
  res.status(status).json({ message: status === 500 ? 'The server could not complete this request.' : error.message })
})
const port = process.env.PORT || 5000
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gc-tracker'
mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 }).then(async () => { const normalized = await normalizeProviderNames({ GiftCertificate, AuditTrail }); console.log(`Normalized ${normalized.inventory} inventory and ${normalized.audit} audit provider labels.`); app.listen(port, '0.0.0.0', () => console.log(`GC Tracker API listening on port ${port}`)) }).catch(error => { console.error(`MongoDB connection failed: ${error.message}`); process.exit(1) })
