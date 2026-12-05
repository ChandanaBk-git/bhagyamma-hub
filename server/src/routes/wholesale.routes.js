const express = require("express");
const router = express.Router();
const wholesaleController = require("../controllers/wholesale.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

router.use(protect);

router.post("/accounts", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.createWholesaler);
router.get("/accounts", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.getWholesalers);
router.patch("/accounts/:id", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.updateWholesaler);
router.delete("/accounts/:id", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.deleteWholesaler);

router.post("/orders", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.createWholesaleOrder);
router.get("/orders", authorize("MANAGER", "ADMIN", "SUPER_ADMIN", "WHOLESALER"), wholesaleController.getWholesaleOrders);

router.patch("/orders/:orderId", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.updateWholesaleOrder);
router.delete("/orders/:orderId", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.deleteWholesaleOrder);

router.patch("/orders/:orderId/invoice-details", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.updateInvoiceDetails);

router.get("/orders/:orderId/invoice", authorize("MANAGER", "ADMIN", "SUPER_ADMIN", "WHOLESALER"), wholesaleController.downloadWholesaleInvoice);

router.patch("/orders/:orderId/verify-payment", authorize("MANAGER", "ADMIN", "SUPER_ADMIN"), wholesaleController.verifyWholesalePayment);

module.exports = router;