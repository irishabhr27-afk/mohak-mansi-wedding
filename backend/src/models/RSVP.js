
const mongoose = require('mongoose')

const travelSchema = new mongoose.Schema(
  {
    mode: {
      type: String,
      enum: ['train', 'flight', 'bus', 'personal-vehicle', 'other', ''],
      default: '',
    },
    vehicleName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    vehicleNumber: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    originCity: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    boardingLocation: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    arrivalLocation: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    journeyDate: { type: Date, default: null },
    arrivalDate: { type: Date, default: null },
    expectedArrivalTime: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    arrivalTimeStatus: {
      type: String,
      enum: ['exact', 'approximate', 'not-confirmed', ''],
      default: '',
    },
  },
  { _id: false }
)

const rsvpSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 20,
    },
    rsvpType: {
      type: String,
      enum: ['individual', 'family'],
      default: 'individual',
    },
    attendance: {
      type: String,
      required: true,
      enum: ['attending', 'not-attending'],
    },
    guests: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },

    hasChildrenUnderFive: {
      type: Boolean,
      default: false,
    },
    childrenUnderFiveAges: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },

    travel: {
      type: travelSchema,
      default: () => ({}),
    },
    accommodation: {
      required: { type: Boolean, default: false },
      rooms: { type: Number, min: 0, max: 20, default: 0 },
      people: { type: Number, min: 0, max: 50, default: 0 },
      requests: {
        type: String,
        trim: true,
        maxlength: 500,
        default: '',
      },
    },
    editTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('RSVP', rsvpSchema)
