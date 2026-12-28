const express = require('express')
const {
  createRSVP,
  updateRSVP,
  getRSVPForEdit,
} = require('../controllers/rsvpController')

const router = express.Router()

router.post('/', createRSVP)
router.post('/edit/lookup', getRSVPForEdit)
router.patch('/:id', updateRSVP)

module.exports = router
