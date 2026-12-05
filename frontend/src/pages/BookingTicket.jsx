
import { useLocation, useNavigate } from 'react-router-dom';

export default function BookingTicket() {
  const navigate = useNavigate();
  const location = useLocation();

  // Get booking from React Router state or localStorage.
  let savedBooking = null;

  try {
    savedBooking = JSON.parse(
      localStorage.getItem('latestBooking') || 'null'
    );
  } catch (error) {
    console.error('Unable to read saved booking:', error);
  }

  const booking = location.state?.booking || savedBooking;

  // Handle missing booking.
  if (!booking) {
    return (
      <section className="page narrow-page">
        <div className="content-card">
          <h1>Booking Not Found</h1>

          <p>
            We could not find your booking details.
            Please open My Bookings and select an existing ticket.
          </p>

          <button
            className="button primary"
            onClick={() => navigate('/my-bookings')}
          >
            My Bookings
          </button>
        </div>
      </section>
    );
  }

  // Booking reference.
  const reference =
    booking.pnr ||
    booking.bookingId ||
    booking._id ||
    'N/A';

  // Payment information.
  const payment = booking.payment || {};

  const paymentAmount =
    payment.amount ??
    booking.paymentAmount ??
    0;

  const paymentMethod =
    payment.method ||
    booking.paymentMethod ||
    'Demo Payment';

  const paymentStatus =
    payment.status ||
    'Successful';

  // Format journey date safely.
  const formattedDate = booking.journeyDate
    ? new Date(
        `${String(booking.journeyDate).slice(0, 10)}T00:00:00`
      ).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      })
    : 'N/A';

  // Support both new multi-passenger and older single-passenger bookings.
  const passengers =
    Array.isArray(booking.passengers) &&
    booking.passengers.length > 0
      ? booking.passengers
      : [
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

  return (
    <section className="page narrow-page">
      <div className="content-card">

        {/* Confirmation Header */}
        <div className="booking-summary">
          <h1>Booking Confirmed!</h1>

          <p className="muted">
            Your demo railway booking has been successfully saved.
          </p>

          <span>
            Booking Status:{' '}
            <b>
              {booking.bookingStatus ||
                booking.status ||
                'Booked'}
            </b>
          </span>

          <span>
            Booking Reference:{' '}
            <b>{reference}</b>
          </span>

          <span>
            Total Passengers:{' '}
            <b>{passengers.length}</b>
          </span>
        </div>

        {/* Train Details */}
        <h2>Train Details</h2>

        <div className="booking-summary">
          <span>
            Train Number:{' '}
            <b>{booking.trainNumber || 'N/A'}</b>
          </span>

          <span>
            Train Name:{' '}
            <b>{booking.trainName || 'N/A'}</b>
          </span>

          <span>
            From:{' '}
            <b>{booking.from || 'N/A'}</b>
          </span>

          <span>
            To:{' '}
            <b>{booking.to || 'N/A'}</b>
          </span>

          <span>
            Journey Date:{' '}
            <b>{formattedDate}</b>
          </span>

          <span>
            Travel Class:{' '}
            <b>{booking.travelClass || 'N/A'}</b>
          </span>
        </div>

        {/* Passenger Details */}
        <h2>Passenger Details ({passengers.length})</h2>

        {passengers.map((passenger, index) => (
          <div
            className="booking-summary"
            key={passenger._id || index}
          >
            <h3>Passenger {index + 1}</h3>

            <span>
              Name:{' '}
              <b>{passenger.name || 'N/A'}</b>
            </span>

            <span>
              Age:{' '}
              <b>{passenger.age ?? 'N/A'}</b>
            </span>

            <span>
              Gender:{' '}
              <b>{passenger.gender || 'N/A'}</b>
            </span>

            <span>
              Passenger Type:{' '}
              <b>
                {passenger.type
                  ? passenger.type.charAt(0).toUpperCase() +
                    passenger.type.slice(1)
                  : 'N/A'}
              </b>
            </span>
          </div>
        ))}

        {/* Contact Details */}
        <h2>Contact Details</h2>

        <div className="booking-summary">
          <span>
            Mobile Number:{' '}
            <b>{booking.phoneNumber || 'N/A'}</b>
          </span>

          <span>
            Email:{' '}
            <b>
              {booking.userEmail ||
                booking.email ||
                'N/A'}
            </b>
          </span>
        </div>

        {/* Payment Details */}
        <h2>Payment Details</h2>

        <div className="booking-summary">
          <span>
            Payment Method:{' '}
            <b>{paymentMethod}</b>
          </span>

          <span>
            Payment Amount:{' '}
            <b>
              ₹{Number(paymentAmount).toLocaleString('en-IN')}
            </b>
          </span>

          <span>
            Payment Status:{' '}
            <b>{paymentStatus}</b>
          </span>

          <span>
            Transaction ID:{' '}
            <b>
              {payment.transactionId ||
                booking.transactionId ||
                'N/A'}
            </b>
          </span>
        </div>

        {/* Ticket Actions */}
        <div className="button-group">
          <button
            className="button primary"
            type="button"
            onClick={() => window.print()}
          >
            Print Ticket
          </button>

          <button
            className="button secondary"
            type="button"
            onClick={() => navigate('/my-bookings')}
          >
            My Bookings
          </button>

          <button
            className="button secondary"
            type="button"
            onClick={() => navigate('/')}
          >
            Back to Home
          </button>
        </div>
      </div>

      <p className="muted small">
        This is a demo booking confirmation.
        No real railway seat has been reserved,
        no real payment has been processed, and
        this is not an official Indian Railways PNR.
      </p>
    </section>
  );
}
