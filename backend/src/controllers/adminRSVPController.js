
const RSVP = require('../models/RSVP')

async function getRSVPStats(req, res, next) {
  try {
    const [
      total,
      attending,
      notAttending,
      guestResult,
      accommodationResult,
    ] = await Promise.all([
      RSVP.countDocuments(),
      RSVP.countDocuments({ attendance: 'attending' }),
      RSVP.countDocuments({ attendance: 'not-attending' }),

      RSVP.aggregate([
        { $match: { attendance: 'attending' } },
        {
          $group: {
            _id: null,
            totalGuests: { $sum: '$guests' },
          },
        },
      ]),

      RSVP.aggregate([
        { $match: { 'accommodation.required': true } },
        {
          $group: {
            _id: null,
            requests: { $sum: 1 },
            rooms: { $sum: '$accommodation.rooms' },
            people: { $sum: '$accommodation.people' },
          },
        },
      ]),
    ])

    return res.status(200).json({
      success: true,
      stats: {
        totalSubmissions: total,
        attending,
        notAttending,
        confirmedGuests: guestResult[0]?.totalGuests || 0,
        accommodationRequests: accommodationResult[0]?.requests || 0,
        accommodationRooms: accommodationResult[0]?.rooms || 0,
        accommodationPeople: accommodationResult[0]?.people || 0,
      },
    })
  } catch (error) {
    next(error)
  }
}

async function getRSVPList(req, res, next) {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    )

    const limit = Math.min(
      100,
      Math.max(
        1,
        Number.parseInt(req.query.limit, 10) || 20
      )
    )

    const attendance = req.query.attendance

    const search =
      typeof req.query.search === 'string'
        ? req.query.search.trim().slice(0, 80)
        : ''

    if (
      attendance &&
      !['attending', 'not-attending'].includes(attendance)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendance filter',
      })
    }

    const filter = {}

    if (attendance) {
      filter.attendance = attendance
    }

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      )

      filter.$or = [
        {
          name: {
            $regex: escapedSearch,
            $options: 'i',
          },
        },
        {
          phone: {
            $regex: escapedSearch,
            $options: 'i',
          },
        },
      ]
    }

    const [rsvps, total] = await Promise.all([
      RSVP.find(filter)
        .select(
          'name phone rsvpType attendance guests hasChildrenUnderFive childrenUnderFiveAges travel accommodation message createdAt updatedAt'
        )
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      RSVP.countDocuments(filter),
    ])

    return res.status(200).json({
      success: true,
      data: rsvps,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    next(error)
  }
}

async function getArrivalSchedule(req, res, next) {
  try {
    const rsvps = await RSVP.find({
      attendance: 'attending',
      'travel.arrivalDate': { $ne: null },
    })
      .select(
        'name phone guests rsvpType travel.mode travel.arrivalLocation travel.boardingLocation travel.arrivalDate travel.expectedArrivalTime travel.arrivalTimeStatus'
      )
      .lean()

    const sortedArrivals = rsvps.sort((a, b) => {
      const dateA = new Date(a.travel.arrivalDate)
      const dateB = new Date(b.travel.arrivalDate)

      if (dateA.getTime() !== dateB.getTime()) {
        return dateA - dateB
      }

      return (a.travel.expectedArrivalTime || '').localeCompare(
        b.travel.expectedArrivalTime || ''
      )
    })

    return res.status(200).json({
      success: true,
      data: sortedArrivals,
      total: sortedArrivals.length,
    })
  } catch (error) {
    next(error)
  }
}

async function getRecentActivity(req, res, next) {
  try {
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    )

    const rsvps = await RSVP.find({})
      .select(
        'name phone attendance guests rsvpType createdAt updatedAt'
      )
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean()

    const activities = rsvps.map((rsvp) => {
      const createdAt = new Date(rsvp.createdAt).getTime()
      const updatedAt = new Date(rsvp.updatedAt).getTime()

      const wasUpdated = updatedAt > createdAt

      return {
        id: rsvp._id,
        guestName: rsvp.name,
        phone: rsvp.phone,
        attendance: rsvp.attendance,
        guests: rsvp.guests,
        type: wasUpdated ? 'updated' : 'submitted',
        message: wasUpdated
          ? `${rsvp.name} updated their RSVP`
          : `${rsvp.name} submitted an RSVP`,
        timestamp: wasUpdated
          ? rsvp.updatedAt
          : rsvp.createdAt,
      }
    })

    return res.status(200).json({
      success: true,
      data: activities,
      total: activities.length,
    })
  } catch (error) {
    next(error)
  }
}

module.exports = {
  getRSVPStats,
  getRSVPList,
  getArrivalSchedule,
  getRecentActivity,
}
