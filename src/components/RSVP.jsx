
import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const emptyTravel = {
  mode: '',
  vehicleName: '',
  vehicleNumber: '',
  originCity: '',
  boardingLocation: '',
  arrivalLocation: '',
  journeyDate: '',
  arrivalDate: '',
  expectedArrivalTime: '',
  arrivalTimeStatus: 'not-confirmed',
}

const emptyForm = {
  name: '',
  phone: '',
  rsvpType: 'individual',
  attendance: 'attending',
  guests: 1,
  hasChildrenUnderFive: false,
  childrenUnderFiveAges: '',
  travel: { ...emptyTravel },
  accommodation: {
    required: false,
    rooms: 0,
    people: 0,
    requests: '',
  },
  message: '',
}

function TravelFields({ value, onChange, prefix }) {
  return (
    <div className="rsvp-travel-fields">
      <label htmlFor={`${prefix}-mode`}>Mode of Travel</label>
      <select
        id={`${prefix}-mode`}
        value={value.mode}
        onChange={(e) => onChange('mode', e.target.value)}
      >
        <option value="">Select travel mode</option>
        <option value="train">Train</option>
        <option value="flight">Flight</option>
        <option value="bus">Bus</option>
        <option value="personal-vehicle">Personal Vehicle</option>
        <option value="other">Other</option>
      </select>

      {value.mode === 'train' && (
        <>
          <label>Train Name / Number</label>
          <input
            value={value.vehicleName}
            onChange={(e) => onChange('vehicleName', e.target.value)}
            placeholder="Train name or number"
          />

          <label>Boarding Station</label>
          <input
            value={value.boardingLocation}
            onChange={(e) => onChange('boardingLocation', e.target.value)}
            placeholder="Boarding station"
          />

          <label>Arrival Station</label>
          <input
            value={value.arrivalLocation}
            onChange={(e) => onChange('arrivalLocation', e.target.value)}
            placeholder="Arrival station"
          />
        </>
      )}

      {value.mode === 'flight' && (
        <>
          <label>Flight Number</label>
          <input
            value={value.vehicleNumber}
            onChange={(e) => onChange('vehicleNumber', e.target.value)}
            placeholder="Flight number"
          />

          <label>Departure Airport</label>
          <input
            value={value.boardingLocation}
            onChange={(e) => onChange('boardingLocation', e.target.value)}
            placeholder="Departure airport"
          />

          <label>Arrival Airport</label>
          <input
            value={value.arrivalLocation}
            onChange={(e) => onChange('arrivalLocation', e.target.value)}
            placeholder="Arrival airport"
          />
        </>
      )}

      {['bus', 'personal-vehicle', 'other'].includes(value.mode) && (
        <>
          <label>Vehicle / Travel Details</label>
          <input
            value={value.vehicleName}
            onChange={(e) => onChange('vehicleName', e.target.value)}
            placeholder="Bus operator or vehicle details"
          />

          <label>Origin City</label>
          <input
            value={value.originCity}
            onChange={(e) => onChange('originCity', e.target.value)}
            placeholder="Where are you travelling from?"
          />

          <label>Expected Arrival Location</label>
          <input
            value={value.arrivalLocation}
            onChange={(e) => onChange('arrivalLocation', e.target.value)}
            placeholder="Expected arrival location"
          />
        </>
      )}

      <label>Journey Date</label>
      <input
        type="date"
        value={value.journeyDate || ''}
        onChange={(e) => onChange('journeyDate', e.target.value)}
      />

      <div className="rsvp-divider" />
      <p className="rsvp-subheading">Arrival at the Wedding Venue</p>

      <label>Arrival Date</label>
      <input
        type="date"
        value={value.arrivalDate || ''}
        onChange={(e) => onChange('arrivalDate', e.target.value)}
      />

      <label>Expected Arrival Time</label>
      <input
        type="time"
        value={value.expectedArrivalTime || ''}
        onChange={(e) => onChange('expectedArrivalTime', e.target.value)}
      />

      <label>Arrival Time Confirmation</label>
      <select
        value={value.arrivalTimeStatus}
        onChange={(e) => onChange('arrivalTimeStatus', e.target.value)}
      >
        <option value="exact">Exact</option>
        <option value="approximate">Approximate</option>
        <option value="not-confirmed">Not confirmed</option>
      </select>
    </div>
  )
}

function RSVP() {
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(false)
  const [editLoading, setEditLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [editCredentials, setEditCredentials] = useState(null)
  const [editLink, setEditLink] = useState('')
  const [notice, setNotice] = useState('')
  const [invalidEditLink, setInvalidEditLink] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    async function loadExistingRSVP() {
      const hash = window.location.hash

      // Normal website visit: show a fresh RSVP form.
      if (!hash.startsWith('#edit=')) return

      const match = hash.match(
        /^#edit=([a-f0-9]{24})\.([a-f0-9]{64})$/i
      )

      // An edit link was supplied, but its format is invalid.
      if (!match) {
        setInvalidEditLink(true)
        setError('This RSVP edit link is invalid or has expired.')
        return
      }

      const credentials = {
        id: match[1],
        editToken: match[2],
      }

      setEditLoading(true)
      setEditCredentials(credentials)
      setNotice('Loading your existing RSVP...')
      setError('')

      try {
        const response = await fetch(`${API_URL}/api/rsvp/edit/lookup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials),
        })

        const result = await response.json()

        if (!response.ok || !result.success) {
          throw new Error('This RSVP edit link is invalid or has expired.')
        }

        const data = result.data

        setForm({
          ...emptyForm,
          ...data,
          hasChildrenUnderFive: Boolean(data.hasChildrenUnderFive),
          childrenUnderFiveAges: data.childrenUnderFiveAges || '',
          travel: {
            ...emptyTravel,
            ...(data.travel || {}),
          },
          accommodation: {
            ...emptyForm.accommodation,
            ...(data.accommodation || {}),
          },
        })

        setNotice('Your existing RSVP is ready to edit.')
      } catch {
        setInvalidEditLink(true)
        setError('This RSVP edit link is invalid or has expired.')
        setNotice('')
      } finally {
        setEditLoading(false)
      }
    }

    loadExistingRSVP()
  }, [])

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function updateTravel(field, value) {
    setForm((current) => ({
      ...current,
      travel: {
        ...current.travel,
        [field]: value,
      },
    }))
  }

  function updateAccommodation(field, value) {
    setForm((current) => ({
      ...current,
      accommodation: {
        ...current.accommodation,
        [field]: value,
      },
    }))
  }

  function handleChildrenChange(value) {
    setForm((current) => ({
      ...current,
      hasChildrenUnderFive: value,
      childrenUnderFiveAges: value
        ? current.childrenUnderFiveAges
        : '',
    }))
  }

  async function handleCopyEditLink() {
    try {
      await navigator.clipboard.writeText(editLink)
      setCopied(true)
    } catch {
      setError('Unable to copy the link. Please copy it from the address bar.')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (editLoading || loading || invalidEditLink) return

    setLoading(true)
    setError('')

    const payload = {
      ...form,
      name: form.name.trim(),
      phone: form.phone.trim(),
      guests:
        form.attendance === 'attending'
          ? Number(form.guests)
          : 0,
      hasChildrenUnderFive:
        form.rsvpType === 'family' &&
        form.attendance === 'attending'
          ? form.hasChildrenUnderFive
          : false,
      childrenUnderFiveAges:
        form.rsvpType === 'family' &&
        form.attendance === 'attending' &&
        form.hasChildrenUnderFive
          ? form.childrenUnderFiveAges.trim()
          : '',
      message: form.message.trim(),
      accommodation: {
        ...form.accommodation,
        rooms: form.accommodation.required
          ? Number(form.accommodation.rooms)
          : 0,
        people: form.accommodation.required
          ? Number(form.accommodation.people)
          : 0,
      },
    }

    try {
      const isEditing = Boolean(editCredentials)

      const url = isEditing
        ? `${API_URL}/api/rsvp/${editCredentials.id}`
        : `${API_URL}/api/rsvp`

      const response = await fetch(url, {
        method: isEditing ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          isEditing
            ? {
                ...payload,
                editToken: editCredentials.editToken,
              }
            : payload
        ),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to submit RSVP')
      }

      if (!isEditing) {
        const credentials = {
          id: result.data.id,
          editToken: result.data.editToken,
        }

        setEditCredentials(credentials)

        const link = `${window.location.origin}${window.location.pathname}#edit=${credentials.id}.${credentials.editToken}`

        setEditLink(link)

        window.history.replaceState(
          null,
          '',
          `#edit=${credentials.id}.${credentials.editToken}`
        )
      }

      setSuccess(true)
      setNotice('')
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Unable to connect. Please try again later.'
          : err.message
      )
    } finally {
      setLoading(false)
    }
  }

  // Invalid edit URLs must never show a new RSVP form.
  if (invalidEditLink) {
    return (
      <section className="rsvp-section" id="rsvp">
        <div className="rsvp-success">
          <div className="event-symbol">♡</div>
          <h3>Unable to Open RSVP</h3>
          <p role="alert" className="rsvp-error">
            This RSVP edit link is invalid or has expired.
          </p>
          <p>Please use the original private edit link.</p>
          <a href={window.location.pathname}>
            RETURN TO WEDDING WEBSITE
          </a>
        </div>
      </section>
    )
  }

  if (success) {
    return (
      <section className="rsvp-section" id="rsvp">
        <div className="rsvp-success">
          <div className="event-symbol">♡</div>

          <h3>
            {editCredentials ? 'RSVP Updated!' : 'Thank You!'}
          </h3>

          <p>
            {editCredentials
              ? 'Your RSVP details have been updated successfully.'
              : 'Your response has been received successfully.'}
          </p>

          {editLink && (
            <div className="rsvp-edit-link">
              <p>
                Save your private RSVP link. You can use it later to update
                your guest count, travel or accommodation details.
              </p>

              <button
                type="button"
                onClick={handleCopyEditLink}
              >
                {copied ? 'LINK COPIED' : 'COPY PRIVATE EDIT LINK'}
              </button>
            </div>
          )}

          <button type="button" onClick={() => setSuccess(false)}>
            VIEW RESPONSE
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="rsvp-section" id="rsvp">
      <p className="eyebrow">WE WOULD LOVE TO SEE YOU</p>

      <h2>Kindly Respond</h2>

      <p className="rsvp-intro">
        Your presence would make our celebration even more special.
      </p>

      {notice && <p className="rsvp-notice">{notice}</p>}

      {error && (
        <p role="alert" className="rsvp-error">
          {error}
        </p>
      )}

      <form className="rsvp-form" onSubmit={handleSubmit}>
        <label htmlFor="name">Your Full Name</label>
        <input
          id="name"
          value={form.name}
          onChange={(e) => updateField('name', e.target.value)}
          placeholder="Enter your name"
          minLength="2"
          maxLength="80"
          required
          disabled={editLoading}
        />

        <label htmlFor="phone">Phone Number</label>
        <input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={form.phone}
          onChange={(e) => updateField('phone', e.target.value)}
          placeholder="Enter your phone number"
          minLength="10"
          maxLength="20"
          pattern="[+]?[0-9\s()-]{10,20}"
          required
          disabled={editLoading}
        />

        <label>RSVP Type</label>
        <select
          value={form.rsvpType}
          onChange={(e) => updateField('rsvpType', e.target.value)}
          disabled={editLoading}
        >
          <option value="individual">Individual</option>
          <option value="family">Family / Group</option>
        </select>

        <label>Will you attend?</label>
        <select
          value={form.attendance}
          onChange={(e) => updateField('attendance', e.target.value)}
          disabled={editLoading}
        >
          <option value="attending">Joyfully Accept</option>
          <option value="not-attending">Regretfully Decline</option>
        </select>

        {form.attendance === 'attending' && (
          <>
            <label>Number of Guests (including you)</label>
            <select
              value={form.guests}
              onChange={(e) =>
                updateField('guests', Number(e.target.value))
              }
              disabled={editLoading}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((number) => (
                <option key={number} value={number}>
                  {number} {number === 1 ? 'Guest' : 'Guests'}
                </option>
              ))}
            </select>

            {form.rsvpType === 'family' && (
              <>
                <div className="rsvp-divider" />
                <p className="rsvp-subheading">Children's Details</p>

                <label>
                  Are there any children under 5 years old in your group?
                </label>

                <select
                  value={String(form.hasChildrenUnderFive)}
                  onChange={(e) =>
                    handleChildrenChange(e.target.value === 'true')
                  }
                  disabled={editLoading}
                >
                  <option value="false">No</option>
                  <option value="true">Yes</option>
                </select>

                {form.hasChildrenUnderFive && (
                  <>
                    <label>What are their ages?</label>
                    <input
                      type="text"
                      value={form.childrenUnderFiveAges}
                      onChange={(e) =>
                        updateField('childrenUnderFiveAges', e.target.value)
                      }
                      placeholder="Example: 2 years, 4 years"
                      maxLength="100"
                      required
                      disabled={editLoading}
                    />
                  </>
                )}
              </>
            )}

            <div className="rsvp-divider" />
            <p className="rsvp-subheading">Your Travel Details</p>

            <TravelFields
              value={form.travel}
              prefix="main"
              onChange={updateTravel}
            />

            <div className="rsvp-divider" />
            <p className="rsvp-subheading">Accommodation</p>

            <label>Do you require accommodation?</label>
            <select
              value={String(form.accommodation.required)}
              onChange={(e) =>
                updateAccommodation(
                  'required',
                  e.target.value === 'true'
                )
              }
              disabled={editLoading}
            >
              <option value="false">No</option>
              <option value="true">Yes</option>
            </select>

            {form.accommodation.required && (
              <>
                <label>Number of Rooms</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={form.accommodation.rooms}
                  onChange={(e) =>
                    updateAccommodation('rooms', e.target.value)
                  }
                  required
                  disabled={editLoading}
                />

                <label>Number of People</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={form.accommodation.people}
                  onChange={(e) =>
                    updateAccommodation('people', e.target.value)
                  }
                  required
                  disabled={editLoading}
                />

                <label>Special Requests (optional)</label>
                <textarea
                  value={form.accommodation.requests}
                  onChange={(e) =>
                    updateAccommodation('requests', e.target.value)
                  }
                  maxLength="500"
                  rows="3"
                  placeholder="Any accommodation requests?"
                  disabled={editLoading}
                />
              </>
            )}
          </>
        )}

        <label>A Message for the Couple</label>
        <textarea
          value={form.message}
          onChange={(e) => updateField('message', e.target.value)}
          placeholder="Write your wishes..."
          rows="4"
          maxLength="500"
          disabled={editLoading}
        />

        <button
          type="submit"
          className="rsvp-submit"
          disabled={loading || editLoading || invalidEditLink}
        >
          {loading
            ? 'SAVING...'
            : editLoading
              ? 'LOADING RSVP...'
              : editCredentials
                ? 'UPDATE RSVP'
                : 'SEND RSVP'}
          <span>♡</span>
        </button>
      </form>
    </section>
  )
}

export default RSVP
