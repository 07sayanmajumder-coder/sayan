
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  getTrains,
  getTrainSchedule
} from '../data/trains';

import { useAuth } from '../context/AuthContext';

const API_URL = 'https://railway-booking-backend-n1cx.onrender.com/api';

const STEPS = [
  'Validating Details',
  'Processing Demo Payment',
  'Saving Booking',
  'Booking Confirmed'
];

// Illustrative fixed fares for this demo project.
const DEMO_FARES = {
  Sleeper: 350,
  'AC 3 Tier': 750,
  'AC 2 Tier': 1100,
  'First Class': 1600
};

const getToday = () => {
  const now = new Date();
  const localDate = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 10);
};

function formatTrain(item) {
  return {
    number: String(
      item.trainNumber ||
      item.train_number ||
      item.number ||
      ''
    ),
    name:
      item.trainName ||
      item.train_name ||
      item.name ||
      'Unknown Train',
    from:
      item.sourceName ||
      item.source_name ||
      item.from_station_name ||
      item.source ||
      item.from ||
      item.source_code ||
      item.source_station_code ||
      '',
    to:
      item.destinationName ||
      item.destination_name ||
      item.to_station_name ||
      item.destination ||
      item.to ||
      item.destination_code ||
      item.destination_station_code ||
      '',
    original: item
  };
}

function getScheduleData(response) {
  let data = response?.data || response;

  if (data?.data) {
    data = data.data;
  }

  return data;
}

export default function BookTicket() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Train states
  const [trains, setTrains] = useState([]);
  const [loadingTrains, setLoadingTrains] = useState(true);
  const [trainError, setTrainError] = useState('');

  const [trainNumber, setTrainNumber] = useState('');
  const [journeyDate, setJourneyDate] = useState(getToday());

  // Route states
  const [route, setRoute] = useState({
    from: '',
    to: ''
  });

  const [loadingRoute, setLoadingRoute] = useState(false);

  // Passenger states
  const [passenger, setPassenger] = useState({
    name: '',
    age: '',
    gender: '',
    phoneNumber: '',
    seatClass: 'Sleeper'
  });

  // Payment and screen states
  const [screen, setScreen] = useState('details');
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  // Booking workflow
  const [step, setStep] = useState(-1);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const train = trains.find(
    (item) => item.number === trainNumber
  );

  const demoFare = DEMO_FARES[passenger.seatClass] || 350;

  function updatePassenger(field, value) {
    setPassenger((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  // Load train catalog
  useEffect(() => {
    let cancelled = false;

    async function fetchTrains() {
      try {
        setLoadingTrains(true);
        setTrainError('');

        const response = await getTrains();

        const records = Array.isArray(response)
          ? response
          : response?.results ||
            response?.trains ||
            response?.data?.results ||
            response?.data ||
            [];

        if (!Array.isArray(records)) {
          throw new Error('Invalid train catalog response.');
        }

        const formattedTrains = records
          .map(formatTrain)
          .filter((item) => item.number);

        if (!formattedTrains.length) {
          throw new Error(
            'No trains were found in the train catalog.'
          );
        }

        if (!cancelled) {
          setTrains(formattedTrains);
        }
      } catch (error) {
        console.error('Train loading error:', error);

        if (!cancelled) {
          setTrainError(
            error.message || 'Unable to load trains.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingTrains(false);
        }
      }
    }

    fetchTrains();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load selected train route
  useEffect(() => {
    if (!trainNumber || !train) {
      setRoute({ from: '', to: '' });
      setLoadingRoute(false);
      return;
    }

    let cancelled = false;

    async function fetchRoute() {
      setLoadingRoute(true);

      setRoute({
        from: train.from || '',
        to: train.to || ''
      });

      try {
        const response = await getTrainSchedule(trainNumber);

        if (cancelled) return;

        const schedule = getScheduleData(response);

        const stops = Array.isArray(schedule?.stops)
          ? schedule.stops
          : Array.isArray(schedule?.schedule)
            ? schedule.schedule
            : Array.isArray(schedule?.data?.stops)
              ? schedule.data.stops
              : [];

        const firstStop = stops[0] || {};
        const lastStop = stops[stops.length - 1] || {};

        const source =
          schedule?.sourceName ||
          schedule?.source_name ||
          schedule?.source_station_name ||
          schedule?.source ||
          firstStop.stationName ||
          firstStop.station_name ||
          firstStop.name ||
          train.from;

        const destination =
          schedule?.destinationName ||
          schedule?.destination_name ||
          schedule?.destination_station_name ||
          schedule?.destination ||
          lastStop.stationName ||
          lastStop.station_name ||
          lastStop.name ||
          train.to;

        setRoute({
          from: source || 'Not available',
          to: destination || 'Not available'
        });
      } catch (error) {
        console.error('Schedule loading error:', error);

        if (!cancelled) {
          setRoute({
            from: train.from || 'Not available',
            to: train.to || 'Not available'
          });
        }
      } finally {
        if (!cancelled) {
          setLoadingRoute(false);
        }
      }
    }

    fetchRoute();

    return () => {
      cancelled = true;
    };
  }, [trainNumber, train]);

  function handleTrainChange(e) {
    setTrainNumber(e.target.value);
    setStep(-1);
    setMessage('');
  }

  // Validate passenger details and open payment screen.
  function startBooking(e) {
    e.preventDefault();

    if (busy) return;

    setMessage('');

    if (!user?.email) {
      setMessage('Please log in before booking a train.');
      return;
    }

    if (
      !train ||
      !passenger.name.trim() ||
      !passenger.age ||
      !passenger.gender ||
      !passenger.phoneNumber.trim() ||
      !journeyDate
    ) {
      setMessage('Please complete all booking details.');
      return;
    }

    if (loadingRoute) {
      setMessage('Please wait while the train route loads.');
      return;
    }

    if (
      !route.from ||
      !route.to ||
      route.from === 'Not available' ||
      route.to === 'Not available'
    ) {
      setMessage(
        'Train route is unavailable. Please select the train again.'
      );
      return;
    }

    const age = Number(passenger.age);

    if (!Number.isInteger(age) || age < 1 || age > 120) {
      setMessage('Passenger age must be between 1 and 120.');
      return;
    }

    const phoneNumber = passenger.phoneNumber.trim();

    if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
      setMessage(
        'Please enter a valid 10-digit Indian mobile number.'
      );
      return;
    }

    if (!['Male', 'Female'].includes(passenger.gender)) {
      setMessage('Please select a valid gender.');
      return;
    }

    if (journeyDate < getToday()) {
      setMessage('Journey date cannot be in the past.');
      return;
    }

    setStep(-1);
    setMessage('');
    setScreen('payment');
  }

  // Submit only after the user presses the demo payment button.
  async function handleDemoPayment() {
    if (busy) return;

    if (!user?.email) {
      setMessage('Please log in before making a demo booking.');
      return;
    }

    if (!['UPI', 'Card', 'Wallet'].includes(paymentMethod)) {
      setMessage('Please select a valid demo payment method.');
      return;
    }

    try {
      setBusy(true);
      setStep(0);
      setMessage('Validating your booking details...');

      const age = Number(passenger.age);

      const bookingData = {
        userName: user.name || passenger.name.trim(),
        userEmail: user.email.trim().toLowerCase(),

        trainNumber: train.number,
        trainName: train.name,

        from: route.from,
        to: route.to,

        journeyDate,

        passengerName: passenger.name.trim(),
        passengerAge: age,
        passengerGender: passenger.gender,

        phoneNumber: passenger.phoneNumber.trim(),
        travelClass: passenger.seatClass,

        paymentMethod,
        paymentAmount: demoFare
      };

      // Demo payment step
      setStep(1);
      setMessage('Processing your simulated demo payment...');

      // Short visual delay for the demo experience.
      await new Promise((resolve) => setTimeout(resolve, 1200));

      // Booking API call. The backend generates the demo transaction ID.
      setStep(2);
      setMessage('Saving your booking in MongoDB...');

      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bookingData)
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success || !result.booking) {
        throw new Error(
          result.message || 'Unable to complete your demo booking.'
        );
      }

      const savedBooking = result.booking;

      // Normalize data for the confirmation page.
      const booking = {
        ...savedBooking,

        _id: savedBooking.bookingId || savedBooking._id,
        bookingId: savedBooking.bookingId || savedBooking._id,

        pnr: savedBooking.pnr,
        status: savedBooking.status || savedBooking.bookingStatus,
        bookingStatus:
          savedBooking.bookingStatus || savedBooking.status,

        userName: bookingData.userName,
        userEmail: bookingData.userEmail,

        passengerName: savedBooking.passengerName,
        passengerAge: savedBooking.passengerAge,
        passengerGender: savedBooking.passengerGender,

        phoneNumber: savedBooking.phoneNumber,
        travelClass: savedBooking.travelClass,

        payment: savedBooking.payment
      };

      localStorage.setItem(
        'latestBooking',
        JSON.stringify(booking)
      );

      setStep(3);
      setMessage('Demo payment successful. Your booking is confirmed!');

      console.log('Demo booking successful:', booking);

      navigate('/booking-confirmation', {
        state: { booking }
      });
    } catch (error) {
      console.error('Demo payment or booking error:', error);

      setStep(-1);
      setMessage(
        error.message ||
          'Demo payment failed. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  function backToDetails() {
    if (busy) return;

    setScreen('details');
    setStep(-1);
    setMessage('');
  }

  return (
    <section className="page narrow-page">
      <p className="eyebrow">
        BOOK YOUR JOURNEY
      </p>

      <h1>Railway Ticket Booking</h1>

      <p className="lead">
        Select your train, enter passenger details, review
        your journey and complete the demo payment.
      </p>

      <div className="content-card">

        {loadingTrains ? (
          <p>Loading demo trains...</p>
        ) : trainError ? (
          <div className="empty-state">
            <strong>Unable to load trains.</strong>

            <p>{trainError}</p>

            <button
              className="button secondary"
              type="button"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        ) : screen === 'details' ? (

          <form
            className="stack-form"
            onSubmit={startBooking}
          >
            <h2>Passenger and Journey Details</h2>

            {/* Logged-in user */}
            <label>
              Logged-in user

              <input
                className="field"
                value={user?.email || 'Please log in'}
                readOnly
              />
            </label>

            {/* Train selection */}
            <label>
              Select train

              <select
                className="field"
                required
                value={trainNumber}
                onChange={handleTrainChange}
                disabled={busy}
              >
                <option value="">
                  Choose a train
                </option>

                {trains.map((item) => (
                  <option
                    key={item.number}
                    value={item.number}
                  >
                    {item.number} — {item.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Selected train details */}
            {train && (
              <div className="booking-summary">
                <span>
                  Train number: <b>{train.number}</b>
                </span>

                <span>
                  Train name: <b>{train.name}</b>
                </span>

                <span>
                  Route:{' '}
                  <b>
                    {loadingRoute
                      ? 'Loading route...'
                      : `${route.from || 'Not available'} → ${route.to || 'Not available'}`}
                  </b>
                </span>
              </div>
            )}

            {/* Journey date */}
            <label>
              Journey date

              <input
                className="field"
                type="date"
                min={getToday()}
                required
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                disabled={busy}
              />
            </label>

            {/* Passenger name */}
            <label>
              Passenger name

              <input
                className="field"
                type="text"
                placeholder="Enter passenger full name"
                required
                maxLength={100}
                value={passenger.name}
                onChange={(e) =>
                  updatePassenger('name', e.target.value)
                }
                disabled={busy}
              />
            </label>

            {/* Passenger age */}
            <label>
              Passenger age

              <input
                className="field"
                type="number"
                placeholder="Enter age"
                min="1"
                max="120"
                required
                value={passenger.age}
                onChange={(e) =>
                  updatePassenger('age', e.target.value)
                }
                disabled={busy}
              />
            </label>

            {/* Passenger gender */}
            <label>
              Gender

              <select
                className="field"
                required
                value={passenger.gender}
                onChange={(e) =>
                  updatePassenger('gender', e.target.value)
                }
                disabled={busy}
              >
                <option value="">
                  Select gender
                </option>

                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </label>

            {/* Mobile number */}
            <label>
              Mobile number

              <input
                className="field"
                type="tel"
                placeholder="Enter 10-digit mobile number"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                minLength={10}
                required
                value={passenger.phoneNumber}
                onChange={(e) =>
                  updatePassenger(
                    'phoneNumber',
                    e.target.value.replace(/\D/g, '').slice(0, 10)
                  )
                }
                disabled={busy}
              />

              <small className="muted">
                Enter a valid 10-digit Indian mobile number.
              </small>
            </label>

            {/* Seat class */}
            <label>
              Seat class

              <select
                className="field"
                value={passenger.seatClass}
                onChange={(e) =>
                  updatePassenger('seatClass', e.target.value)
                }
                disabled={busy}
              >
                <option value="Sleeper">Sleeper</option>
                <option value="AC 3 Tier">AC 3 Tier</option>
                <option value="AC 2 Tier">AC 2 Tier</option>
                <option value="First Class">First Class</option>
              </select>
            </label>

            <div className="booking-summary">
              <span>
                Illustrative demo fare:{' '}
                <b>₹{demoFare.toLocaleString('en-IN')}</b>
              </span>
              <small className="muted">
                This is a sample project fare, not a live railway fare.
              </small>
            </div>

            <button
              className="button primary full-width"
              type="submit"
              disabled={
                !train ||
                busy ||
                !user?.email ||
                loadingRoute
              }
            >
              {loadingRoute
                ? 'Loading Train Route...'
                : 'Review Booking & Continue to Payment'}
            </button>
          </form>

        ) : (

          <div className="stack-form">
            <h2>Review & Demo Payment</h2>

            <p className="muted">
              Check your journey details before continuing.
            </p>

            {/* Journey review */}
            <div className="booking-summary">
              <h3>Journey Summary</h3>

              <span>
                Train: <b>{train?.number} — {train?.name}</b>
              </span>

              <span>
                From: <b>{route.from}</b>
              </span>

              <span>
                To: <b>{route.to}</b>
              </span>

              <span>
                Journey date: <b>{journeyDate}</b>
              </span>

              <span>
                Class: <b>{passenger.seatClass}</b>
              </span>
            </div>

            {/* Passenger review */}
            <div className="booking-summary">
              <h3>Passenger Details</h3>

              <span>
                Name: <b>{passenger.name}</b>
              </span>

              <span>
                Age: <b>{passenger.age}</b>
              </span>

              <span>
                Gender: <b>{passenger.gender}</b>
              </span>

              <span>
                Mobile: <b>{passenger.phoneNumber}</b>
              </span>
            </div>

            {/* Fare summary */}
            <div className="booking-summary">
              <h3>Fare Summary</h3>

              <span>
                Passenger count: <b>1</b>
              </span>

              <span>
                Demo ticket fare: <b>₹{demoFare}</b>
              </span>

              <span>
                Demo service charge: <b>₹0</b>
              </span>

              <div className="divider"></div>

              <h2>
                Total: ₹{demoFare.toLocaleString('en-IN')}
              </h2>
            </div>

            {/* Payment method */}
            <div className="stack-form">
              <h3>Select Demo Payment Method</h3>

              <label>
                Payment method

                <select
                  className="field"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={busy}
                >
                  <option value="UPI">UPI Demo</option>
                  <option value="Card">Card Demo</option>
                  <option value="Wallet">Wallet Demo</option>
                </select>
              </label>

              <div className="booking-summary">
                <strong>
                  {paymentMethod} Payment
                </strong>

                {paymentMethod === 'UPI' && (
                  <p className="muted">
                    UPI is selected for this simulated payment.
                    No UPI PIN or bank information is required.
                  </p>
                )}

                {paymentMethod === 'Card' && (
                  <p className="muted">
                    Card is selected for this simulated payment.
                    Do not enter real card details.
                  </p>
                )}

                {paymentMethod === 'Wallet' && (
                  <p className="muted">
                    Wallet is selected for this simulated payment.
                    No real wallet account is connected.
                  </p>
                )}
              </div>
            </div>

            <button
              className="button primary full-width"
              type="button"
              onClick={handleDemoPayment}
              disabled={busy}
            >
              {busy
                ? 'Processing Demo Payment...'
                : `Pay ₹${demoFare.toLocaleString('en-IN')} & Confirm Demo Booking`}
            </button>

            <button
              className="button secondary full-width"
              type="button"
              onClick={backToDetails}
              disabled={busy}
            >
              Back to Edit Details
            </button>

            <p className="muted small">
              This is a simulated payment for a portfolio project.
              No real money will be transferred.
            </p>
          </div>
        )}

        {/* Booking and payment workflow */}
        {step >= 0 && (
          <div className="workflow content-card">
            <h2>Booking Workflow</h2>

            <div className="workflow-steps">
              {STEPS.map((label, index) => (
                <div
                  className={`workflow-step ${
                    index < step
                      ? 'complete'
                      : index === step
                        ? 'active'
                        : ''
                  }`}
                  key={label}
                >
                  <span>
                    {index < step ? '✓' : index + 1}
                  </span>

                  {label}
                </div>
              ))}
            </div>

            <p className="workflow-message">
              {message}
            </p>
          </div>
        )}

        {/* Error messages */}
        {step === -1 && message && (
          <p className="workflow-message">
            {message}
          </p>
        )}
      </div>

      <p className="muted small">
        This is a demo booking system. It saves demo booking
        and payment records in MongoDB. It does not reserve
        real railway seats, process real payments, or generate
        an official Indian Railways PNR.
      </p>
    </section>
  );
}
