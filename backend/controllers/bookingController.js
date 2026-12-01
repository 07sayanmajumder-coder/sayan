
import Booking from "../models/Booking.js";
import Notification from "../models/Notification.js";
import mongoose from "mongoose";
import sendBookingConfirmation from "../services/emailService.js";

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isValidPhone = (phone) =>
  /^[6-9]\d{9}$/.test(phone);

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

// Create a new demo booking
export const createBooking = async (req, res, next) => {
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
      phoneNumber,
      travelClass
    } = req.body;

    // Validate required fields
    const requiredFields = [
      userName,
      userEmail,
      trainNumber,
      trainName,
      from,
      to,
      passengerName,
      passengerGender,
      phoneNumber,
      travelClass
    ];

    if (
      requiredFields.some(
        (value) => typeof value !== "string" || !value.trim()
      ) ||
      !journeyDate ||
      passengerAge === undefined ||
      passengerAge === null ||
      passengerAge === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required booking details."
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

    // Validate Indian mobile number
    const mobile = phoneNumber.trim();

    if (!isValidPhone(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit Indian mobile number."
      });
    }

    // Validate passenger age
    const age = Number(passengerAge);

    if (!Number.isInteger(age) || age < 1 || age > 120) {
      return res.status(400).json({
        success: false,
        message: "Passenger age must be between 1 and 120."
      });
    }

    // Validate passenger gender
    const gender = passengerGender.trim();

    if (!["Male", "Female"].includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "Passenger gender must be Male or Female."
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

    // Save booking in MongoDB
    const booking = await Booking.create({
      userName: userName.trim(),
      userEmail: email,
      trainNumber: trainNumber.trim(),
      trainName: trainName.trim(),
      from: from.trim(),
      to: to.trim(),
      journeyDate: date,
      passengerName: passengerName.trim(),
      passengerAge: age,
      passengerGender: gender,
      phoneNumber: mobile,
      passengerCount: 1,
      passengers: [
        {
          name: passengerName.trim(),
          age,
          gender
        }
      ],
      travelClass: travelClass.trim(),
      bookingStatus: "Demo Confirmed",
      emailSent: false
    });

    console.log("Booking saved:", booking._id);

    // Create notification in MongoDB
    try {
      await Notification.create({
        userEmail: booking.userEmail,
        type: "booking",
        title: "Booking Confirmed",
        message: `Your demo booking for ${booking.trainName} (${booking.trainNumber}) from ${booking.from} to ${booking.to} has been saved successfully.`,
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

    // Save email confirmation status in MongoDB
    try {
      booking.emailSent = emailSent;
      await booking.save();

      console.log(
        "Booking email status saved:",
        booking.emailSent
      );
    } catch (saveError) {
      console.error(
        "Could not save email confirmation status:",
        saveError.message
      );
    }

    // Return booking response
    return res.status(201).json({
      success: true,

      message: emailSent
        ? "Demo booking saved successfully. Confirmation email sent."
        : "Demo booking saved successfully. Email could not be sent.",

      emailSent,

      booking: {
        bookingId: booking._id,
        _id: booking._id,
        pnr: booking.pnr,

        status: booking.bookingStatus,
        bookingStatus: booking.bookingStatus,

        emailSent: booking.emailSent,

        trainNumber: booking.trainNumber,
        trainName: booking.trainName,
        from: booking.from,
        to: booking.to,
        journeyDate: booking.journeyDate,

        passengerName: booking.passengerName,
        passengerAge: booking.passengerAge,
        passengerGender: booking.passengerGender,

        userName: booking.userName,
        userEmail: booking.userEmail,

        phoneNumber: booking.phoneNumber,
        passengerCount: booking.passengerCount,
        travelClass: booking.travelClass,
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
