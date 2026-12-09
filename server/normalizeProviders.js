const providerRules = [
  [/^angel's pizza(?:\s+2026)?$/i, "Angel's Pizza"],
  [/^bluewater resorts \(panglao\)(?:\s+(?:4k|overnight stay))?$/i, 'BlueWater Resorts (Panglao)'],
  [/^david's salon(?:\s+worth\s+.+)?$/i, "David's Salon"],
  [/^dermstead and b&b salon(?:\s+\(worth\s+[^)]+\))?$/i, 'Dermstead and B&B Salon'],
  [/^enchanted kingdom(?:\s|\(|$)/i, 'Enchanted Kingdom'],
  [/^eurotel(?:\s|$)/i, 'Eurotel'],
  [/^figaro group(?:\s+2026)?$/i, 'Figaro Group'],
  [/^go hotel$/i, 'GO Hotel'],
  [/^hotel okura manila(?:\s|_|$)/i, 'Hotel Okura Manila'],
  [/^lanson(?:\s+place)?(?:\s*\d+|\s|\(|$)/i, 'Lanson Place'],
  [/^movenpick(?:\s|$)/i, 'MovenPick'],
  [/^novotel(?:\s|$)/i, 'NOVOTEL'],
  [/^pico sands? hotel$/i, 'Pico Sands Hotel'],
  [/^slimmers world(?:\s|$)/i, 'Slimmers World'],
  [/^sodexo(?:\s|$)/i, 'Sodexo'],
  [/^taal vista(?:\s|$)/i, 'Taal Vista Hotel'],
  [/^tag resort(?:\s+coron palawan)?$/i, 'TAG Resort'],
  [/^tien ma'?s(?:_+|\s+2026)?$/i, "Tien Ma's"],
  [/^welch ph(?:\s|$)/i, 'WELCH PH'],
]

export function canonicalProviderName(brand) {
  const name = String(brand || '').trim()
  const match = providerRules.find(([pattern]) => pattern.test(name))
  return match ? match[1] : name
}

export async function normalizeProviderNames({ GiftCertificate, AuditTrail }) {
  const normalize = async Model => {
    const records = await Model.find({ brand: { $type: 'string' } }).select('_id brand').lean()
    const updates = records
      .map(record => ({ id: record._id, before: record.brand, brand: canonicalProviderName(record.brand) }))
      .filter(record => record.brand && record.brand !== record.before)
      .map(record => ({ updateOne: { filter: { _id: record.id }, update: { $set: { brand: record.brand } } } }))
    if (updates.length) await Model.bulkWrite(updates)
    return updates.length
  }

  const [inventory, audit] = await Promise.all([normalize(GiftCertificate), normalize(AuditTrail)])
  return { inventory, audit }
}
