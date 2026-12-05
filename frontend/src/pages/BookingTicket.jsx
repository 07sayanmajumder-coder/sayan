
import { useLocation, useNavigate } from 'react-router-dom';

export default function BookingTicket() {
  const navigate = useNavigate();
  const location = useLocation();

  let storedBooking = null;

  try {
    storedBooking = JSON.parse(
      localStorage.getItem('latestBooking') || 'null'
    );
  } catch {
    storedBooking = null;
  }

  const booking = location.state?.booking || storedBooking;
  const payment = booking?.payment || {};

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

  function formatAmount(value) {
    if (value === undefined || value === null) {
      return 'Not available';
    }

    return `₹${Number(value).toLocaleString('en-IN')}`;
  }

  if (!booking) {
    return (
      <section className="page narrow-page">
        <div className="content-card">
          <h1>Ticket Not Found</h1>

          <p>
            We could not find your booking details.
            Please open your booking history and select a ticket.
          </p>

          <button
            className="button primary"
            onClick={() => navigate('/my-bookings')}
          >
            Go to My Bookings
          </button>
        </div>
      </section>
    );
  }

  const bookingReference =
    booking.pnr ||
    booking.bookingId ||
    booking._id ||
    'Not available';

  const bookingStatus =
    booking.bookingStatus ||
    booking.status ||
    'Demo Confirmed';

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

  const paymentMethod =
    payment.method ||
    booking.paymentMethod ||
    'Not available';

  const paymentAmount =
    payment.amount ??
    booking.paymentAmount;

  const paymentStatus =
    payment.status || 'Not available';

  const walletTransactionId =
    booking.walletTransactionId ||
    booking.walletTransaction?.transactionId ||
    null;

  const remainingWalletBalance =
    booking.walletBalance;

  return (
    <section className="page narrow-page">
      <div className="content-card">

        <div className="ticket-header">
          <div className="ticket-success-icon">✓</div>

          <p className="eyebrow">
            BOOKING CONFIRMATION
          </p>

          <h1>Booking Confirmed</h1>

          <p className="lead">
            Your demo booking details are displayed below.
          </p>
        </div>

        <div className="ticket-reference">
          <span>DEMO PNR / BOOKING REFERENCE</span>

          <h2>{bookingReference}</h2>

          <span className="ticket-status">
            {bookingStatus}
          </span>
        </div>

        <div className="booking-summary">
          <h2>Journey Information</h2>

          <p>
            <strong>Train Number:</strong>{' '}
            {booking.trainNumber || 'Not available'}
          </p>

          <p>
            <strong>Train Name:</strong>{' '}
            {booking.trainName || 'Not available'}
          </p>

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

          <p>
            <strong>Booking Created:</strong>{' '}
            {formatDate(booking.createdAt)}
          </p>
        </div>

        <div className="booking-summary">
          <h2>
            Passenger Information ({passengers.length})
          </h2>

          {passengers.map((passenger, index) => (
            <div
              className="passenger-ticket-details"
              key={passenger._id || index}
            >
              <h3>Passenger {index + 1}</h3>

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
            <strong>Phone Number:</strong>{' '}
            {booking.phoneNumber || 'Not available'}
          </p>

          <p>
            <strong>Email:</strong>{' '}
            {booking.userEmail ||
              booking.email ||
              'Not available'}
          </p>

          <p>
            <strong>Email Confirmation:</strong>{' '}
            {booking.emailSent === true ? 'Sent' : 'Not sent'}
          </p>
        </div>

        <div className="booking-summary">
          <h2>Payment Information</h2>

          <p>
            <strong>Payment Method:</strong>{' '}
            {paymentMethod}
          </p>

          <p>
            <strong>Payment Amount:</strong>{' '}
            {formatAmount(paymentAmount)}
          </p>

          <p>
            <strong>Payment Status:</strong>{' '}
            {paymentStatus === 'Paid' ||
            paymentStatus === 'Demo Paid'
              ? 'Demo Payment Successful'
              : paymentStatus}
          </p>

          <p>
            <strong>Transaction ID:</strong>{' '}
            {payment.transactionId ||
              booking.transactionId ||
              'Not available'}
          </p>

          <p>
            <strong>Payment Date:</strong>{' '}
            {formatDate(payment.paidAt)}
          </p>

          {paymentMethod === 'Wallet' && (
            <>
              <div className="divider"></div>

              <h3>Wallet Payment Details</h3>

              <p>
                <strong>Wallet Transaction ID:</strong>{' '}
                {walletTransactionId || 'Not returned by server'}
              </p>

              <p>
                <strong>Remaining Wallet Balance:</strong>{' '}
                {remainingWalletBalance !== undefined &&
                remainingWalletBalance !== null
                  ? formatAmount(remainingWalletBalance)
                  : 'Not available'}
              </p>

              <p className="muted small">
                This wallet payment is part of the demo payment system.
              </p>
            </>
          )}
        </div>

        <div className="ticket-actions">
          <button
            className="button primary full-width"
            onClick={() => window.print()}
          >
            Print Ticket
          </button>

          <button
            className="button secondary full-width"
            onClick={() => navigate('/my-bookings')}
          >
            Back to My Bookings
          </button>

          <button
            className="button secondary full-width"
            onClick={() => navigate('/')}
          >
            Back to Home
          </button>
        </div>
      </div>

      <p className="muted small ticket-disclaimer">
        This is a demo booking document generated by
        Where Is My Train. The PNR and payment transaction
        are simulated. This is not an official Indian Railways
        ticket, valid travel reservation, or payment receipt.
      </p>
    </section>
  );
}
