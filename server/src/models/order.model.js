const mongoose = require("mongoose");
const ORDER_STATUSES = require("../constants/orderStatus");

const orderSchema = new mongoose.Schema(
  {
    // =====================================================
    // USER / WHOLESALER
    // =====================================================

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    wholesalerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wholesaler",
      default: null,
      index: true,
    },

    // =====================================================
    // ORDER TYPE
    // =====================================================

    orderType: {
      type: String,
      enum: ["GUEST", "MEMBER", "WHOLESALE"],
      required: true,
      default: "MEMBER",
      index: true,
    },

    // =====================================================
    // CUSTOMER INFORMATION
    // =====================================================

    customerName: {
      type: String,
      trim: true,
      default: "",
    },

    customerMobile: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },

    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    // =====================================================
    // ORDER ITEMS & NOTES
    // =====================================================

    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        productName: { type: String, trim: true, default: "" },
        unit: { type: String, trim: true, default: "" },
        quantity: { type: Number, default: 1, min: 1 },
        price: { type: Number, default: 0, min: 0 },
        total: { type: Number, default: 0, min: 0 },
      },
    ],

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    // =====================================================
    // GUEST ORDER LINKING & PAYMENT ACCESS
    // =====================================================

    membershipLinked: {
      type: Boolean,
      default: false,
      index: true,
    },

    linkedAt: {
      type: Date,
      default: null,
    },

    guestPaymentTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    guestPaymentTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },

    // =====================================================
    // ORDER NUMBER
    // =====================================================

    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },

    // =====================================================
    // PRICING & WHOLESALE GST (CGST + SGST)
    // =====================================================

    subtotal: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    walletAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    deliveryCharge: {
      type: Number,
      default: 0,
      min: 0,
    },

    cgstRate: {
      type: Number,
      default: 0,
      min: 0,
    },

    sgstRate: {
      type: Number,
      default: 0,
      min: 0,
    },

    cgstAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    sgstAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalGst: {
      type: Number,
      default: 0,
      min: 0,
    },

    finalAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    // =====================================================
    // GST TAX INVOICE (WHOLESALE) - snapshot printed on the invoice
    // =====================================================

    invoiceNumber: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      default: undefined,
    },

    invoiceDate: {
      type: Date,
      default: null,
    },

    buyerName: {
      type: String,
      trim: true,
      default: "",
    },

    buyerGstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },

    buyerAddress: {
      type: String,
      trim: true,
      default: "",
    },

    carrier: {
      type: String,
      trim: true,
      default: "",
    },

    // =====================================================
    // CUSTOM INVOICE PDF (WHOLESALE)
    // =====================================================

    customBillUrl: {
      type: String,
      trim: true,
      default: "",
    },

    customBillPath: {
      type: String,
      trim: true,
      default: "",
    },

    customBillName: {
      type: String,
      trim: true,
      default: "",
    },

    // =====================================================
    // SELLING POINTS
    // =====================================================

    spPreviousCarryForward: {
      type: Number,
      default: 0,
      min: 0,
    },

    spCalculationTotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    spCompletedBlocks: {
      type: Number,
      default: 0,
      min: 0,
    },

    spEligibleAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    spCarryForward: {
      type: Number,
      default: 0,
      min: 0,
    },

    sellingPoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    sellingPointsProcessed: {
      type: Boolean,
      default: false,
      index: true,
    },

    sellingPointsProcessedAt: {
      type: Date,
      default: null,
    },

    // =====================================================
    // ORDER STATUS
    // =====================================================

    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "PLACED",
      index: true,
    },

    // =====================================================
    // PAYMENT
    // =====================================================

    paymentMethod: {
      type: String,
      enum: ["PHONEPE", "COD", "UPI_SCANNER"],
      default: "PHONEPE",
    },

    paymentStatus: {
      type: String,
      enum: ["PENDING", "VERIFICATION_PENDING", "PAID", "FAILED", "REFUNDED"],
      default: "PENDING",
      index: true,
    },

    paymentReference: {
      type: String,
      trim: true,
      default: "",
    },

    // =====================================================
    // PHONEPE PAYMENT DETAILS
    // =====================================================

    merchantOrderId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    phonePeOrderId: {
      type: String,
      default: null,
    },

    phonePeTransactionId: {
      type: String,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    // =====================================================
    // DELIVERY DETAILS
    // =====================================================

    deliveryDetails: {
      name: {
        type: String,
        trim: true,
        default: "",
      },

      mobile: {
        type: String,
        trim: true,
        default: "",
      },

      address: {
        type: String,
        trim: true,
        default: "",
      },

      city: {
        type: String,
        trim: true,
        default: "",
      },

      state: {
        type: String,
        trim: true,
        default: "",
      },

      pincode: {
        type: String,
        trim: true,
        default: "",
      },
    },

    // =====================================================
    // TIMESTAMPS
    // =====================================================

    placedAt: {
      type: Date,
      default: Date.now,
    },

    confirmedAt: {
      type: Date,
      default: null,
    },

    packingAt: {
      type: Date,
      default: null,
    },

    packedAt: {
      type: Date,
      default: null,
    },

    readyForDispatchAt: {
      type: Date,
      default: null,
    },

    shippedAt: {
      type: Date,
      default: null,
    },

    outForDeliveryAt: {
      type: Date,
      default: null,
    },

    deliveredAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);