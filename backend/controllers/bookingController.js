
import Booking from "../models/Booking.js";
import Notification from "../models/Notification.js";
import Wallet from "../models/Wallet.js";
import WalletTransaction from "../models/WalletTransaction.js";
import mongoose from "mongoose";
import crypto from "crypto";
import sendBookingConfirmation from "../services/emailService.js";

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isValidPhone = (phone) =>
  /^[6-9]\d{9}$/.test(phone);

const generateTransactionId = (prefix) =>
  `${prefix}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

// Attempt to restore a wallet debit if booking creation fails.
const refundWalletDebit = async ({
  email,
  amount,
  transactionId
}) => {
  try {
    await Wallet.updateOne(
      { userEmail: email },
      { $inc: { balance: amount } }
    );

    await WalletTransaction.deleteOne({
      transactionId
    });

    console.log("Demo wallet refund completed:", transactionId);
  } catch (error) {
    console.error(
      "IMPORTANT: Wallet refund failed. Manual review required:",
      error.message
    );
  }
};

// Delete one booking belonging to the supplied email
export const deleteBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const email = String(req.query.email || "").trim().toLowerCase();

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID."
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "A valid email is required."
      });
    }

    const deletedBooking = await Booking.findOneAndDelete({
      _id: id,
      userEmail: email
    });

    if (!deletedBooking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking deleted successfully."
    });
  } catch (error) {
    next(error);
  }
};

// Delete all bookings belonging to the supplied email
export const deleteAllBookings = async (req, res, next) => {
  try {
    const email = String(req.query.email || "").trim().toLowerCase();

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "A valid email is required."
      });
    }

    const result = await Booking.deleteMany({
      userEmail: email
    });

    return res.status(200).json({
      success: true,
      message: `${result.deletedCount} booking(s) deleted successfully.`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    next(error);
  }
};

// Create a booking after simulated payment
export const createBooking = async (req, res, next) => {
  let walletDebit = null;

  try {
    const {
      userName,
      userEmail,
      trainNumber,
      trainName,
      from,
      to,
      journeyDate,
      passengerName,
      passengerAge,
      passengerGender,
      passengerCount,
      passengers: requestedPassengers,
      phoneNumber,
      travelClass,
      paymentMethod,
      paymentAmount
    } = req.body;

    // Validate required booking and payment fields
    const requiredFields = [
      userName,
      userEmail,
      trainNumber,
      trainName,
      from,
      to,
      phoneNumber,
      travelClass
    ];

    if (
      requiredFields.some(
        (value) => typeof value !== "string" || !value.trim()
      ) ||
      !journeyDate ||
      !paymentMethod ||
      paymentAmount === undefined ||
      paymentAmount === null ||
      paymentAmount === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all booking and payment details."
      });
    }

    // Validate email
    const email = userEmail.trim().toLowerCase();

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    // Validate mobile number
    const mobile = phoneNumber.trim();

    if (!isValidPhone(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit Indian mobile number."
      });
    }

    // Support both new passengers array and old single-passenger requests
    let passengerInput;

    if (Array.isArray(requestedPassengers)) {
      passengerInput = requestedPassengers;
    } else {
      passengerInput = [
        {
          name: passengerName,
          age: passengerAge,
          gender: passengerGender
        }
      ];
    }

    // Validate passenger count
    if (
      passengerInput.length < 1 ||
      passengerInput.length > 4
    ) {
      return res.status(400).json({
        success: false,
        message: "You can book tickets for a minimum of 1 and maximum of 4 passengers."
      });
    }

    if (
      passengerCount !== undefined &&
      Number(passengerCount) !== passengerInput.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Passenger count does not match the passenger details."
      });
    }

    // Validate and normalize every passenger
    const normalizedPassengers = [];

    for (let index = 0; index < passengerInput.length; index++) {
      const passenger = passengerInput[index];

      if (!passenger || typeof passenger !== "object") {
        return res.status(400).json({
          success: false,
          message: `Invalid details for passenger ${index + 1}.`
        });
      }

      const name =
        typeof passenger.name === "string"
          ? passenger.name.trim()
          : "";

      const age = Number(passenger.age);

      const gender =
        typeof passenger.gender === "string"
          ? passenger.gender.trim()
          : "";

      if (!name) {
        return res.status(400).json({
          success: false,
          message: `Please enter the name of passenger ${index + 1}.`
        });
      }

      if (!Number.isInteger(age) || age < 1 || age > 120) {
        return res.status(400).json({
          success: false,
          message: `Passenger ${index + 1} age must be between 1 and 120.`
        });
      }

      if (!["Male", "Female"].includes(gender)) {
        return res.status(400).json({
          success: false,
          message: `Please select a valid gender for passenger ${index + 1}.`
        });
      }

      // Adult: age 12 or above; Child: age 1 to 11
      const expectedType = age >= 12 ? "adult" : "child";

      const type = passenger.type
        ? String(passenger.type).trim().toLowerCase()
        : expectedType;

      if (!["adult", "child"].includes(type)) {
        return res.status(400).json({
          success: false,
          message: `Invalid passenger category for passenger ${index + 1}.`
        });
      }

      if (type !== expectedType) {
        return res.status(400).json({
          success: false,
          message: `Passenger ${index + 1} category does not match their age.`
        });
      }

      normalizedPassengers.push({
        name,
        age,
        gender,
        type
      });
    }

    // Require at least one adult
    const adultCount = normalizedPassengers.filter(
      (passenger) => passenger.type === "adult"
    ).length;

    if (adultCount < 1) {
      return res.status(400).json({
        success: false,
        message: "At least one adult passenger is required."
      });
    }

    const firstPassenger = normalizedPassengers[0];

    // Validate payment method
    const allowedPaymentMethods = ["UPI", "Card", "Wallet"];

    if (!allowedPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid demo payment method."
      });
    }

    // Validate and normalize payment amount
    const rawAmount = Number(paymentAmount);

    if (
      !Number.isFinite(rawAmount) ||
      rawAmount <= 0 ||
      rawAmount > 1000000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid demo payment amount."
      });
    }

    const amount = Number(rawAmount.toFixed(2));

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid payment amount."
      });
    }

    // Validate journey date
    if (
      typeof journeyDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(journeyDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid journey date."
      });
    }

    const date = new Date(`${journeyDate}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== journeyDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid journey date."
      });
    }

    const today = new Date().toISOString().slice(0, 10);

    if (journeyDate < today) {
      return res.status(400).json({
        success: false,
        message: "Journey date cannot be in the past."
      });
    }

    // Wallet payment: atomically check and deduct the available balance.
    if (paymentMethod === "Wallet") {
      const wallet = await Wallet.findOneAndUpdate(
        {
          userEmail: email,
          status: "Active",
          balance: { $gte: amount }
        },
        {
          $inc: { balance: -amount }
        },
        {
          new: true
        }
      );

      if (!wallet) {
        const existingWallet = await Wallet.findOne({
          userEmail: email
        });

        return res.status(400).json({
          success: false,
          message: existingWallet
            ? `Insufficient wallet balance. Available balance: ₹${existingWallet.balance}.`
            : "Wallet not found. Please add demo money first.",
          walletBalance: existingWallet?.balance ?? 0
        });
      }

      const balanceAfter = Number(wallet.balance.toFixed(2));
      const balanceBefore = Number(
        (balanceAfter + amount).toFixed(2)
      );

      const walletTransactionId = generateTransactionId(
        "WALLET-DEBIT"
      );

      try {
        await WalletTransaction.create({
          userEmail: email,
          transactionId: walletTransactionId,
          type: "Debit",
          source: "Wallet",
          amount,
          balanceBefore,
          balanceAfter,
          description: "Demo train ticket booking payment",
          status: "Completed"
        });

        walletDebit = {
          transactionId: walletTransactionId,
          balanceAfter
        };
      } catch (transactionError) {
        // Restore the balance if the debit history cannot be recorded.
        await Wallet.updateOne(
          { userEmail: email },
          { $inc: { balance: amount } }
        );

        throw transactionError;
      }
    }

    /*
      DEMO PAYMENT SIMULATION

      No bank or real payment gateway is contacted.
      Wallet payments are deducted from the demo wallet.
      UPI and Card payments are simulated.
    */

    const transactionId = generateTransactionId(
      `DEMO-${paymentMethod.toUpperCase()}`
    );

    const payment = {
      method: paymentMethod,
      transactionId,
      amount,
      status: "Paid",
      paidAt: new Date()
    };

    // Save booking with all passenger details
    let booking;

    try {
      booking = await Booking.create({
        userName: userName.trim(),
        userEmail: email,

        trainNumber: trainNumber.trim(),
        trainName: trainName.trim(),
        from: from.trim(),
        to: to.trim(),
        journeyDate: date,

        // Legacy first-passenger fields
        passengerName: firstPassenger.name,
        passengerAge: firstPassenger.age,
        passengerGender: firstPassenger.gender,

        // Multiple-passenger fields
        passengerCount: normalizedPassengers.length,
        passengers: normalizedPassengers,

        phoneNumber: mobile,
        travelClass: travelClass.trim(),

        payment,
        bookingStatus: "Demo Confirmed",
        emailSent: false
      });
    } catch (bookingError) {
      // Restore wallet balance if booking creation fails.
      if (walletDebit) {
        await refundWalletDebit({
          email,
          amount,
          transactionId: walletDebit.transactionId
        });

        walletDebit = null;
      }

      throw bookingError;
    }

    console.log("Demo payment completed:", transactionId);
    console.log("Booking saved:", booking._id);
    console.log("Passenger count:", booking.passengerCount);

    // Create notification
    try {
      await Notification.create({
        userEmail: booking.userEmail,
        type: "booking",
        title: "Booking Confirmed",
        message: `Your demo booking for ${booking.trainName} (${booking.trainNumber}) from ${booking.from} to ${booking.to} for ${booking.passengerCount} passenger(s) has been saved successfully after demo payment.`,
        isRead: false,
        relatedBooking: booking._id
      });

      console.log("Booking notification created:", booking.userEmail);
    } catch (notificationError) {
      console.error(
        "Booking notification error:",
        notificationError.message
      );
    }

    // Send confirmation email
    let emailSent = false;

    try {
      await sendBookingConfirmation(booking);
      emailSent = true;

      console.log(
        "Booking confirmation email accepted:",
        booking.userEmail
      );
    } catch (emailError) {
      console.error(
        "Booking email failed:",
        emailError?.text || emailError?.message || emailError
      );
    }

    // Save email confirmation status
    try {
      booking.emailSent = emailSent;
      await booking.save();
    } catch (saveError) {
      console.error(
        "Could not save email confirmation status:",
        saveError.message
      );
    }

    // Return booking and payment details
    return res.status(201).json({
      success: true,
      message: "Demo payment successful. Your demo booking is confirmed.",
      emailSent,

      walletBalance: walletDebit
        ? walletDebit.balanceAfter
        : undefined,

      walletTransactionId: walletDebit
        ? walletDebit.transactionId
        : undefined,

      booking: {
        bookingId: booking._id,
        _id: booking._id,
        pnr: booking.pnr,

        status: booking.bookingStatus,
        bookingStatus: booking.bookingStatus,

        trainNumber: booking.trainNumber,
        trainName: booking.trainName,
        from: booking.from,
        to: booking.to,
        journeyDate: booking.journeyDate,

        // Legacy first-passenger fields
        passengerName: booking.passengerName,
        passengerAge: booking.passengerAge,
        passengerGender: booking.passengerGender,

        // All passenger details
        passengerCount: booking.passengerCount,
        passengers: booking.passengers,

        userName: booking.userName,
        userEmail: booking.userEmail,
        phoneNumber: booking.phoneNumber,

        travelClass: booking.travelClass,

        payment: {
          method: booking.payment.method,
          transactionId: booking.payment.transactionId,
          amount: booking.payment.amount,
          status: booking.payment.status,
          paidAt: booking.payment.paidAt
        },

        emailSent: booking.emailSent,
        createdAt: booking.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get demo bookings by email
export const getBookings = async (req, res, next) => {
  try {
    const email = String(req.query.email || "").trim().toLowerCase();

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "A valid email query is required."
      });
    }

    const bookings = await Booking.find({
      userEmail: email
    }).sort({
      createdAt: -1
    });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings
    });
  } catch (error) {
    next(error);
  }
};
