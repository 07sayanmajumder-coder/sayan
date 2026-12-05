
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  getTrains,
  getTrainSchedule
} from '../data/trains';

import { useAuth } from '../context/AuthContext';

// Local testing: http://localhost:5000/api
const API_URL = 'https://railway-booking-backend-n1cx.onrender.com/api';

const STEPS = [
  'Validating Details',
  'Processing Demo Payment',
  'Saving Booking',
  'Booking Confirmed'
];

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

function getWalletBalance(data) {
  const candidates = [
    data?.balance,
    data?.walletBalance,
    data?.wallet?.balance,
    data?.data?.balance,
    data?.data?.wallet?.balance
  ];

  const value = candidates.find(
    (item) => item !== undefined && item !== null
  );

  return value === undefined ? null : Number(value);
}

function formatMoney(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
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
  const [passengerCounts, setPassengerCounts] = useState({
    adults: 1,
    children: 0
  });

  const [passengers, setPassengers] = useState([
    { name: '', age: '', gender: '', type: 'adult' }
  ]);

  const [passenger, setPassenger] = useState({
    phoneNumber: '',
    seatClass: 'Sleeper'
  });

  // Payment states
  const [screen, setScreen] = useState('details');
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  // Wallet states
  const [walletBalance, setWalletBalance] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState('');
  const [walletMessage, setWalletMessage] = useState('');

  const [topUpAmount, setTopUpAmount] = useState('500');
  const [topUpBusy, setTopUpBusy] = useState(false);

  // Demo card fields. These are never sent to the backend.
  const [cardholderName, setCardholderName] = useState('');
  const [demoCardLastFour, setDemoCardLastFour] = useState('');

  // Booking workflow
  const [step, setStep] = useState(-1);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const train = trains.find(
    (item) => item.number === trainNumber
  );

  const totalPassengers =
    passengerCounts.adults + passengerCounts.children;

  const demoFarePerPassenger =
    DEMO_FARES[passenger.seatClass] || 350;

  const totalDemoFare =
    demoFarePerPassenger * totalPassengers;

  // Fetch wallet balance
  async function fetchWalletBalance() {
    if (!user?.email) {
      setWalletBalance(null);
      return;
    }

    try {
      setWalletLoading(true);
      setWalletError('');

      const response = await fetch(
        `${API_URL}/wallet?email=${encodeURIComponent(
          user.email.trim().toLowerCase()
        )}`
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || 'Unable to load wallet balance.'
        );
      }

      const balance = getWalletBalance(result);

      if (balance === null || !Number.isFinite(balance)) {
        throw new Error(
          'Wallet balance was not returned by the server.'
        );
      }

      setWalletBalance(balance);
    } catch (error) {
      console.error('Wallet loading error:', error);
      setWalletError(error.message);
    } finally {
      setWalletLoading(false);
    }
  }

  useEffect(() => {
    fetchWalletBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);

  function updatePassenger(field, value) {
    setPassenger((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  function updatePassengerDetail(index, field, value) {
    setPassengers((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );
  }

  function changePassengerCount(type, change) {
    const key = type === 'adult' ? 'adults' : 'children';
    const nextValue = passengerCounts[key] + change;
    const nextTotal = totalPassengers + change;

    if (nextTotal > 4 || nextTotal < 1) return;
    if (type === 'adult' && nextValue < 1) return;
    if (nextValue < 0) return;

    setPassengerCounts((current) => ({
      ...current,
      [key]: nextValue
    }));

    setPassengers((currentPassengers) => {
      if (change > 0) {
        return [
          ...currentPassengers,
          { name: '', age: '', gender: '', type }
        ];
      }

      let removeIndex = -1;

      for (
        let i = currentPassengers.length - 1;
        i >= 0;
        i -= 1
      ) {
        if (currentPassengers[i].type === type) {
          removeIndex = i;
          break;
        }
      }

      return currentPassengers.filter(
        (_, index) => index !== removeIndex
      );
    });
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

  // Add demo money to wallet through the existing UPI top-up endpoint.
  async function handleWalletTopUp() {
    if (topUpBusy || busy) return;

    if (!user?.email) {
      setWalletMessage('Please log in before adding demo money.');
      return;
    }

    const amount = Number(topUpAmount);

    if (
      !Number.isFinite(amount) ||
      amount < 10 ||
      amount > 50000 ||
      !Number.isInteger(amount * 100)
    ) {
      setWalletMessage(
        'Enter a valid top-up amount between ₹10 and ₹50,000.'
      );
      return;
    }

    try {
      setTopUpBusy(true);
      setWalletMessage('Processing your simulated UPI top-up...');

      const response = await fetch(
        `${API_URL}/wallet/add-money`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: user.email.trim().toLowerCase(),
            amount,
            paymentMethod: 'UPI'
          })
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to add demo money.'
        );
      }

      const newBalance = getWalletBalance(result);

      if (newBalance !== null && Number.isFinite(newBalance)) {
        setWalletBalance(newBalance);
      } else {
        await fetchWalletBalance();
      }

      setWalletMessage(
        result.message ||
          'Demo wallet top-up completed successfully.'
      );
    } catch (error) {
      console.error('Wallet top-up error:', error);
      setWalletMessage(error.message);
    } finally {
      setTopUpBusy(false);
    }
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
      !passenger.phoneNumber.trim() ||
      !journeyDate ||
      passengers.length !== totalPassengers ||
      totalPassengers < 1 ||
      totalPassengers > 4
    ) {
      setMessage(
        'Please complete all booking details. You can select up to 4 passengers.'
      );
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

    for (let index = 0; index < passengers.length; index += 1) {
      const item = passengers[index];
      const age = Number(item.age);

      if (!item.name.trim() || !item.age || !item.gender) {
        setMessage(
          `Please complete all details for Passenger ${index + 1}.`
        );
        return;
      }

      if (!Number.isInteger(age) || age < 1 || age > 120) {
        setMessage(
          `Enter a valid age for Passenger ${index + 1} (1–120).`
        );
        return;
      }

      if (item.type === 'adult' && age < 12) {
        setMessage(
          `Passenger ${index + 1} is selected as an adult. Adult age must be 12 or above.`
        );
        return;
      }

      if (item.type === 'child' && age >= 12) {
        setMessage(
          `Passenger ${index + 1} is selected as a child. Child age must be below 12.`
        );
        return;
      }

      if (!['Male', 'Female'].includes(item.gender)) {
        setMessage(
          `Please select a valid gender for Passenger ${index + 1}.`
        );
        return;
      }
    }

    const phoneNumber = passenger.phoneNumber.trim();

    if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
      setMessage(
        'Please enter a valid 10-digit Indian mobile number.'
      );
      return;
    }

    if (journeyDate < getToday()) {
      setMessage('Journey date cannot be in the past.');
      return;
    }

    setStep(-1);
    setMessage('');
    setWalletMessage('');
    setScreen('payment');

    // Refresh the wallet when entering payment.
    fetchWalletBalance();
  }

  // Submit after the user presses the demo payment button.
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

    if (
      paymentMethod === 'Card' &&
      (!cardholderName.trim() || !/^\d{4}$/.test(demoCardLastFour))
    ) {
      setMessage(
        'Enter a demo cardholder name and a four-digit demo card reference.'
      );
      return;
    }

    if (
      paymentMethod === 'Wallet' &&
      walletBalance !== null &&
      walletBalance < totalDemoFare
    ) {
      setMessage(
        `Insufficient wallet balance. Your balance is ${formatMoney(walletBalance)}. Please add demo money first.`
      );
      return;
    }

    try {
      setBusy(true);
      setStep(0);
      setMessage('Validating your booking details...');

      const primaryPassenger = passengers[0];

      const bookingData = {
        userName: user.name || primaryPassenger.name.trim(),
        userEmail: user.email.trim().toLowerCase(),

        trainNumber: train.number,
        trainName: train.name,

        from: route.from,
        to: route.to,

        journeyDate,

        passengerName: primaryPassenger.name.trim(),
        passengerAge: Number(primaryPassenger.age),
        passengerGender: primaryPassenger.gender,

        passengerCount: totalPassengers,

        passengers: passengers.map((item) => ({
          name: item.name.trim(),
          age: Number(item.age),
          gender: item.gender,
          type: item.type
        })),

        phoneNumber: passenger.phoneNumber.trim(),
        travelClass: passenger.seatClass,

        paymentMethod,
        paymentAmount: totalDemoFare
      };

      // Demo payment step
      setStep(1);
      setMessage('Processing your simulated demo payment...');

      await new Promise((resolve) => setTimeout(resolve, 1200));

      // Booking API call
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
        if (paymentMethod === 'Wallet') {
          await fetchWalletBalance();
        }

        throw new Error(
          result.message || 'Unable to complete your demo booking.'
        );
      }

      const savedBooking = result.booking;

      // Normalize data for confirmation page.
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

        passengerCount:
          savedBooking.passengerCount ||
          bookingData.passengerCount,

        passengers:
          savedBooking.passengers ||
          bookingData.passengers,

        phoneNumber: savedBooking.phoneNumber,
        travelClass: savedBooking.travelClass,

        payment: savedBooking.payment,

        // Wallet information for confirmation display.
        walletBalance: result.walletBalance,
        walletTransactionId: result.walletTransactionId
      };

      // Update displayed wallet balance after successful booking.
      if (
        paymentMethod === 'Wallet' &&
        result.walletBalance !== undefined
      ) {
        setWalletBalance(Number(result.walletBalance));
      }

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
    setWalletMessage('');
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

            <label>
              Logged-in user

              <input
                className="field"
                value={user?.email || 'Please log in'}
                readOnly
              />
            </label>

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

            {/* Passenger count */}
            <div className="booking-summary">
              <h3>Select Passengers</h3>

              <p className="muted small">
                Select adults and children separately. Maximum 4 passengers.
              </p>

              <div className="passenger-count-row">
                <div>
                  <strong>Adults</strong>
                  <small className="muted">
                    Age 12 years and above
                  </small>
                </div>

                <div className="passenger-counter">
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => changePassengerCount('adult', -1)}
                    disabled={busy || passengerCounts.adults <= 1}
                    aria-label="Remove adult"
                  >
                    −
                  </button>

                  <strong>{passengerCounts.adults}</strong>

                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => changePassengerCount('adult', 1)}
                    disabled={busy || totalPassengers >= 4}
                    aria-label="Add adult"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="passenger-count-row">
                <div>
                  <strong>Children</strong>
                  <small className="muted">
                    Below 12 years
                  </small>
                </div>

                <div className="passenger-counter">
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => changePassengerCount('child', -1)}
                    disabled={busy || passengerCounts.children <= 0}
                    aria-label="Remove child"
                  >
                    −
                  </button>

                  <strong>{passengerCounts.children}</strong>

                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => changePassengerCount('child', 1)}
                    disabled={busy || totalPassengers >= 4}
                    aria-label="Add child"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="divider"></div>

              <strong>Total passengers: {totalPassengers}/4</strong>

              {totalPassengers === 4 ? (
                <p className="muted small">
                  Maximum passenger limit reached.
                </p>
              ) : (
                <p className="muted small">
                  {4 - totalPassengers} passenger slot(s) available.
                </p>
              )}
            </div>

            {/* Passenger details */}
            {passengers.map((item, index) => (
              <div
                className="booking-summary"
                key={`${item.type}-${index}`}
              >
                <h3>
                  Passenger {index + 1} — {item.type === 'adult' ? 'Adult' : 'Child'}
                </h3>

                <label>
                  Full name

                  <input
                    className="field"
                    type="text"
                    placeholder="Enter passenger full name"
                    required
                    maxLength={100}
                    value={item.name}
                    onChange={(e) =>
                      updatePassengerDetail(index, 'name', e.target.value)
                    }
                    disabled={busy}
                  />
                </label>

                <label>
                  Age

                  <input
                    className="field"
                    type="number"
                    placeholder={
                      item.type === 'adult'
                        ? '12–120 years'
                        : '1–11 years'
                    }
                    min={item.type === 'adult' ? '12' : '1'}
                    max={item.type === 'adult' ? '120' : '11'}
                    required
                    value={item.age}
                    onChange={(e) =>
                      updatePassengerDetail(index, 'age', e.target.value)
                    }
                    disabled={busy}
                  />
                </label>

                <label>
                  Gender

                  <select
                    className="field"
                    required
                    value={item.gender}
                    onChange={(e) =>
                      updatePassengerDetail(index, 'gender', e.target.value)
                    }
                    disabled={busy}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </label>
              </div>
            ))}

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
                <b>
                  ₹{demoFarePerPassenger.toLocaleString('en-IN')} per passenger
                </b>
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
              <h3>Passenger Details ({totalPassengers})</h3>

              {passengers.map((item, index) => (
                <div key={`review-${index}`}>
                  <strong>
                    Passenger {index + 1} ({item.type === 'adult' ? 'Adult' : 'Child'})
                  </strong>

                  <span>Name: <b>{item.name}</b></span>
                  <span>Age: <b>{item.age}</b></span>
                  <span>Gender: <b>{item.gender}</b></span>
                </div>
              ))}

              <span>
                Contact mobile: <b>{passenger.phoneNumber}</b>
              </span>
            </div>

            {/* Fare summary */}
            <div className="booking-summary">
              <h3>Fare Summary</h3>

              <span>
                Passenger count: <b>{totalPassengers}</b>
              </span>

              <span>
                Demo fare per passenger:{' '}
                <b>
                  ₹{demoFarePerPassenger.toLocaleString('en-IN')}
                </b>
              </span>

              <span>
                Demo service charge: <b>₹0</b>
              </span>

              <div className="divider"></div>

              <h2>
                Total: ₹{totalDemoFare.toLocaleString('en-IN')}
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
                  onChange={(e) => {
                    setPaymentMethod(e.target.value);
                    setMessage('');
                    setWalletMessage('');
                  }}
                  disabled={busy}
                >
                  <option value="UPI">UPI Demo</option>
                  <option value="Card">Card Demo</option>
                  <option value="Wallet">Wallet Demo</option>
                </select>
              </label>

              {/* UPI payment section */}
              {paymentMethod === 'UPI' && (
                <div className="booking-summary">
                  <h3>UPI Demo Payment</h3>

                  <p className="muted">
                    This is a simulated UPI payment. No bank account,
                    UPI PIN, or real payment application is connected.
                  </p>

                  <div
                    style={{
                      width: '190px',
                      height: '190px',
                      margin: '12px auto',
                      border: '8px solid white',
                      borderRadius: '8px',
                      backgroundColor: '#f3f3f3',
                      backgroundImage:
                        'repeating-conic-gradient(#222 0% 25%, #fff 0% 50%)',
                      backgroundSize: '18px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative'
                    }}
                    aria-label="Illustrative demo QR placeholder, not scannable"
                  >
                    <div
                      style={{
                        background: 'white',
                        color: '#222',
                        padding: '8px',
                        fontWeight: 'bold',
                        fontSize: '12px',
                        textAlign: 'center'
                      }}
                    >
                      DEMO QR
                      <br />
                      NOT SCANNABLE
                    </div>
                  </div>

                  <p className="muted small">
                    Illustrative QR placeholder only. It cannot be
                    scanned and does not initiate a payment.
                  </p>

                  <strong>
                    Demo amount: {formatMoney(totalDemoFare)}
                  </strong>
                </div>
              )}

              {/* Card payment section */}
              {paymentMethod === 'Card' && (
                <div className="booking-summary">
                  <h3>Demo Card Details</h3>

                  <p className="muted">
                    Use fictional details only. This form does not
                    connect to a bank or payment gateway.
                  </p>

                  <label>
                    Demo cardholder name

                    <input
                      className="field"
                      type="text"
                      placeholder="Enter demo cardholder name"
                      maxLength={80}
                      value={cardholderName}
                      onChange={(e) =>
                        setCardholderName(e.target.value)
                      }
                      disabled={busy}
                    />
                  </label>

                  <label>
                    Demo card reference (last 4 digits)

                    <input
                      className="field"
                      type="text"
                      inputMode="numeric"
                      placeholder="Example: 4242"
                      maxLength={4}
                      value={demoCardLastFour}
                      onChange={(e) =>
                        setDemoCardLastFour(
                          e.target.value.replace(/\D/g, '').slice(0, 4)
                        )
                      }
                      disabled={busy}
                    />
                  </label>

                  <p className="muted small">
                    Do not enter a real card number, expiry date, or CVV.
                    These demo fields are not sent to the backend.
                  </p>

                  <strong>
                    Demo amount: {formatMoney(totalDemoFare)}
                  </strong>
                </div>
              )}

              {/* Wallet payment section */}
              {paymentMethod === 'Wallet' && (
                <div className="booking-summary">
                  <h3>My Demo Wallet</h3>

                  <div
                    style={{
                      padding: '18px',
                      borderRadius: '12px',
                      background: 'rgba(40, 150, 100, 0.10)',
                      textAlign: 'center',
                      marginBottom: '14px'
                    }}
                  >
                    <p className="muted small">
                      Available wallet balance
                    </p>

                    <h2 style={{ margin: '8px 0' }}>
                      {walletLoading
                        ? 'Loading...'
                        : walletBalance === null
                          ? 'Unavailable'
                          : formatMoney(walletBalance)}
                    </h2>

                    <button
                      className="button secondary"
                      type="button"
                      onClick={fetchWalletBalance}
                      disabled={walletLoading || busy}
                    >
                      Refresh Balance
                    </button>
                  </div>

                  <p>
                    Booking amount:{' '}
                    <strong>{formatMoney(totalDemoFare)}</strong>
                  </p>

                  <p>
                    Remaining after booking:{' '}
                    <strong>
                      {walletBalance === null
                        ? 'Check balance'
                        : formatMoney(
                            Math.max(0, walletBalance - totalDemoFare)
                          )}
                    </strong>
                  </p>

                  {walletBalance !== null &&
                    walletBalance < totalDemoFare && (
                      <p style={{ color: '#d97706' }}>
                        Your wallet balance is insufficient.
                        Please add demo money below.
                      </p>
                    )}

                  {walletError && (
                    <p role="alert">
                      {walletError}
                    </p>
                  )}

                  <div className="divider"></div>

                  <h3>Add Demo Money Using UPI</h3>

                  <p className="muted small">
                    Add between ₹10 and ₹50,000 to your demo wallet.
                    This top-up is simulated and does not transfer real money.
                  </p>

                  <div
                    style={{
                      border: '1px dashed currentColor',
                      borderRadius: '10px',
                      padding: '14px',
                      textAlign: 'center',
                      marginBottom: '12px'
                    }}
                  >
                    <strong>UPI TOP-UP DEMO</strong>

                    <p className="muted small">
                      Demo UPI QR placeholder — not scannable.
                    </p>

                    <span style={{ fontSize: '30px' }}>
                      ▦
                    </span>
                  </div>

                  <label>
                    Top-up amount (₹)

                    <input
                      className="field"
                      type="number"
                      min="10"
                      max="50000"
                      step="1"
                      value={topUpAmount}
                      onChange={(e) => setTopUpAmount(e.target.value)}
                      disabled={topUpBusy || busy}
                    />
                  </label>

                  <button
                    className="button secondary full-width"
                    type="button"
                    onClick={handleWalletTopUp}
                    disabled={topUpBusy || busy}
                  >
                    {topUpBusy
                      ? 'Adding Demo Money...'
                      : `Add ${formatMoney(Number(topUpAmount))} to Wallet`}
                  </button>

                  {walletMessage && (
                    <p
                      className="workflow-message"
                      role="status"
                    >
                      {walletMessage}
                    </p>
                  )}

                  <p className="muted small">
                    The wallet balance is checked again by the backend
                    when you confirm your booking.
                  </p>
                </div>
              )}
            </div>

            {message && (
              <p className="workflow-message" role="alert">
                {message}
              </p>
            )}

            <button
              className="button primary full-width"
              type="button"
              onClick={handleDemoPayment}
              disabled={
                busy ||
                topUpBusy ||
                (paymentMethod === 'Wallet' &&
                  (walletLoading || walletBalance === null))
              }
            >
              {busy
                ? 'Processing Demo Payment...'
                : `Pay ${formatMoney(totalDemoFare)} & Confirm Demo Booking`}
            </button>

            <button
              className="button secondary full-width"
              type="button"
              onClick={backToDetails}
              disabled={busy || topUpBusy}
            >
              Back to Edit Details
            </button>

            <p className="muted small">
              This is a simulated payment for a portfolio project.
              No real money will be transferred.
            </p>
          </div>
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

        {step === -1 && message && screen === 'details' && (
          <p className="workflow-message" role="alert">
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
