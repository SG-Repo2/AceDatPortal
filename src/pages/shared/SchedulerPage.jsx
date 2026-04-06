import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { ChevronLeft, ChevronRight, Plus, X, Clock, Users, Video, ExternalLink, RefreshCw } from 'lucide-react';
import { listAllEvents, createEvent as createCalendarEvent, isCalendarConnected } from '../../lib/calendarApi';
import './SchedulerPage.css';

const SESSION_TYPES = [
  'Coaching Session',
  'Document Review',
  'Mock Interview',
  'Quick Check-in',
  'Strategy Session',
];

const HOURS = Array.from({ length: 13 }, (_, i) => i + 8); // 8am to 8pm
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_INDICES = [1, 2, 3, 4, 5, 6, 0]; // ISO weekday order starting Mon

export function SchedulerPage({ mode = 'coach', coachName = 'Coach' }) {
  const { students, session: currentSession } = usePortal();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [availability, setAvailability] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(null);
  const [formData, setFormData] = useState({
    studentId: '',
    type: SESSION_TYPES[0],
    notes: '',
    zoomLink: '',
  });

  // Load availability from localStorage
  useEffect(() => {
    const savedAvailability = JSON.parse(
      localStorage.getItem(`acedat.availability.${coachName}`) || '[]'
    );
    const savedBookings = JSON.parse(localStorage.getItem('acedat.bookings') || '[]');
    setAvailability(savedAvailability);
    setBookings(savedBookings);
  }, [coachName]);

  // Check calendar connection + fetch events for current week
  const fetchCalendarEvents = useCallback(async (weekStartDate) => {
    setSyncing(true);
    try {
      const connected = await isCalendarConnected();
      setCalendarConnected(connected);
      if (!connected) {
        setSyncing(false);
        return;
      }
      const timeMin = new Date(weekStartDate);
      timeMin.setHours(0, 0, 0, 0);
      const timeMax = new Date(weekStartDate);
      timeMax.setDate(timeMax.getDate() + 7);
      timeMax.setHours(23, 59, 59, 999);

      const events = await listAllEvents(timeMin.toISOString(), timeMax.toISOString());
      setCalendarEvents(events || []);
    } catch (err) {
      console.error('[Scheduler] Calendar fetch error:', err);
    } finally {
      setSyncing(false);
    }
  }, []);

  // Save availability to localStorage
  const saveAvailability = useCallback((newAvailability) => {
    setAvailability(newAvailability);
    localStorage.setItem(
      `acedat.availability.${coachName}`,
      JSON.stringify(newAvailability)
    );
  }, [coachName]);

  // Save bookings to localStorage
  const saveBookings = useCallback((newBookings) => {
    setBookings(newBookings);
    localStorage.setItem('acedat.bookings', JSON.stringify(newBookings));
  }, []);

  // Get start of week (Monday)
  const getWeekStart = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  };

  const weekStart = useMemo(() => getWeekStart(currentDate), [currentDate]);

  // Fetch calendar events when week changes
  useEffect(() => {
    fetchCalendarEvents(weekStart);
  }, [weekStart, fetchCalendarEvents]);

  // Get days for the week
  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      days.push(d);
    }
    return days;
  }, [weekStart]);

  // Merge Google Calendar events into the grid
  const getCalendarEventsForSlot = useCallback((date, hour) => {
    const dateStr = date.toISOString().split('T')[0];
    return calendarEvents.filter(e => {
      const eventStart = new Date(e.start);
      const eventDate = eventStart.toISOString().split('T')[0];
      const eventHour = eventStart.getHours();
      return eventDate === dateStr && eventHour === hour;
    });
  }, [calendarEvents]);

  // Check if slot is available
  const isSlotAvailable = useCallback((dayOfWeek, hour) => {
    return availability.some(slot => slot.dayOfWeek === dayOfWeek && slot.hour === hour);
  }, [availability]);

  // Get bookings for a specific slot
  const getBookingsForSlot = useCallback((date, hour) => {
    const dateStr = date.toISOString().split('T')[0];
    return bookings.filter(
      b =>
        b.date.startsWith(dateStr) &&
        b.startHour === hour &&
        b.status !== 'cancelled'
    );
  }, [bookings]);

  // Toggle availability (coach mode only)
  const toggleAvailability = (dayOfWeek, hour) => {
    if (mode !== 'coach') return;

    const isAvailable = isSlotAvailable(dayOfWeek, hour);
    let newAvailability;

    if (isAvailable) {
      newAvailability = availability.filter(
        slot => !(slot.dayOfWeek === dayOfWeek && slot.hour === hour)
      );
    } else {
      newAvailability = [...availability, { dayOfWeek, hour }];
    }

    saveAvailability(newAvailability);
  };

  // Create booking
  const handleCreateBooking = (date, hour) => {
    setShowBookingForm({ date, hour });
  };

  // Submit booking form
  const submitBooking = async () => {
    if (mode === 'coach' && !formData.studentId) return;
    if (!showBookingForm) return;

    const selectedStudent = mode === 'coach'
      ? students.find(s => s.id === formData.studentId)
      : { name: currentSession?.name || 'Student', id: currentSession?.studentId };
    const bookingDate = new Date(showBookingForm.date);
    const dateStr = bookingDate.toISOString().split('T')[0];
    const startHourStr = String(showBookingForm.hour).padStart(2, '0');
    const endHour = showBookingForm.hour + 1;
    const endHourStr = String(endHour).padStart(2, '0');

    // Create local booking record
    const newBooking = {
      id: `booking_${Date.now()}`,
      coachName,
      studentId: selectedStudent?.id || formData.studentId,
      studentName: selectedStudent?.name || 'Student',
      date: `${dateStr}T${startHourStr}:00:00`,
      startHour: showBookingForm.hour,
      duration: 1,
      type: formData.type,
      notes: formData.notes,
      zoomLink: formData.zoomLink || null,
      status: mode === 'coach' ? 'confirmed' : 'pending',
    };

    saveBookings([...bookings, newBooking]);

    // Also create Google Calendar event if connected
    if (calendarConnected && mode === 'coach') {
      try {
        await createCalendarEvent({
          summary: `${selectedStudent?.name || 'Student'} - ${formData.type}`,
          description: formData.notes || `${formData.type} with ${selectedStudent?.name || 'Student'}`,
          startDateTime: `${dateStr}T${startHourStr}:00:00-05:00`,
          endDateTime: `${dateStr}T${endHourStr}:00:00-05:00`,
          zoomLink: formData.zoomLink || '',
          useGoogleMeet: !formData.zoomLink, // Use Meet if no Zoom link provided
        });
        // Refresh calendar events after creation
        fetchCalendarEvents(weekStart);
      } catch (err) {
        console.error('[Scheduler] Failed to create calendar event:', err);
      }
    }

    setShowBookingForm(null);
    setFormData({ studentId: '', type: SESSION_TYPES[0], notes: '', zoomLink: '' });
  };

  // Cancel booking
  const cancelBooking = (bookingId) => {
    const updated = bookings.map(b =>
      b.id === bookingId ? { ...b, status: 'cancelled' } : b
    );
    saveBookings(updated);
  };

  // Get upcoming sessions — merge local bookings + Google Calendar events
  const upcomingSessions = useMemo(() => {
    const now = new Date();

    // Local bookings
    let localSessions = [...bookings]
      .filter(b => b.status !== 'cancelled' && new Date(b.date) >= now);
    if (mode === 'student' && currentSession) {
      localSessions = localSessions.filter(b => b.studentId === currentSession.studentId);
    } else if (mode === 'coach') {
      localSessions = localSessions.filter(b => b.coachName === coachName);
    }

    // Google Calendar events (already filtered to this week, but filter to future only)
    const gcalSessions = calendarEvents
      .filter(e => new Date(e.start) >= now && !e.allDay)
      .map(e => ({
        id: e.id,
        studentName: e.summary,
        date: e.start,
        type: 'Calendar Event',
        notes: '',
        zoomLink: e.zoomLink || null,
        status: 'confirmed',
        source: 'gcal',
        htmlLink: e.htmlLink,
      }));

    // Combine and deduplicate (by matching summary+time)
    const seen = new Set();
    const all = [];
    [...localSessions, ...gcalSessions].forEach(s => {
      const key = `${s.studentName || s.summary}|${new Date(s.date).toISOString().slice(0, 16)}`;
      if (!seen.has(key)) {
        seen.add(key);
        all.push(s);
      }
    });

    return all
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 10);
  }, [bookings, calendarEvents, mode, coachName, currentSession]);

  // Get stats
  const stats = useMemo(() => {
    const today = new Date();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    let relevantBookings = bookings.filter(
      b => b.status !== 'cancelled' && new Date(b.date) >= weekStart && new Date(b.date) < weekEnd
    );

    if (mode === 'coach') {
      relevantBookings = relevantBookings.filter(b => b.coachName === coachName);
    } else if (currentSession) {
      relevantBookings = relevantBookings.filter(b => b.studentId === currentSession.studentId);
    }

    const sessionsThisWeek = relevantBookings.length;
    const availableSlots = availability.length;

    const todayBookings = relevantBookings.filter(b => {
      const bDate = new Date(b.date);
      return (
        bDate.toDateString() === today.toDateString()
      );
    });

    const nextSession = upcomingSessions.length > 0 ? upcomingSessions[0] : null;
    const nextSessionTime = nextSession
      ? Math.ceil((new Date(nextSession.date) - today) / (1000 * 60))
      : null;

    return {
      sessionsThisWeek,
      availableSlots,
      upcomingToday: todayBookings.length,
      nextSessionMinutes: nextSessionTime,
    };
  }, [bookings, availability, weekStart, mode, coachName, currentSession, upcomingSessions]);

  // Navigate weeks
  const goToPreviousWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() - 7);
    setCurrentDate(newDate);
  };

  const goToNextWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + 7);
    setCurrentDate(newDate);
  };

  return (
    <div className="fw-page scheduler-page">
      {/* Header */}
      <div className="scheduler-header">
        <div>
          <h1 className="fw-title">Schedule</h1>
          <p className="fw-subtitle">
            {mode === 'coach' ? `Manage your availability and sessions` : 'View available times and book sessions'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {calendarConnected && (
            <span className="fw-badge fw-badge-done" style={{ fontSize: 11 }}>
              Google Calendar synced
            </span>
          )}
          {!calendarConnected && (
            <span className="fw-badge fw-badge-info" style={{ fontSize: 11 }}>
              Local mode
            </span>
          )}
          <button
            onClick={() => fetchCalendarEvents(weekStart)}
            className="fw-btn fw-btn-ghost fw-btn-sm"
            disabled={syncing}
            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <RefreshCw size={14} className={syncing ? 'spin' : ''} />
            {syncing ? 'Syncing...' : 'Sync'}
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="scheduler-stats-bar">
        <div className="fw-stat-card">
          <div className="fw-stat-value">{stats.sessionsThisWeek}</div>
          <div className="fw-stat-label">Sessions this week</div>
        </div>
        {mode === 'coach' && (
          <div className="fw-stat-card">
            <div className="fw-stat-value">{stats.availableSlots}</div>
            <div className="fw-stat-label">Available slots</div>
          </div>
        )}
        <div className="fw-stat-card">
          <div className="fw-stat-value">{stats.upcomingToday}</div>
          <div className="fw-stat-label">Upcoming today</div>
        </div>
        {stats.nextSessionMinutes !== null && (
          <div className="fw-stat-card">
            <div className="fw-stat-value">
              {stats.nextSessionMinutes < 60
                ? `${stats.nextSessionMinutes}m`
                : `${Math.floor(stats.nextSessionMinutes / 60)}h`}
            </div>
            <div className="fw-stat-label">Next session in</div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="scheduler-main">
        {/* Calendar */}
        <div className="scheduler-calendar-section">
          {/* Week Navigation */}
          <div className="scheduler-week-nav">
            <button
              onClick={goToPreviousWeek}
              className="fw-btn fw-btn-ghost fw-btn-sm"
              aria-label="Previous week"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="scheduler-week-label">
              {weekStart.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })}{' '}
              -{' '}
              {new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000).toLocaleDateString(
                'en-US',
                {
                  month: 'short',
                  day: 'numeric',
                }
              )}
            </div>
            <button
              onClick={goToNextWeek}
              className="fw-btn fw-btn-ghost fw-btn-sm"
              aria-label="Next week"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* Calendar Grid */}
          <div className="scheduler-grid-wrapper">
            <div className="scheduler-grid">
              {/* Header row with days */}
              <div className="scheduler-grid-header">
                <div className="scheduler-time-column"></div>
                {weekDays.map((day, idx) => (
                  <div key={idx} className="scheduler-day-header">
                    <div className="scheduler-day-name">{DAYS[idx]}</div>
                    <div className="scheduler-day-date">
                      {day.toLocaleDateString('en-US', {
                        month: 'numeric',
                        day: 'numeric',
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Time rows */}
              {HOURS.map(hour => (
                <div key={hour} className="scheduler-grid-row">
                  <div className="scheduler-time-label">
                    {hour > 12 ? hour - 12 : hour}
                    {hour >= 12 ? 'pm' : 'am'}
                  </div>
                  {weekDays.map((day, dayIdx) => {
                    const dayOfWeek = day.getDay();
                    const available = isSlotAvailable(dayOfWeek, hour);
                    const dayBookings = getBookingsForSlot(day, hour);
                    const gcalEvts = getCalendarEventsForSlot(day, hour);
                    const hasBooking = dayBookings.length > 0;
                    const hasGcalEvent = gcalEvts.length > 0;
                    const isOccupied = hasBooking || hasGcalEvent;
                    const isClickable = (mode === 'coach' || available) && !isOccupied;

                    const displayEvent = hasGcalEvent ? gcalEvts[0] : (hasBooking ? dayBookings[0] : null);
                    const displayName = hasGcalEvent
                      ? gcalEvts[0].summary
                      : (hasBooking ? dayBookings[0].studentName : '');
                    const displayType = hasGcalEvent
                      ? (gcalEvts[0].zoomLink ? 'Zoom' : 'Event')
                      : (hasBooking ? dayBookings[0].type?.split(' ')[0] : '');

                    return (
                      <div
                        key={`${dayIdx}-${hour}`}
                        className={`scheduler-time-slot ${
                          available && !isOccupied ? 'available' : ''
                        } ${isOccupied ? 'booked' : ''} ${
                          isClickable ? 'clickable' : ''
                        } ${hasGcalEvent ? 'gcal-event' : ''}`}
                        style={{
                          backgroundColor: isOccupied
                            ? (hasGcalEvent ? 'var(--fw-gold)' : 'var(--fw-gold)')
                            : available
                              ? 'var(--fw-green)'
                              : 'transparent',
                          borderColor: isClickable ? 'var(--text-hi)' : 'var(--border)',
                          opacity: isOccupied ? 0.95 : undefined,
                        }}
                        onClick={() => {
                          if (isClickable) {
                            handleCreateBooking(day, hour);
                          }
                        }}
                        onContextMenu={e => {
                          if (mode === 'coach' && !isOccupied) {
                            e.preventDefault();
                            toggleAvailability(dayOfWeek, hour);
                          }
                        }}
                      >
                        {isOccupied && (
                          <div className="scheduler-booking-label">
                            <div className="scheduler-booking-name">
                              {displayName}
                            </div>
                            <div className="scheduler-booking-type">
                              {hasGcalEvent && gcalEvts[0].zoomLink && <Video size={10} style={{ marginRight: 3 }} />}
                              {displayType}
                            </div>
                          </div>
                        )}
                        {mode === 'coach' && !isOccupied && available && (
                          <div className="scheduler-slot-indicator">Available</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Instructions */}
          {mode === 'coach' && (
            <div className="scheduler-instructions">
              <p>
                <strong>Left-click</strong> to book a session • <strong>Right-click</strong> to toggle availability
              </p>
            </div>
          )}
        </div>

        {/* Upcoming Sessions Panel */}
        <div className="scheduler-sidebar">
          <div className="scheduler-sidebar-header">
            <h2 className="fw-subtitle">Upcoming Sessions</h2>
          </div>

          {upcomingSessions.length === 0 ? (
            <div className="scheduler-empty-state">
              <Clock size={32} />
              <p>No upcoming sessions</p>
            </div>
          ) : (
            <div className="scheduler-sessions-list">
              {upcomingSessions.map(booking => (
                <div key={booking.id} className="fw-card scheduler-session-card">
                  <div className="scheduler-session-header">
                    <div>
                      <div className="scheduler-session-name">
                        {booking.studentName}
                      </div>
                      <div className="scheduler-session-time">
                        {new Date(booking.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    {mode === 'coach' && booking.status === 'confirmed' && (
                      <button
                        onClick={() => cancelBooking(booking.id)}
                        className="scheduler-cancel-btn"
                        aria-label="Cancel session"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>

                  <div className="scheduler-session-type">
                    {booking.type}
                  </div>

                  {booking.notes && (
                    <div className="scheduler-session-notes">
                      {booking.notes}
                    </div>
                  )}

                  {booking.zoomLink && (
                    <div className="scheduler-session-zoom">
                      <a
                        href={booking.zoomLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="fw-btn fw-btn-sm fw-btn-ghost"
                        style={{ width: '100%', marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                      >
                        <Video size={14} /> Join Zoom
                      </a>
                    </div>
                  )}
                  {booking.htmlLink && !booking.zoomLink && (
                    <div className="scheduler-session-zoom">
                      <a
                        href={booking.htmlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="fw-btn fw-btn-sm fw-btn-ghost"
                        style={{ width: '100%', marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                      >
                        <ExternalLink size={14} /> View in Calendar
                      </a>
                    </div>
                  )}

                  {booking.status === 'pending' && mode === 'coach' && (
                    <div className="fw-badge fw-badge-info" style={{ marginTop: '8px' }}>
                      Pending approval
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Booking Form Modal */}
      {showBookingForm && (
        <div className="scheduler-modal-overlay" onClick={() => setShowBookingForm(null)}>
          <div
            className="scheduler-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="scheduler-modal-header">
              <h3 className="fw-title">
                {mode === 'coach' ? 'Create Session' : 'Request Session'}
              </h3>
              <button
                onClick={() => setShowBookingForm(null)}
                className="scheduler-modal-close"
                aria-label="Close"
              >
                <X size={24} />
              </button>
            </div>

            <div className="fw-form-group">
              <label className="fw-label">
                {mode === 'coach' ? 'Student' : 'Confirmation'}
              </label>
              {mode === 'coach' ? (
                <select
                  className="fw-input"
                  value={formData.studentId}
                  onChange={e =>
                    setFormData({ ...formData, studentId: e.target.value })
                  }
                >
                  <option value="">Select a student...</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.name || 'Student'}
                    </option>
                  ))}
                </select>
              ) : (
                <p style={{ color: 'var(--text-mid)', fontSize: '14px' }}>
                  Sending request to {coachName}...
                </p>
              )}
            </div>

            <div className="fw-form-group">
              <label className="fw-label">Session Type</label>
              <select
                className="fw-input"
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
              >
                {SESSION_TYPES.map(type => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'coach' && (
              <div className="fw-form-group">
                <label className="fw-label">Zoom Link (optional)</label>
                <input
                  type="url"
                  className="fw-input"
                  value={formData.zoomLink}
                  onChange={e => setFormData({ ...formData, zoomLink: e.target.value })}
                  placeholder="https://us06web.zoom.us/j/..."
                />
                <p style={{ fontSize: 11, color: 'var(--fw-muted)', marginTop: 4 }}>
                  {calendarConnected
                    ? 'Paste your Zoom link, or leave empty for a Google Meet link'
                    : 'Paste your Zoom meeting link here'}
                </p>
              </div>
            )}

            <div className="fw-form-group">
              <label className="fw-label">Notes (optional)</label>
              <textarea
                className="fw-notes-area"
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Add any notes or topics to discuss..."
                rows={3}
              />
            </div>

            <div className="scheduler-modal-footer">
              <button
                onClick={() => setShowBookingForm(null)}
                className="fw-btn fw-btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={submitBooking}
                className="fw-btn fw-btn-gold"
                disabled={mode === 'coach' && !formData.studentId}
              >
                {mode === 'coach' ? 'Create Session' : 'Request Session'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
