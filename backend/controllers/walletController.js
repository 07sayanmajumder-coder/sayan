
import crypto from "crypto";

import Wallet from "../models/Wallet.js";
import WalletTransaction from "../models/WalletTransaction.js";

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

const generateTransactionId = (prefix = "WALLET") =>
  `${prefix}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

// Get or create a wallet
const getOrCreateWallet = async (email) => {
  try {
    return await Wallet.findOneAndUpdate(
      { userEmail: email },
      {
        $setOnInsert: {
          userEmail: email,
          balance: 0,
          currency: "INR",
          status: "Active"
        }
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true
      }
    );
  } catch (error) {
    // Handle simultaneous first-time wallet creation
    if (error.code === 11000) {
      return Wallet.findOne({ userEmail: email });
    }

    throw error;
  }
};

// GET WALLET BALANCE AND TRANSACTIONS
export const getWallet = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.query.email);

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "A valid email address is required."
      });
    }

    const wallet = await getOrCreateWallet(email);

    if (!wallet || wallet.status !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Your wallet is currently unavailable."
      });
    }

    const transactions = await WalletTransaction.find({
      userEmail: email
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return res.status(200).json({
      success: true,
      wallet: {
        balance: wallet.balance,
        currency: wallet.currency,
        status: wallet.status,
        userEmail: wallet.userEmail
      },
      transactions
    });
  } catch (error) {
    next(error);
  }
};

// ADD DEMO MONEY TO WALLET
export const addDemoMoney = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const amount = Number(req.body.amount);
    const paymentMethod = req.body.paymentMethod;

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    if (
      !Number.isFinite(amount) ||
      !Number.isSafeInteger(amount * 100) ||
      amount < 10 ||
      amount > 50000
    ) {
      return res.status(400).json({
        success: false,
        message: "Wallet top-up must be between ₹10 and ₹50,000."
      });
    }

    if (paymentMethod !== "UPI") {
      return res.status(400).json({
        success: false,
        message: "Please select UPI for demo wallet top-up."
      });
    }

    const wallet = await getOrCreateWallet(email);

    if (!wallet || wallet.status !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Your wallet is unavailable."
      });
    }

    const transactionId = generateTransactionId("TOPUP");

    // Atomically increase the balance
    const updatedWallet = await Wallet.findOneAndUpdate(
      {
        _id: wallet._id,
        status: "Active"
      },
      {
        $inc: {
          balance: amount
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedWallet) {
      return res.status(403).json({
        success: false,
        message: "Wallet is unavailable."
      });
    }

    const balanceBefore = Number(
      (updatedWallet.balance - amount).toFixed(2)
    );

    try {
      await WalletTransaction.create({
        userEmail: email,
        transactionId,
        type: "Credit",
        source: "UPI",
        amount,
        balanceBefore,
        balanceAfter: updatedWallet.balance,
        description: "Demo wallet top-up through UPI",
        status: "Completed"
      });
    } catch (transactionError) {
      // Roll back the balance if the transaction record fails
      await Wallet.updateOne(
        {
          _id: updatedWallet._id,
          balance: updatedWallet.balance
        },
        {
          $inc: {
            balance: -amount
          }
        }
      );

      throw transactionError;
    }

    console.log("Demo wallet top-up:", transactionId);

    return res.status(200).json({
      success: true,
      message: "Demo money added to your wallet successfully.",
      transactionId,
      wallet: {
        balance: updatedWallet.balance,
        currency: updatedWallet.currency
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET WALLET TRANSACTION HISTORY
export const getWalletTransactions = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.query.email);

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "A valid email address is required."
      });
    }

    const transactions = await WalletTransaction.find({
      userEmail: email
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions
    });
  } catch (error) {
    next(error);
  }
};
