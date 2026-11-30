const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const Wholesaler = require("../models/wholesaler.model");
const Order = require("../models/order.model");
const OrderItem = require("../models/orderItem.model");
const Product = require("../models/product");

const round2 = (num) => Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;

// 1. MANAGER: Create Wholesale Account
const createWholesaler = asyncHandler(async (req, res) => {
  const { name, username, password, mobile } = req.body;

  const cleanName = String(name || "").trim();
  const cleanUsername = String(username || "").trim().toLowerCase();
  const cleanMobile = String(mobile || "").replace(/\D/g, "").slice(-10);

  if (!cleanName || !cleanUsername || !password || !/^[6-9]\d{9}$/.test(cleanMobile)) {
    throw new ApiError(400, "Name, username, password, and valid 10-digit mobile are required");
  }

  const existing = await Wholesaler.findOne({ username: cleanUsername });
  if (existing) {
    throw new ApiError(409, "Username already exists. Please choose another username.");
  }

  const count = await Wholesaler.countDocuments();
  const wholesalerId = `WH${String(count + 1).padStart(5, "0")}`;

  const wholesaler = await Wholesaler.create({
    wholesalerId,
    name: cleanName,
    username: cleanUsername,
    mobile: cleanMobile,
    password,
    plainPasswordHint: password,
    createdBy: req.user?.id || req.user?._id || null,
  });

  return res.status(201).json(
    new ApiResponse(201, "Wholesale account created successfully", {
      _id: wholesaler._id,
      wholesalerId: wholesaler.wholesalerId,
      name: wholesaler.name,
      username: wholesaler.username,
      mobile: wholesaler.mobile,
      password,
    })
  );
});

// 2. MANAGER: List All Wholesalers
const getWholesalers = asyncHandler(async (req, res) => {
  const list = await Wholesaler.find().sort({ createdAt: -1 });
  return res.status(200).json(new ApiResponse(200, "Wholesalers fetched", list));
});

// 3. MANAGER: Create Wholesale Order with Custom CGST + SGST + Total Price
const createWholesaleOrder = asyncHandler(async (req, res) => {
  const { wholesalerId, items, cgstRate, sgstRate, gstPercent, notes } = req.body;

  const wholesaler = await Wholesaler.findById(wholesalerId);
  if (!wholesaler) throw new ApiError(404, "Wholesaler account not found");

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, "Add at least one product to the wholesale order");
  }

  let subtotal = 0;
  const formattedItems = [];

  for (const item of items) {
    const product = await Product.findById(item.productId);
    if (!product) throw new ApiError(404, `Product not found: ${item.productId}`);

    const quantity = Math.max(1, Number(item.quantity || 1));
    const unitPrice = Number(item.price);
    const unit = String(item.unit || "Unit").trim();

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new ApiError(400, `Enter valid wholesale price for ${product.productName || product.name}`);
    }

    const lineTotal = round2(quantity * unitPrice);
    subtotal = round2(subtotal + lineTotal);

    formattedItems.push({
      productId: product._id,
      productName: product.productName || product.name,
      unit,
      quantity,
      price: unitPrice,
      total: lineTotal,
    });
  }

  // Use explicit CGST & SGST rates entered by Manager, or split gstPercent 50/50
  const resolvedCgstRate =
    cgstRate !== undefined && cgstRate !== null && cgstRate !== ""
      ? Math.max(0, round2(cgstRate))
      : Math.max(0, round2((Number(gstPercent) || 0) / 2));

  const resolvedSgstRate =
    sgstRate !== undefined && sgstRate !== null && sgstRate !== ""
      ? Math.max(0, round2(sgstRate))
      : Math.max(0, round2((Number(gstPercent) || 0) / 2));

  const cgstAmount = round2((subtotal * resolvedCgstRate) / 100);
  const sgstAmount = round2((subtotal * resolvedSgstRate) / 100);
  const totalGst = round2(cgstAmount + sgstAmount);
  const finalAmount = round2(subtotal + totalGst);

  const orderCount = await Order.countDocuments();
  const orderNumber = `WH-ORD-${String(orderCount + 1).padStart(6, "0")}`;

  const order = await Order.create({
    orderNumber,
    orderType: "WHOLESALE",
    wholesalerId: wholesaler._id,
    customerName: wholesaler.name,
    customerMobile: wholesaler.mobile,
    items: formattedItems,
    subtotal,
    discount: 0,
    deliveryCharge: 0,
    cgstRate: resolvedCgstRate,
    sgstRate: resolvedSgstRate,
    cgstAmount,
    sgstAmount,
    totalGst,
    finalAmount,
    paymentMethod: "PHONEPE",
    paymentStatus: "PENDING",
    status: "PLACED",
    notes: notes || "",
    placedAt: new Date(),
  });

  await OrderItem.insertMany(
    formattedItems.map((fi) => ({
      orderId: order._id,
      productId: fi.productId,
      productName: `${fi.productName} (${fi.unit})`,
      quantity: fi.quantity,
      price: fi.price,
      total: fi.total,
    }))
  );

  return res.status(201).json(
    new ApiResponse(201, "Wholesale order created with CGST & SGST and sent to wholesaler", order)
  );
});

// 4. MANAGER / ADMIN / WHOLESALER: Get Wholesale Orders
const getWholesaleOrders = asyncHandler(async (req, res) => {
  const filter = { orderType: "WHOLESALE" };

  if (req.user?.role === "WHOLESALER") {
    filter.wholesalerId = req.user.id || req.user._id || req.user.wholesalerId;
  }

  const orders = await Order.find(filter)
    .populate("items.productId", "name productName images brand")
    .sort({ createdAt: -1 });

  return res.status(200).json(new ApiResponse(200, "Wholesale orders fetched", orders));
});

// 5. MANAGER: Verify Payment -> Makes Order Ready for Admin Packaging Assignment
const verifyWholesalePayment = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findOne({ _id: orderId, orderType: "WHOLESALE" });
  if (!order) throw new ApiError(404, "Wholesale order not found");

  order.paymentStatus = "PAID";
  order.status = "CONFIRMED";
  order.paidAt = order.paidAt || new Date();
  order.confirmedAt = new Date();
  await order.save();

  return res.status(200).json(
    new ApiResponse(200, "Payment verified! Order is now visible to Admin for Packaging assignment.", order)
  );
});

module.exports = {
  createWholesaler,
  getWholesalers,
  createWholesaleOrder,
  getWholesaleOrders,
  verifyWholesalePayment,
};