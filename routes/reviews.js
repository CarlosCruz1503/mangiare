const express = require('express')
const router = express.Router()
const { getDb } = require('../db/database')

// GET /api/reviews/public — approved reviews
router.get('/public', (req, res) => {
  const reviews = getDb()
    .prepare('SELECT id, customer_name, rating, comment, created_at FROM reviews WHERE approved=1 ORDER BY created_at DESC')
    .all()
  res.json(reviews)
})

// POST /api/reviews — submit a new review (pending approval)
router.post('/', (req, res) => {
  const { customer_name, rating, comment } = req.body
  if (!customer_name || !rating || !comment) {
    return res.status(400).json({ error: 'Datos incompletos' })
  }
  const r = parseInt(rating)
  if (r < 1 || r > 5) return res.status(400).json({ error: 'Rating inválido' })

  getDb()
    .prepare('INSERT INTO reviews (customer_name, rating, comment) VALUES (?, ?, ?)')
    .run(customer_name.slice(0, 100), r, comment.slice(0, 1000))

  res.json({ ok: true })
})

module.exports = router
