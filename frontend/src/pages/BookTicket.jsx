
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
  'Saving Booking',
  'Booking Processed'
];

// Get today's local date in YYYY-MM-DD format.
const getToday = () => {
  const now = new Date();

  const localDate = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 10);
};

// Format train information from different API formats.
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

// Extract schedule information.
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

  // Booking workflow states
  const [step, setStep] = useState(-1);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Selected train
  const train = trains.find(
    (item) => item.number === trainNumber
  );

  // Update passenger fields.
  function updatePassenger(field, value) {
    setPassenger((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  // Load train catalog.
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

  // Load selected train route.
  useEffect(() => {
    if (!trainNumber || !train) {
      setRoute({ from: '', to: '' });
      setLoadingRoute(false);
      return;
    }

    let cancelled = false;

    async function fetchRoute() {
      setLoadingRoute(true);

      // Initially use the train catalog route.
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

  // Handle train selection.
  function handleTrainChange(e) {
    setTrainNumber(e.target.value);
    setStep(-1);
    setMessage('');
  }

  // Submit booking.
  async function startBooking(e) {
    e.preventDefault();

    if (busy) return;

    setMessage('');

    // Login validation.
    if (!user?.email) {
      setMessage('Please log in before booking a train.');
      return;
    }

    // Required field validation.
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

    try {
      setBusy(true);
      setStep(0);
      setMessage('Validating your booking details...');

      // Validate passenger age.
      const age = Number(passenger.age);

      if (!Number.isInteger(age) || age < 1 || age > 120) {
        throw new Error(
          'Passenger age must be between 1 and 120.'
        );
      }

      // Validate Indian mobile number.
      const phoneNumber = passenger.phoneNumber.trim();

      if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
        throw new Error(
          'Please enter a valid 10-digit Indian mobile number.'
        );
      }

      // Validate gender.
      if (!['Male', 'Female'].includes(passenger.gender)) {
        throw new Error('Please select a valid gender.');
      }

      // Validate journey date.
      if (journeyDate < getToday()) {
        throw new Error(
          'Journey date cannot be in the past.'
        );
      }

      // Prepare data according to backend controller.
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

        phoneNumber,

        travelClass: passenger.seatClass
      };

      console.log('Booking request:', bookingData);

      setStep(1);
      setMessage(
        'Saving your booking in MongoDB...'
      );

      // Send booking request to Express backend.
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bookingData)
      });

      // Safely parse backend response.
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success || !result.booking) {
        throw new Error(
          result.message || 'Unable to complete your booking.'
        );
      }

      // Backend response fields.
      const savedBooking = result.booking;

      // Normalize the response for the confirmation page.
      const booking = {
        ...savedBooking,

        _id: savedBooking.bookingId,
        bookingId: savedBooking.bookingId,

        pnr: savedBooking.pnr,
        status: savedBooking.status,
        bookingStatus: savedBooking.status,

        userName: bookingData.userName,
        userEmail: bookingData.userEmail,

        passengerName: savedBooking.passengerName,
        passengerAge: savedBooking.passengerAge,
        passengerGender: savedBooking.passengerGender,

        phoneNumber: savedBooking.phoneNumber,
        travelClass: savedBooking.travelClass
      };

      // Save the latest booking locally.
      localStorage.setItem(
        'latestBooking',
        JSON.stringify(booking)
      );

      setStep(2);

      setMessage(
        'Your demo booking has been saved successfully!'
      );

      console.log('Booking successful:', booking);

      // Navigate to booking confirmation.
      navigate('/booking-confirmation', {
        state: { booking }
      });

    } catch (error) {
      console.error('Booking error:', error);

      setStep(-1);

      setMessage(
        error.message || 'Booking failed. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page narrow-page">

      <p className="eyebrow">
        BOOK YOUR JOURNEY
      </p>

      <h1>Railway Ticket Booking</h1>

      <p className="lead">
        Select your train and enter your journey and
        passenger details to complete your demo booking.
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
        ) : (

          <form
            className="stack-form"
            onSubmit={startBooking}
          >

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

                <option value="Male">
                  Male
                </option>

                <option value="Female">
                  Female
                </option>
              </select>
            </label>

            {/* Phone number - required by backend */}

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
                <option value="Sleeper">
                  Sleeper
                </option>

                <option value="AC 3 Tier">
                  AC 3 Tier
                </option>

                <option value="AC 2 Tier">
                  AC 2 Tier
                </option>

                <option value="First Class">
                  First Class
                </option>
              </select>
            </label>

            {/* Submit booking */}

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
              {busy
                ? 'Processing Booking...'
                : loadingRoute
                  ? 'Loading Train Route...'
                  : 'Confirm Demo Booking'}
            </button>

          </form>
        )}

        {/* Booking workflow */}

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

        {/* Validation and error messages */}

        {step === -1 && message && (
          <p className="workflow-message">
            {message}
          </p>
        )}

      </div>

      {/* Demo disclaimer */}

      <p className="muted small">
        This is a demo booking system. Booking details
        are saved in MongoDB and a booking notification
        is created. It does not reserve real railway
        seats, process payments, or generate an official
        Indian Railways PNR.
      </p>

    </section>
  );
}
