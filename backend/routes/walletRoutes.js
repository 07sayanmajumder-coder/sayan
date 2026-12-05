
import express from "express";

import {
  getWallet,
  addDemoMoney,
  getWalletTransactions
} from "../controllers/walletController.js";

const router = express.Router();

// Get wallet balance
router.get("/", getWallet);

// Add demo money
router.post("/add-money", addDemoMoney);

// Get transaction history
router.get("/transactions", getWalletTransactions);

export default router;
