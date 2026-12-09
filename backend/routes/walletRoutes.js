
import express from "express";

import {
  getWallet,
  addDemoMoney,
  getWalletTransactions
} from "../controllers/walletController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// All wallet routes require authentication
router.use(authMiddleware);

// Get logged-in user's wallet balance
router.get("/", getWallet);

// Add demo money
router.post("/add-money", addDemoMoney);

// Get logged-in user's transaction history
router.get("/transactions", getWalletTransactions);

export default router;
