
import mongoose from "mongoose";

const walletTransactionSchema = new mongoose.Schema(
  {
    userEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true
    },

    transactionId: {
      type: String,
      required: true,
      unique: true
    },

    type: {
      type: String,
      enum: ["Credit", "Debit"],
      required: true
    },

    source: {
      type: String,
      enum: ["UPI", "Card", "Wallet"],
      required: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    balanceBefore: {
      type: Number,
      required: true
    },

    balanceAfter: {
      type: Number,
      required: true
    },

    description: {
      type: String,
      required: true
    },

    relatedBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null
    },

    status: {
      type: String,
      enum: ["Completed", "Failed"],
      default: "Completed"
    }
  },
  {
    timestamps: true
  }
);

const WalletTransaction = mongoose.model(
  "WalletTransaction",
  walletTransactionSchema
);

export default WalletTransaction;
