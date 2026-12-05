const express = require("express");
const router = express.Router();

const phonePeController = require("../controllers/phonepe.controller");
const authMiddleware = require("../middleware/auth.middleware");

// Member & Guest Checkout Session Create
router.post("/session/create", authMiddleware, phonePeController.createCheckoutSession);
router.post("/guest/session/create", phonePeController.createGuestCheckoutSession);

// Session Status Verification
router.post("/session/status", phonePeController.verifyCheckoutSession);

// Retry Payment for Existing Member / Wholesale Order
router.post("/orders/:orderId/retry", authMiddleware, phonePeController.retryOrderPayment);

// Public Callback Status Check (used when returning/cancelling from PhonePe)
router.get("/status/:merchantOrderId", phonePeController.getPhonePeOrderStatus);
router.get("/status", phonePeController.getPhonePeOrderStatus);

// Server-to-Server Webhook
router.post("/callback", phonePeController.handlePhonePeCallback);

module.exports = router;