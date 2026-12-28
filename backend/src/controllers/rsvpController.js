
const RSVP = require('../models/RSVP')
const crypto = require('node:crypto')

const travelModes = [
  'train',
  'flight',
  'bus',
  'personal-vehicle',
  'other',
  '',
]

const arrivalStatuses = [
  'exact',
  'approximate',
  'not-confirmed',
  '',
]

function normalizeTravel(value = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  const travel = {
    mode: String(value.mode || ''),
    vehicleName: String(value.vehicleName || '').trim(),
    vehicleNumber: String(value.vehicleNumber || '').trim(),
    originCity: String(value.originCity || '').trim(),
    boardingLocation: String(value.boardingLocation || '').trim(),
    arrivalLocation: String(value.arrivalLocation || '').trim(),
    journeyDate: value.journeyDate || null,
    arrivalDate: value.arrivalDate || null,
    expectedArrivalTime: String(value.expectedArrivalTime || '').trim(),
    arrivalTimeStatus: String(value.arrivalTimeStatus || ''),
  }

  if (!travelModes.includes(travel.mode)) return null
  if (!arrivalStatuses.includes(travel.arrivalTimeStatus)) return null

  const textFields = [
    travel.vehicleName,
    travel.vehicleNumber,
    travel.originCity,
    travel.boardingLocation,
    travel.arrivalLocation,
    travel.expectedArrivalTime,
  ]

  if (textFields.some((field) => field.length > 150)) return null

  for (const date of [travel.journeyDate, travel.arrivalDate]) {
    if (date && Number.isNaN(new Date(date).getTime())) return null
  }

  return travel
}

function normalizeChildren(rsvpType, attendance, hasChildrenUnderFive, ages) {
  const hasChildren =
    rsvpType === 'family' &&
    attendance === 'attending' &&
    hasChildrenUnderFive === true

  const childrenAges = hasChildren
    ? String(ages || '').trim()
    : ''

  if (hasChildren && !childrenAges) {
    return {
      error: 'Please provide the ages of children under five',
    }
  }

  if (childrenAges.length > 100) {
    return {
      error: 'Children age details cannot exceed 100 characters',
    }
  }

  return {
    hasChildrenUnderFive: hasChildren,
    childrenUnderFiveAges: childrenAges,
  }
}

function normalizeAccommodation(value = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  const required = value.required === true
  const rooms = Number(value.rooms || 0)
  const people = Number(value.people || 0)
  const requests = String(value.requests || '').trim()

  if (
    !Number.isInteger(rooms) ||
    rooms < 0 ||
    rooms > 20 ||
    !Number.isInteger(people) ||
    people < 0 ||
    people > 50 ||
    requests.length > 500
  ) {
    return null
  }

  if (!required && (rooms !== 0 || people !== 0)) {
    return null
  }

  return {
    required,
    rooms,
    people,
    requests,
  }
}

async function createRSVP(req, res, next) {
  try {
    const {
      name,
      phone,
      attendance,
      guests,
      message,
      rsvpType,
      hasChildrenUnderFive,
      childrenUnderFiveAges,
      travel,
      accommodation,
    } = req.body

    if (!name || !phone || !attendance || guests === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required RSVP fields',
      })
    }

    const normalizedName = String(name).trim()
    const normalizedPhone = String(phone).trim()

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Name must contain between 2 and 80 characters',
      })
    }

    if (!/^\+?[0-9\s()-]{10,20}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number',
      })
    }

    if (!['attending', 'not-attending'].includes(attendance)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendance selection',
      })
    }

    const guestCount = Number(guests)

    if (!Number.isInteger(guestCount) || guestCount < 0 || guestCount > 10) {
      return res.status(400).json({
        success: false,
        message: 'Guest count must be between 0 and 10',
      })
    }

    if (attendance === 'not-attending' && guestCount !== 0) {
      return res.status(400).json({
        success: false,
        message: 'Guest count must be zero when not attending',
      })
    }

    const normalizedMessage = String(message || '').trim()

    if (normalizedMessage.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Message cannot exceed 500 characters',
      })
    }

    const normalizedType = rsvpType || 'individual'

    if (!['individual', 'family'].includes(normalizedType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid RSVP type',
      })
    }

    const children = normalizeChildren(
      normalizedType,
      attendance,
      hasChildrenUnderFive,
      childrenUnderFiveAges
    )

    if (children.error) {
      return res.status(400).json({
        success: false,
        message: children.error,
      })
    }

    const normalizedTravel = normalizeTravel(travel || {})

    if (!normalizedTravel) {
      return res.status(400).json({
        success: false,
        message: 'Please check the travel and arrival details',
      })
    }

    const normalizedAccommodation = normalizeAccommodation(
      accommodation || {}
    )

    if (!normalizedAccommodation) {
      return res.status(400).json({
        success: false,
        message: 'Please check the accommodation details',
      })
    }

    const editToken = crypto.randomBytes(32).toString('hex')
    const editTokenHash = crypto
      .createHash('sha256')
      .update(editToken)
      .digest('hex')

    const rsvp = await RSVP.create({
      name: normalizedName,
      phone: normalizedPhone,
      rsvpType: normalizedType,
      attendance,
      guests: guestCount,
      ...children,
      travel: normalizedTravel,
      accommodation: normalizedAccommodation,
      message: normalizedMessage,
      editTokenHash,
    })

    return res.status(201).json({
      success: true,
      message: 'Your RSVP has been received successfully',
      data: {
        id: rsvp._id,
        name: rsvp.name,
        attendance: rsvp.attendance,
        editToken,
      },
    })
  } catch (error) {
    next(error)
  }
}

async function updateRSVP(req, res, next) {
  try {
    const { id } = req.params

    const {
      editToken,
      name,
      phone,
      attendance,
      guests,
      message,
      rsvpType,
      hasChildrenUnderFive,
      childrenUnderFiveAges,
      travel,
      accommodation,
    } = req.body

    if (
      !/^[a-f0-9]{24}$/i.test(id || '') ||
      typeof editToken !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(editToken)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid RSVP edit credentials',
      })
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(editToken)
      .digest('hex')

    const rsvp = await RSVP.findOne({
      _id: id,
      editTokenHash: tokenHash,
    }).select('+editTokenHash')

    if (!rsvp) {
      return res.status(404).json({
        success: false,
        message: 'RSVP not found or edit link is invalid',
      })
    }

    const nextName = String(name ?? rsvp.name).trim()
    const nextPhone = String(phone ?? rsvp.phone).trim()
    const nextAttendance = attendance ?? rsvp.attendance
    const nextGuests = Number(guests ?? rsvp.guests)
    const nextMessage = String(message ?? rsvp.message).trim()
    const nextType = rsvpType ?? rsvp.rsvpType

    if (nextName.length < 2 || nextName.length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Invalid name',
      })
    }

    if (!/^\+?[0-9\s()-]{10,20}$/.test(nextPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number',
      })
    }

    if (
      !['attending', 'not-attending'].includes(nextAttendance) ||
      !Number.isInteger(nextGuests) ||
      nextGuests < 0 ||
      nextGuests > 10 ||
      (nextAttendance === 'not-attending' && nextGuests !== 0) ||
      !['individual', 'family'].includes(nextType) ||
      nextMessage.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please check your RSVP information',
      })
    }

    const children = normalizeChildren(
      nextType,
      nextAttendance,
      hasChildrenUnderFive ?? rsvp.hasChildrenUnderFive,
      childrenUnderFiveAges ?? rsvp.childrenUnderFiveAges
    )

    if (children.error) {
      return res.status(400).json({
        success: false,
        message: children.error,
      })
    }

    const nextTravel =
      travel === undefined
        ? rsvp.travel.toObject()
        : normalizeTravel(travel)

    if (!nextTravel) {
      return res.status(400).json({
        success: false,
        message: 'Invalid travel information',
      })
    }

    const nextAccommodation =
      accommodation === undefined
        ? rsvp.accommodation.toObject()
        : normalizeAccommodation(accommodation)

    if (!nextAccommodation) {
      return res.status(400).json({
        success: false,
        message: 'Invalid accommodation information',
      })
    }

    rsvp.name = nextName
    rsvp.phone = nextPhone
    rsvp.attendance = nextAttendance
    rsvp.guests = nextGuests
    rsvp.message = nextMessage
    rsvp.rsvpType = nextType

    rsvp.hasChildrenUnderFive = children.hasChildrenUnderFive
    rsvp.childrenUnderFiveAges = children.childrenUnderFiveAges

    rsvp.travel = nextTravel
    rsvp.accommodation = nextAccommodation

    await rsvp.save()

    return res.status(200).json({
      success: true,
      message: 'Your RSVP has been updated successfully',
      data: {
        id: rsvp._id,
        name: rsvp.name,
        attendance: rsvp.attendance,
      },
    })
  } catch (error) {
    next(error)
  }
}

async function getRSVPForEdit(req, res, next) {
  try {
    const { id, editToken } = req.body

    if (
      !/^[a-f0-9]{24}$/i.test(id || '') ||
      typeof editToken !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(editToken)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid RSVP edit credentials',
      })
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(editToken)
      .digest('hex')

    const rsvp = await RSVP.findOne({
      _id: id,
      editTokenHash: tokenHash,
    })

    if (!rsvp) {
      return res.status(404).json({
        success: false,
        message: 'RSVP not found or edit link is invalid',
      })
    }

    return res.status(200).json({
      success: true,
      data: {
        id: rsvp._id,
        name: rsvp.name,
        phone: rsvp.phone,
        rsvpType: rsvp.rsvpType,
        attendance: rsvp.attendance,
        guests: rsvp.guests,
        hasChildrenUnderFive: rsvp.hasChildrenUnderFive,
        childrenUnderFiveAges: rsvp.childrenUnderFiveAges,
        travel: rsvp.travel,
        accommodation: rsvp.accommodation,
        message: rsvp.message,
      },
    })
  } catch (error) {
    next(error)
  }
}

module.exports = {
  createRSVP,
  updateRSVP,
  getRSVPForEdit,
}
