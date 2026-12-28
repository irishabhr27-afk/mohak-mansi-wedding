
import { useCallback, useEffect, useState } from 'react'
import {
  Users,
  UserCheck,
  UserX,
  CalendarDays,
  Search,
  Download,
  LogOut,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShieldCheck,
  Clock,
  MapPin,
  Train,
  Plane,
  Car,
  Activity,
} from 'lucide-react'
import './Dashboard.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const PAGE_SIZE = 20

function Dashboard({ token, adminEmail, onLogout }) {
  const [stats, setStats] = useState({
    totalSubmissions: 0,
    attending: 0,
    notAttending: 0,
    confirmedGuests: 0,
    accommodationRequests: 0,
    accommodationRooms: 0,
    accommodationPeople: 0,
  })

  const [guests, setGuests] = useState([])
  const [arrivals, setArrivals] = useState([])
  const [activities, setActivities] = useState([])

  const [arrivalDateFilter, setArrivalDateFilter] = useState('')
  const [arrivalModeFilter, setArrivalModeFilter] = useState('')
  const [showTodayOnly, setShowTodayOnly] = useState(false)

  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [attendance, setAttendance] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalGuests, setTotalGuests] = useState(0)

  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  const fetchStats = useCallback(async () => {
    const response = await fetch(`${API_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    const result = await response.json()

    if (response.status === 401) {
      onLogout()
      throw new Error('Your session has expired. Please log in again.')
    }

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load statistics')
    }

    setStats(result.stats)
  }, [token, onLogout])

  const fetchGuests = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    })

    if (appliedSearch) params.set('search', appliedSearch)
    if (attendance) params.set('attendance', attendance)

    const response = await fetch(
      `${API_URL}/api/admin/rsvps?${params.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    const result = await response.json()

    if (response.status === 401) {
      onLogout()
      throw new Error('Your session has expired. Please log in again.')
    }

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load guest list')
    }

    setGuests(result.data)
    setTotalPages(Math.max(1, result.pagination.totalPages))
    setTotalGuests(result.pagination.total)
  }, [token, page, appliedSearch, attendance, onLogout])

  const fetchArrivals = useCallback(async () => {
    const response = await fetch(`${API_URL}/api/admin/arrivals`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    const result = await response.json()

    if (response.status === 401) {
      onLogout()
      throw new Error('Your session has expired. Please log in again.')
    }

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load arrival schedule')
    }

    setArrivals(result.data || [])
  }, [token, onLogout])

  const fetchActivity = useCallback(async () => {
    const response = await fetch(
      `${API_URL}/api/admin/activity?limit=20`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    )

    const result = await response.json()

    if (response.status === 401) {
      onLogout()
      throw new Error('Your session has expired. Please log in again.')
    }

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load recent activity')
    }

    setActivities(result.data || [])
  }, [token, onLogout])

  const refreshDashboard = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      await Promise.all([
        fetchStats(),
        fetchGuests(),
        fetchArrivals(),
        fetchActivity(),
      ])
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }, [fetchStats, fetchGuests, fetchArrivals, fetchActivity])

  useEffect(() => {
    refreshDashboard()
  }, [refreshDashboard])

  function handleSearch(event) {
    event.preventDefault()
    setPage(1)
    setAppliedSearch(search.trim())
  }

  // Format a date using the browser's local calendar date.
  function getLocalDateKey(value) {
    if (!value) return ''

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return ''

    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
  }

  const todayKey = getLocalDateKey(new Date())

  const filteredArrivals = arrivals.filter((guest) => {
    const arrivalDate = getLocalDateKey(guest.travel?.arrivalDate)
    const mode = guest.travel?.mode || ''

    if (!arrivalDate) return false

    const matchesDate =
      !arrivalDateFilter || arrivalDate === arrivalDateFilter

    const matchesMode =
      !arrivalModeFilter || mode === arrivalModeFilter

    const matchesToday =
      !showTodayOnly || arrivalDate === todayKey

    return matchesDate && matchesMode && matchesToday
  })

  function clearArrivalFilters() {
    setArrivalDateFilter('')
    setArrivalModeFilter('')
    setShowTodayOnly(false)
  }

  const exportCSV = async () => {
    setExporting(true)
    setError('')

    try {
      const allRecords = []
      let currentPage = 1
      let pages = 1

      do {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: '100',
        })

        if (appliedSearch) params.set('search', appliedSearch)
        if (attendance) params.set('attendance', attendance)

        const response = await fetch(
          `${API_URL}/api/admin/rsvps?${params.toString()}`,
          { headers: { Authorization: `Bearer ${token}` } }
        )

        const result = await response.json()

        if (response.status === 401) {
          onLogout()
          throw new Error('Your session has expired. Please log in again.')
        }

        if (!response.ok) {
          throw new Error(result.message || 'CSV export failed')
        }

        allRecords.push(...result.data)
        pages = result.pagination.totalPages
        currentPage += 1
      } while (currentPage <= pages)

      const escapeCSV = (value) => {
        let text = String(value ?? '')

        // Prevent spreadsheet formula injection.
        if (/^[\s]*[=+\-@]/.test(text)) {
          text = `'${text}`
        }

        return `"${text.replace(/"/g, '""')}"`
      }

      const columns = [
        'Name',
        'Phone',
        'Attendance',
        'Guests',
        'RSVP Type',
        'Has Children Under 5',
        'Children Under 5 Ages',
        'Travel Mode',
        'Vehicle Name',
        'Vehicle Number',
        'Origin City',
        'Boarding Location',
        'Arrival Location',
        'Journey Date',
        'Arrival Date',
        'Expected Arrival Time',
        'Arrival Time Status',
        'Accommodation Required',
        'Rooms',
        'Accommodation People',
        'Accommodation Requests',
        'Message',
        'Submitted At',
      ]

      const rows = allRecords.map((guest) => {
        const travel = guest.travel || {}
        const accommodation = guest.accommodation || {}

        const date = (value) =>
          value ? new Date(value).toLocaleDateString() : ''

        return [
          guest.name,
          guest.phone,
          guest.attendance,
          guest.guests,
          guest.rsvpType || 'individual',
          guest.hasChildrenUnderFive ? 'Yes' : 'No',
          guest.childrenUnderFiveAges || '',
          travel.mode || '',
          travel.vehicleName || '',
          travel.vehicleNumber || '',
          travel.originCity || '',
          travel.boardingLocation || '',
          travel.arrivalLocation || '',
          date(travel.journeyDate),
          date(travel.arrivalDate),
          travel.expectedArrivalTime || '',
          travel.arrivalTimeStatus || '',
          accommodation.required ? 'Yes' : 'No',
          accommodation.rooms || 0,
          accommodation.people || 0,
          accommodation.requests || '',
          guest.message || '',
          new Date(guest.createdAt).toLocaleString(),
        ]
      })

      const csv = [
        columns.map(escapeCSV).join(','),
        ...rows.map((row) => row.map(escapeCSV).join(',')),
      ].join('\n')

      const blob = new Blob(['\uFEFF' + csv], {
        type: 'text/csv;charset=utf-8;',
      })

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = 'wedding-rsvp-guests.csv'
      link.click()

      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message || 'Unable to export guest list')
    } finally {
      setExporting(false)
    }
  }

  const statCards = [
    {
      label: 'Total submissions',
      value: stats.totalSubmissions,
      icon: Users,
    },
    {
      label: 'Attending',
      value: stats.attending,
      icon: UserCheck,
    },
    {
      label: 'Not attending',
      value: stats.notAttending,
      icon: UserX,
    },
    {
      label: 'Confirmed guests',
      value: stats.confirmedGuests,
      icon: CalendarDays,
    },
    {
      label: 'Accommodation requests',
      value: stats.accommodationRequests || 0,
      icon: Users,
    },
    {
      label: 'Rooms required',
      value: stats.accommodationRooms || 0,
      icon: CalendarDays,
    },
  ]

  const travelIcon = (mode) => {
    if (mode === 'train') return <Train size={15} />
    if (mode === 'flight') return <Plane size={15} />
    if (mode === 'personal-vehicle') return <Car size={15} />
    return <MapPin size={15} />
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <a href="/" className="dashboard-brand">
          <Heart size={23} />
          <span>MANSI <i>&</i> MOHAK</span>
        </a>

        <div className="dashboard-account">
          <span>{adminEmail}</span>

          <button onClick={onLogout} aria-label="Sign out">
            <LogOut size={17} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <section className="dashboard-main">
        <div className="dashboard-heading">
          <div>
            <p className="dashboard-eyebrow">
              <ShieldCheck size={14} /> PRIVATE ADMINISTRATION
            </p>

            <h1>Wedding Dashboard</h1>
            <p>Manage your wedding RSVPs and guest information.</p>
          </div>

          <button
            className="dashboard-refresh"
            onClick={refreshDashboard}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="dashboard-error" role="alert">
            {error}
          </div>
        )}

        <section className="dashboard-stats">
          {statCards.map((card) => {
            const Icon = card.icon

            return (
              <article className="stat-card" key={card.label}>
                <div className="stat-icon">
                  <Icon size={20} />
                </div>

                <p>{card.label}</p>
                <strong>{loading ? '—' : card.value}</strong>
              </article>
            )
          })}
        </section>

        {/* Recent activity */}
        <section className="guest-section activity-section">
          <div className="guest-heading">
            <div>
              <p className="dashboard-eyebrow">ADMINISTRATION</p>
              <h2>Recent Activity</h2>
              <p>Latest RSVP submissions and updates</p>
            </div>

            <Activity size={23} />
          </div>

          {activities.length === 0 ? (
            <p className="empty-table">
              {loading
                ? 'Loading recent activity...'
                : 'No RSVP activity available yet.'}
            </p>
          ) : (
            <div className="activity-list">
              {activities.map((item) => (
                <article className="activity-item" key={item.id}>
                  <div className="activity-icon">
                    {item.type === 'updated'
                      ? <RefreshCw size={16} />
                      : <UserCheck size={16} />}
                  </div>

                  <div className="activity-content">
                    <strong>{item.message}</strong>

                    <p>
                      {item.attendance === 'attending'
                        ? 'Attending'
                        : 'Not attending'}
                      {' · '}
                      {item.guests} guests
                    </p>

                    <small>{item.phone}</small>
                  </div>

                  <time className="activity-time">
                    {item.timestamp
                      ? new Date(item.timestamp).toLocaleString()
                      : 'Date unavailable'}
                  </time>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Arrival schedule */}
        <section className="guest-section arrival-section">
          <div className="guest-heading">
            <div>
              <p className="dashboard-eyebrow">TRAVEL MANAGEMENT</p>
              <h2>Wedding Arrival Schedule</h2>
              <p>
                Showing {filteredArrivals.length} of {arrivals.length} arrivals
              </p>
            </div>

            <Clock size={23} />
          </div>

          <div className="guest-filters arrival-filters">
            <input
              type="date"
              value={arrivalDateFilter}
              onChange={(event) => {
                setArrivalDateFilter(event.target.value)
                setShowTodayOnly(false)
              }}
              aria-label="Filter arrivals by date"
            />

            <select
              value={arrivalModeFilter}
              onChange={(event) => setArrivalModeFilter(event.target.value)}
              aria-label="Filter arrivals by travel mode"
            >
              <option value="">All travel modes</option>
              <option value="train">Train</option>
              <option value="flight">Flight</option>
              <option value="bus">Bus</option>
              <option value="personal-vehicle">Personal vehicle</option>
              <option value="other">Other</option>
            </select>

            <button
              type="button"
              className="filter-button"
              onClick={() => {
                setShowTodayOnly((current) => !current)
                setArrivalDateFilter('')
              }}
              aria-pressed={showTodayOnly}
            >
              {showTodayOnly ? "Show all dates" : "Today's arrivals"}
            </button>

            <button
              type="button"
              className="filter-button"
              onClick={clearArrivalFilters}
            >
              Clear filters
            </button>
          </div>

          {arrivals.length === 0 ? (
            <p className="empty-table">
              No confirmed arrival dates have been submitted yet.
            </p>
          ) : filteredArrivals.length === 0 ? (
            <p className="empty-table">
              No arrivals match the selected filters.
            </p>
          ) : (
            <div className="guest-table-wrap">
              <table className="guest-table">
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Guests</th>
                    <th>Travel</th>
                    <th>Arrival date</th>
                    <th>Expected time</th>
                    <th>Arrival location</th>
                    <th>Time status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredArrivals.map((guest) => (
                    <tr key={guest._id}>
                      <td className="guest-name">
                        {guest.name}
                        <small className="dashboard-detail">
                          {guest.phone}
                        </small>
                      </td>

                      <td>{guest.guests}</td>

                      <td>
                        <span className="arrival-mode">
                          {travelIcon(guest.travel?.mode)}
                          {guest.travel?.mode || 'Not specified'}
                        </span>
                      </td>

                      <td>
                        {guest.travel?.arrivalDate
                          ? new Date(
                              guest.travel.arrivalDate
                            ).toLocaleDateString()
                          : '—'}
                      </td>

                      <td>
                        {guest.travel?.expectedArrivalTime || 'Not given'}
                      </td>

                      <td>
                        {guest.travel?.arrivalLocation ||
                          guest.travel?.boardingLocation ||
                          'Not given'}
                      </td>

                      <td>
                        {guest.travel?.arrivalTimeStatus || 'Not confirmed'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Guest management */}
        <section className="guest-section">
          <div className="guest-heading">
            <div>
              <p className="dashboard-eyebrow">GUEST MANAGEMENT</p>
              <h2>Guest List</h2>
              <p>{totalGuests} matching submissions</p>
            </div>

            <button
              className="export-button"
              onClick={exportCSV}
              disabled={exporting || totalGuests === 0}
            >
              <Download size={16} />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>

          <form className="guest-filters" onSubmit={handleSearch}>
            <div className="guest-search">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search name or phone number..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={attendance}
              onChange={(event) => {
                setAttendance(event.target.value)
                setPage(1)
              }}
              aria-label="Filter by attendance"
            >
              <option value="">All responses</option>
              <option value="attending">Attending</option>
              <option value="not-attending">Not attending</option>
            </select>

            <button type="submit" className="filter-button">
              Search
            </button>
          </form>

          <div className="guest-table-wrap">
            <table className="guest-table">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Phone</th>
                  <th>Attendance</th>
                  <th>Guests</th>
                  <th>Travel</th>
                  <th>Journey</th>
                  <th>Arrival</th>
                  <th>Accommodation</th>
                  <th>Message</th>
                  <th>Submitted</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="10" className="empty-table">
                      Loading guest information...
                    </td>
                  </tr>
                ) : guests.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="empty-table">
                      No matching RSVP submissions found.
                    </td>
                  </tr>
                ) : (
                  guests.map((guest) => (
                    <tr key={guest._id}>
                      <td className="guest-name">{guest.name}</td>

                      <td>{guest.phone}</td>

                      <td>
                        <span
                          className={`attendance-badge ${guest.attendance}`}
                        >
                          {guest.attendance === 'attending'
                            ? 'Attending'
                            : 'Not attending'}
                        </span>
                      </td>

                      <td>{guest.guests}</td>

                      <td>
                        <strong>{guest.travel?.mode || '—'}</strong>

                        {guest.rsvpType === 'family' && (
                          <small className="dashboard-detail">
                            Family · {guest.guests} guests
                          </small>
                        )}

                        {guest.rsvpType === 'family' &&
                          guest.hasChildrenUnderFive && (
                            <small className="dashboard-detail">
                              Children under 5 · Ages:{' '}
                              {guest.childrenUnderFiveAges || 'Not given'}
                            </small>
                          )}
                      </td>

                      <td>
                        {guest.travel?.journeyDate
                          ? new Date(
                              guest.travel.journeyDate
                            ).toLocaleDateString()
                          : '—'}

                        <small className="dashboard-detail">
                          {guest.travel?.originCity ||
                            guest.travel?.boardingLocation ||
                            ''}
                        </small>
                      </td>

                      <td>
                        {guest.travel?.arrivalDate
                          ? new Date(
                              guest.travel.arrivalDate
                            ).toLocaleDateString()
                          : '—'}

                        <small className="dashboard-detail">
                          {guest.travel?.expectedArrivalTime ||
                            'Time not given'}
                        </small>

                        <small className="dashboard-detail">
                          {guest.travel?.arrivalTimeStatus || ''}
                        </small>
                      </td>

                      <td>
                        {guest.accommodation?.required ? 'Required' : 'No'}

                        {guest.accommodation?.required && (
                          <small className="dashboard-detail">
                            {guest.accommodation.rooms || 0} rooms ·{' '}
                            {guest.accommodation.people || 0} people
                          </small>
                        )}
                      </td>

                      <td className="guest-message">
                        {guest.message || '—'}
                      </td>

                      <td>
                        {new Date(
                          guest.createdAt
                        ).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="guest-pagination">
            <span>
              Page {page} of {totalPages}
            </span>

            <div>
              <button
                onClick={() =>
                  setPage((current) => Math.max(1, current - 1))
                }
                disabled={page <= 1 || loading}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              <button
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page >= totalPages || loading}
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </section>

        <footer className="dashboard-footer">
          MANSI & MOHAK · A CELEBRATION OF FOREVER
        </footer>
      </section>
    </main>
  )
}

export default Dashboard
