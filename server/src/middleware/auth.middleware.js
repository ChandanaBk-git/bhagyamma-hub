const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");
const User = require("../models/user.model");
const PackagingStaff = require("../models/packagingStaff.model");
const Wholesaler = require("../models/wholesaler.model");

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    // Check Authorization header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next(
            new ApiError(401, "Authentication required")
        );
    }

    // Extract JWT token
    const token = authHeader.split(" ")[1];

    if (!token) {
        return next(
            new ApiError(401, "Authentication token missing")
        );
    }

    // Verify JWT
    try {
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing from environment variables");

            return next(
                new ApiError(500, "Authentication configuration error")
            );
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Validate token payload
        if (!decoded || !decoded.id) {
            return next(
                new ApiError(401, "Invalid authentication token")
            );
        }

        const role = String(decoded.role || "").trim().toUpperCase();

        // 1. PACKAGING STAFF IDENTITY
        if (role === "PACKAGING" || decoded.packagingStaffId) {
            const staffId = decoded.packagingStaffId || decoded.id;
            const staff = await PackagingStaff.findById(staffId).select("isActive loginId");

            if (!staff || staff.isActive === false) {
                return next(
                    new ApiError(401, "This packaging account is inactive or has been deleted")
                );
            }

            req.user = {
                id: String(staff._id),
                _id: String(staff._id),
                userId: staff.loginId,
                packagingStaffId: String(staff._id),
                loginId: staff.loginId,
                role: "PACKAGING",
            };

            return next();
        }

        // 2. WHOLESALER IDENTITY
        if (role === "WHOLESALER" || decoded.wholesalerId) {
            const wholesalerId = decoded.wholesalerId || decoded.id;
            const wholesaler = await Wholesaler.findById(wholesalerId).select("isActive username wholesalerId");

            if (!wholesaler || wholesaler.isActive === false) {
                return next(
                    new ApiError(401, "This wholesale account is inactive or has been deleted")
                );
            }

            req.user = {
                id: String(wholesaler._id),
                _id: String(wholesaler._id),
                userId: wholesaler.wholesalerId,
                wholesalerId: String(wholesaler._id),
                username: wholesaler.username,
                role: "WHOLESALER",
            };

            return next();
        }

        // 3. NORMAL USER / MEMBER / MANAGER / ADMIN IDENTITY
        const account = await User.findById(decoded.id).select("isActive role");
        if (!account || account.isActive === false) {
            return next(
                new ApiError(401, "This account is inactive or has been deleted")
            );
        }

        req.user = {
            id: decoded.id,
            userId: decoded.userId || decoded.id,
            packagingStaffId: null,
            loginId: decoded.loginId || null,
            role: account.role || decoded.role || null,
        };

        return next();

    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            return next(
                new ApiError(401, "Invalid or expired token")
            );
        }

        console.error("Authentication middleware error:", error);

        return next(error);
    }
};

// =====================================
// ROLE AUTHORIZATION
// =====================================

const authorize = (...roles) => {
    return (req, res, next) => {

        if (!req.user) {
            return next(
                new ApiError(401, "Authentication required")
            );
        }

        if (!req.user.role) {
            return next(
                new ApiError(403, "User role not found")
            );
        }

        if (!roles.includes(req.user.role)) {
            return next(
                new ApiError(403, "Access denied")
            );
        }

        return next();
    };
};

// =====================================
// EXPORT MIDDLEWARE
// =====================================

module.exports = {
    protect,
    authorize,
};