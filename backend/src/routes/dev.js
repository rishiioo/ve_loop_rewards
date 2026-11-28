const express = require('express')
const router = express.Router()
const { protect } = require('../middleware/auth')
const { now: clockNow, setDevOffset, clearDevOffset } = '../utils/clock'
const streakService = require('../services/streak.service')

// Dev-only time travel — only in non-production
if (process.env.NODE_ENV !== 'production') {
  router.post('/time-travel', protect, async (req, res) => {
    try {
      const { hours } = req.body
      if (hours == null || typeof hours !== 'number') {
        const err = new Error('Hours parameter is required and must be a number')
        err.statusCode = 400
        return res.status(400).json({ success: false, code: 'VALIDATION_ERROR', message: err.message })
      }
      const offsetMs = hours * 60 * 60 * 1000
      setDevOffset(offsetMs)
      res.json({
        success: true,
        data: {
          offsetHours: hours,
          newServerTime: new Date(Date.now() + offsetMs).toISOString(),
          message: `Clock advanced by ${hours} hour(s). Use /dev/time-reset to clear.`,
        },
      })
    } catch (error) {
      res.status(error.statusCode || 500).json({ success: false, code: error.code || 'SERVER_ERROR', message: error.message })
    }
  })

  router.post('/time-reset', protect, async (req, res) => {
    try {
      clearDevOffset()
      res.json({
        success: true,
        data: {
          message: 'Dev time-travel offset cleared. Server clock now uses real time.',
        },
      })
    } catch (error) {
      res.status(error.statusCode || 500).json({ success: false, code: error.code || 'SERVER_ERROR', message: error.message })
    }
  })
} else {
  // In production, these routes are not mounted (handled at app level)
  router.use((req, res) => {
    res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Not found' })
  })
}

module.exports = router