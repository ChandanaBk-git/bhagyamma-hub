const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const app = express();

const policyRoutes = require("./routes/policy.routes");

const adminPolicyRoutes = require("./routes/adminPolicy.routes");

const contactRoutes = require("./routes/contact.routes");

// KYC
const kycRoutes = require("./routes/kyc.routes");

// =====================================
// MIDDLEWARE
// =====================================

app.use(helmet());

const allowedOrigins = [
    ...(process.env.CLIENT_URL || "")
        .split(",")
        .map(url => url.trim())
        .filter(Boolean),

    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://192.168.31.127:5173",
];

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests without an Origin header
            // such as server-to-server requests
            if (!origin) {
                return callback(null, true);
            }

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            console.error("CORS blocked origin:", origin);

            return callback(
                new Error("Origin not allowed by CORS")
            );
        },
        credentials: true,
        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS",
        ],
        allowedHeaders: [
            "Content-Type",
            "Authorization",
        ],
    })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// =====================================
// ROUTE IMPORTS
// =====================================

// Authentication
const authRoutes = require("./routes/auth.routes");

// Products
const productRoutes = require("./routes/product.routes");

// Categories
const categoryRoutes = require("./routes/category.routes");

// Cart
const cartRoutes = require("./routes/cart.routes");

// Orders
const orderRoutes = require("./routes/order.routes");

// Phonepay Integration
const phonepeRoutes = require("./routes/phonepe.routes");

const membershipPhonePeRoutes = require(
  "./routes/membershipPhonePe.routes"
);

// Admin
const adminRoutes = require("./routes/admin.routes");

// Manager
const managerRoutes = require("./routes/manager.routes");

// User
const userRoutes = require("./routes/user.routes");

// Wallet
const walletRoutes = require("./routes/wallet.routes");

// Commission
const commissionRoutes = require("./routes/commission.routes");

// Packaging
const packagingRoutes = require("./routes/packaging.routes");

// Wholesale
const wholesaleRoutes = require("./routes/wholesale.routes");

// Notifications
const notificationRoutes = require("./routes/notification.routes");

// =====================================
// API ROUTES
// =====================================

app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/products", productRoutes);

app.use("/api/v1/categories", categoryRoutes);

app.use("/api/v1/cart", cartRoutes);

app.use("/api/v1/orders", orderRoutes);

// PhonePe Payment API
app.use("/api/v1/payment/phonepe", phonepeRoutes);

app.use(
  "/api/v1/payment/membership-phonepe",
  membershipPhonePeRoutes
);

app.use("/api/v1/kyc", kycRoutes);

app.use("/api/v1/admin", adminRoutes);

app.use("/api/v1/manager", managerRoutes);

// User API — support singular and plural paths
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/users", userRoutes);

app.use("/api/v1/wallet", walletRoutes);

// Commission API — keep both paths for compatibility
app.use("/api/v1/commission", commissionRoutes);
app.use("/api/v1/commissions", commissionRoutes);

app.use("/api/v1/packaging", packagingRoutes);

// Wholesale API
app.use("/api/v1/wholesale", wholesaleRoutes);

// Contact Form
app.use("/api/v1/contact", contactRoutes);

// Notification API
app.use("/api/v1/notifications", notificationRoutes);

// Policy API
app.use("/api/v1/policies", policyRoutes);

app.use("/api/v1/admin/policies", adminPolicyRoutes);

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Bhagyamma Hub API is running",
        timestamp: new Date().toISOString(),
    });
});

// =====================================
// 404 HANDLER
// =====================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found",
        path: req.originalUrl,
    });
});

// =====================================
// GLOBAL ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {
    console.error("API Error:", err);

    const statusCode = err.statusCode || err.status || 500;

    res.status(statusCode).json({
        success: false,
        message:
            statusCode === 500
                ? "Internal server error"
                : err.message,
    });
});

module.exports = app;