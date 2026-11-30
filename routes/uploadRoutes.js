
import express from "express";

import protect from "../middleware/protect.js";
import upload from "../middleware/upload.js";

import {
  uploadProfileImage,
  uploadTransactionReceipt,
  deleteTransactionReceipt,
} from "../controllers/uploadController.js";

const router = express.Router();

// All upload routes require authentication
router.use(protect);

// Profile picture
router.post(
  "/profile",
  upload.single("image"),
  uploadProfileImage
);

// Transaction receipt
router.post(
  "/transactions/:transactionId/receipt",
  upload.single("image"),
  uploadTransactionReceipt
);

// Delete transaction receipt
router.delete(
  "/transactions/:transactionId/receipt",
  deleteTransactionReceipt
);

export default router;
