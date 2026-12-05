
import mongoose from "mongoose";
import crypto from "crypto";

const passengerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    age: {
      type: Number,
      required: true,
      min: 1,
      max: 120
    },

    gender: {
      type: String,
      enum: ["Male", "Female"],
      required: true
    },

    type: {
      type: String,
      enum: ["adult", "child"],
      required: true
    }
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      enum: ["UPI", "Card", "Wallet"],
      required: true
    },

    transactionId: {
      type: String,
      required: true,
      trim: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0
    },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Failed"],
      default: "Pending"
    },

    paidAt: {
      type: Date,
      default: null
    }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    pnr: {
      type: String,
      unique: true,
      required: true,
      default: () =>
        "WIMT" + crypto.randomBytes(5).toString("hex").toUpperCase()
    },

    userName: {
      type: String,
      required: true,
      trim: true
    },

    userEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    phoneNumber: {
      type: String,
      required: true,
      match: /^[6-9]\d{9}$/
    },

    trainNumber: {
      type: String,
      required: true
    },

    trainName: {
      type: String,
      required: true
    },

    from: {
      type: String,
      required: true
    },

    to: {
      type: String,
      required: true
    },

    journeyDate: {
      type: Date,
      required: true
    },

    // First passenger fields retained for backward compatibility
    passengerName: {
      type: String,
      required: true,
      trim: true
    },

    passengerAge: {
      type: Number,
      required: true,
      min: 1,
      max: 120
    },

    passengerGender: {
      type: String,
      enum: ["Male", "Female"],
      required: true
    },

    passengerCount: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
      default: 1
    },

    passengers: {
      type: [passengerSchema],
      required: true,
      validate: {
        validator: function (passengers) {
          return (
            passengers.length >= 1 &&
            passengers.length <= 4 &&
            passengers.length === this.passengerCount
          );
        },
        message:
          "A booking must contain between 1 and 4 passengers, matching passengerCount."
      }
    },

    travelClass: {
      type: String,
      required: true
    },

    payment: {
      type: paymentSchema,
      required: true
    },

    bookingStatus: {
      type: String,
      enum: ["Demo Confirmed", "Cancelled"],
      default: "Demo Confirmed"
    },

    emailSent: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
