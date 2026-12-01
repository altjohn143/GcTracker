import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import mongoose from 'mongoose'
import GiftCertificate from './models/GiftCertificate.js'
import AuditTrail from './models/AuditTrail.js'

const app = express()
app.use(cors())
app.use(express.json())
app.get('/api/health', (_, res) => res.json({ ok: true }))
app.get('/api/gift-certificates', async (_, res, next) => { try { res.json(await GiftCertificate.find().sort({ receiptId: 1 })) } catch (error) { next(error) } })
app.get('/api/audit', async (_, res, next) => { try { res.json(await AuditTrail.find().sort({ occurredAt: -1 })) } catch (error) { next(error) } })
app.post('/api/gift-certificates', async (req, res, next) => { try { const item = await GiftCertificate.create(req.body); await AuditTrail.create({ action: 'RECEIVED', receiptId: item.receiptId, brand: item.brand, type: item.type, quantity: item.quantity, details: item.details }); res.status(201).json(item) } catch (error) { next(error) } })
app.post('/api/gift-certificates/:id/claim', async (req, res, next) => { try { const quantity = Number(req.body.quantity || 1); const item = await GiftCertificate.findOneAndUpdate({ _id: req.params.id, available: { $gte: quantity } }, { $inc: { available: -quantity, claimed: quantity } }, { new: true }); if (!item) return res.status(400).json({ message: 'This item is unavailable.' }); item.sourceStatus = item.available ? 'Partially Claimed' : 'Fully Claimed'; await item.save(); await AuditTrail.create({ action: 'CLAIMED', receiptId: item.receiptId, brand: item.brand, type: item.type, quantity, claimant: req.body.claimant, purpose: req.body.purpose }); res.json(item) } catch (error) { next(error) } })
app.use((error, _, res, __) => res.status(400).json({ message: error.message }))
const port = process.env.PORT || 5000
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gc-tracker', { serverSelectionTimeoutMS: 5000 }).then(() => app.listen(port, () => console.log(`GC Tracker API running on http://localhost:${port}`))).catch(error => { console.error(`MongoDB connection failed: ${error.message}`); process.exit(1) })
