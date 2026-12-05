
import {
  useEffect,
  useState,
  useCallback
} from 'react';

import {
  useNavigate,
  useLocation
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

const API_URL =
  'https://railway-booking-backend-n1cx.onrender.com/api';

export default function MyBookings() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [deleting, setDeleting] = useState('');

  const fetchBookings = useCallback(async (isRefresh = false) => {
    if (!user?.email) {
      setBookings([]);
      setLoading(false);
      return;
    }

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      const response = await fetch(
        `${API_URL}/bookings?email=${encodeURIComponent(user.email)}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to load bookings.'
        );
      }

      setBookings(
        Array.isArray(result.bookings)
          ? result.bookings
          : []
      );
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings, location.key]);

  function formatDate(value) {
    if (!value) return 'Not available';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Not available';
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC'
    });
  }

  function formatAmount(amount) {
    if (amount === undefined || amount === null) {
      return 'Not available';
    }

    return `₹${Number(amount).toLocaleString('en-IN')}`;
  }

  function getPassengers(booking) {
    if (
      Array.isArray(booking.passengers) &&
      booking.passengers.length > 0
    ) {
      return booking.passengers;
    }

    return [
      {
        name: booking.passengerName,
        age: booking.passengerAge,
        gender: booking.passengerGender,
        type:
          Number(booking.passengerAge) >= 12
            ? 'adult'
            : 'child'
      }
    ];
  }

  async function deleteBooking(booking) {
    const confirmed = window.confirm(
      `Are you sure you want to delete booking ${booking.pnr || booking._id}?`
    );

    if (!confirmed) return;

    try {
      setDeleting(booking._id);
      setError('');
      setMessage('');

      const response = await fetch(
        `${API_URL}/bookings/${encodeURIComponent(booking._id)}?email=${encodeURIComponent(user.email)}`,
        {
          method: 'DELETE'
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to delete booking.'
        );
      }

      setBookings((previous) =>
        previous.filter(
          (item) => item._id !== booking._id
        )
      );

      try {
        const latest = JSON.parse(
          localStorage.getItem('latestBooking') || 'null'
        );

        if (
          latest?.bookingId === booking._id ||
          latest?._id === booking._id ||
          latest?.pnr === booking.pnr
        ) {
          localStorage.removeItem('latestBooking');
        }
      } catch {
        localStorage.removeItem('latestBooking');
      }

      setMessage('Booking deleted successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting('');
    }
  }

  async function clearAllBookings() {
    if (bookings.length === 0) return;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete all ${bookings.length} bookings? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeleting('all');
      setError('');
      setMessage('');

      const response = await fetch(
        `${API_URL}/bookings?email=${encodeURIComponent(user.email)}`,
        {
          method: 'DELETE'
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to clear bookings.'
        );
      }

      setBookings([]);

      localStorage.removeItem('latestBooking');
      localStorage.removeItem('bookings');

      setMessage(
        `${result.deletedCount} booking(s) deleted successfully.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting('');
    }
  }

  function viewTicket(booking) {
    navigate('/booking-ticket', {
      state: {
        booking: {
          ...booking,
          status: booking.bookingStatus
        }
      }
    });
  }

  if (!user) {
    return (
      <section className="page narrow-page">
        <div className="content-card">
          <h1>Please log in</h1>

          <p>
            Log in to view your booking history.
          </p>

          <button
            className="button primary"
            onClick={() => navigate('/login')}
          >
            Go to Login
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page narrow-page">
      <div className="bookings-header">
        <p className="eyebrow">YOUR JOURNEYS</p>

        <h1>My Bookings</h1>

        <p className="lead">
          View and manage all your demo train bookings.
        </p>

        <p className="muted small">
          Logged in as: <strong>{user.email}</strong>
        </p>

        <button
          className="button secondary"
          onClick={() => fetchBookings(true)}
          disabled={loading || refreshing || deleting !== ''}
        >
          {refreshing ? 'Refreshing...' : 'Refresh Bookings'}
        </button>
      </div>

      {message && (
        <div className="content-card booking-message success-message">
          <p>{message}</p>
        </div>
      )}

      {error && (
        <div className="content-card booking-message error-message">
          <p>{error}</p>

          <button
            className="button secondary"
            onClick={() => fetchBookings()}
          >
            Try Again
          </button>
        </div>
      )}

      {loading ? (
        <div className="content-card">
          <p>Loading your bookings...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="content-card empty-bookings">
          <div className="empty-bookings-icon">
            <span>🚆</span>
          </div>

          <h2>No bookings found</h2>

          <p>
            You haven't made any demo train bookings yet.
            Start planning your journey.
          </p>

          <button
            className="button primary full-width"
            onClick={() => navigate('/book-ticket')}
          >
            Book a Train
          </button>
        </div>
      ) : (
        <>
          <div className="content-card bookings-overview">
            <div className="booking-overview-top">
              <div>
                <p className="eyebrow">BOOKING OVERVIEW</p>
                <h2>{bookings.length} Bookings</h2>
              </div>

              <span className="booking-count">
                {bookings.length}
              </span>
            </div>

            <p className="muted small">
              Your saved booking records from MongoDB.
            </p>

            <button
              className="button secondary full-width"
              onClick={clearAllBookings}
              disabled={deleting !== ''}
            >
              {deleting === 'all'
                ? 'Deleting All Bookings...'
                : 'Delete All Bookings'}
            </button>
          </div>

          <div className="stack-form">
            {bookings.map((booking) => {
              const payment = booking.payment || {};
              const passengers = getPassengers(booking);

              const paymentMethod =
                payment.method ||
                booking.paymentMethod ||
                'Not available';

              const walletTransactionId =
                booking.walletTransactionId ||
                booking.walletTransaction?.transactionId;

              return (
                <article
                  className="content-card booking-card"
                  key={booking._id}
                >
                  <div className="booking-card-header">
                    <div>
                      <p className="eyebrow">TRAIN DETAILS</p>

                      <h2>
                        {booking.trainNumber} — {booking.trainName}
                      </h2>
                    </div>

                    <span className="booking-status">
                      {booking.bookingStatus || 'Demo Confirmed'}
                    </span>
                  </div>

                  <div className="booking-pnr">
                    <span>DEMO PNR</span>

                    <strong>
                      {booking.pnr || 'Not available'}
                    </strong>
                  </div>

                  <div className="booking-summary">
                    <h3>Journey Information</h3>

                    <p>
                      <strong>From:</strong>{' '}
                      {booking.from || 'Not available'}
                    </p>

                    <p>
                      <strong>To:</strong>{' '}
                      {booking.to || 'Not available'}
                    </p>

                    <p>
                      <strong>Journey Date:</strong>{' '}
                      {formatDate(booking.journeyDate)}
                    </p>

                    <p>
                      <strong>Travel Class:</strong>{' '}
                      {booking.travelClass || 'Not available'}
                    </p>
                  </div>

                  <div className="booking-summary">
                    <h3>
                      Passenger Information ({passengers.length})
                    </h3>

                    {passengers.map((passenger, index) => (
                      <div
                        className="passenger-ticket-details"
                        key={passenger._id || index}
                      >
                        <h4>Passenger {index + 1}</h4>

                        <p>
                          <strong>Name:</strong>{' '}
                          {passenger.name || 'Not available'}
                        </p>

                        <p>
                          <strong>Age:</strong>{' '}
                          {passenger.age ?? 'Not available'}
                        </p>

                        <p>
                          <strong>Gender:</strong>{' '}
                          {passenger.gender || 'Not available'}
                        </p>

                        <p>
                          <strong>Passenger Type:</strong>{' '}
                          {passenger.type
                            ? passenger.type.charAt(0).toUpperCase() +
                              passenger.type.slice(1)
                            : 'Not available'}
                        </p>
                      </div>
                    ))}

                    <p>
                      <strong>Total Passengers:</strong>{' '}
                      {passengers.length}
                    </p>

                    <p>
                      <strong>Phone:</strong>{' '}
                      {booking.phoneNumber || 'Not available'}
                    </p>

                    <p>
                      <strong>Email:</strong>{' '}
                      {booking.userEmail ||
                        booking.email ||
                        'Not available'}
                    </p>
                  </div>

                  <div className="booking-summary">
                    <h3>Payment Information</h3>

                    <p>
                      <strong>Payment Method:</strong>{' '}
                      {paymentMethod}
                    </p>

                    <p>
                      <strong>Amount:</strong>{' '}
                      {formatAmount(
                        payment.amount ?? booking.paymentAmount
                      )}
                    </p>

                    <p>
                      <strong>Payment Status:</strong>{' '}
                      {payment.status === 'Paid' ||
                      payment.status === 'Demo Paid'
                        ? 'Demo Payment Successful'
                        : payment.status || 'Not available'}
                    </p>

                    <p>
                      <strong>Transaction ID:</strong>{' '}
                      {payment.transactionId ||
                        booking.transactionId ||
                        'Not available'}
                    </p>

                    {paymentMethod === 'Wallet' && (
                      <>
                        <div className="divider"></div>

                        <h4>Wallet Payment Details</h4>

                        <p>
                          <strong>Wallet Transaction ID:</strong>{' '}
                          {walletTransactionId || 'Not available'}
                        </p>

                        <p>
                          <strong>Remaining Wallet Balance:</strong>{' '}
                          {booking.walletBalance !== undefined &&
                          booking.walletBalance !== null
                            ? formatAmount(booking.walletBalance)
                            : 'Not available'}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="booking-email-status">
                    <strong>Email Confirmation:</strong>

                    <span>
                      {booking.emailSent
                        ? 'Confirmation email sent'
                        : 'Email not confirmed'}
                    </span>
                  </div>

                  <div className="booking-actions">
                    <button
                      className="button primary"
                      onClick={() => viewTicket(booking)}
                      disabled={deleting !== ''}
                    >
                      View Ticket
                    </button>

                    <button
                      className="button secondary"
                      onClick={() => deleteBooking(booking)}
                      disabled={deleting !== ''}
                    >
                      {deleting === booking._id
                        ? 'Deleting...'
                        : 'Delete Booking'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <p className="muted small">
        These are demo booking records stored in MongoDB.
        They are not official Indian Railways reservations,
        valid travel tickets, or official PNRs.
      </p>
    </section>
  );
}
