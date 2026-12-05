const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const Wholesaler = require("../models/wholesaler.model");
const Order = require("../models/order.model");
const OrderItem = require("../models/orderItem.model");
const Product = require("../models/product");
const PackagingAssignment = require("../models/packagingAssignment.model");
const PhonePeCheckoutSession = require("../models/phonePeCheckoutSession.model");
const ProductOrderCommission = require("../models/productOrderCommission.model");
const SellingPointTransaction = require("../models/sellingPointTransaction.model");
const { ensureInvoiceNumber, getWholesaleInvoicePdf } = require("../services/invoice.service");

const GSTIN_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const round2 = (num) => Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;

// WH00001, WH00002 ... Safe after deletions: never reuses a code that still exists.
const nextWholesalerCode = async () => {
  const last = await Wholesaler.findOne({ wholesalerId: /^WH\d+$/ })
    .sort({ wholesalerId: -1 })
    .select("wholesalerId")
    .lean();
  const lastNo = last ? Number(String(last.wholesalerId).slice(2)) : 0;
  const count = await Wholesaler.countDocuments();
  return `WH${String(Math.max(lastNo, count) + 1).padStart(5, "0")}`;
};

// 1. MANAGER: Create Wholesale Account
const createWholesaler = asyncHandler(async (req, res) => {
  const { name, username, password, mobile, gstin, address } = req.body;

  const cleanName = String(name || "").trim();
  const cleanUsername = String(username || "").trim().toLowerCase();
  const cleanMobile = String(mobile || "").replace(/\D/g, "").slice(-10);

  if (!cleanName || !cleanUsername || !password || !/^[6-9]\d{9}$/.test(cleanMobile)) {
    throw new ApiError(400, "Name, username, password, and valid 10-digit mobile are required");
  }

  const cleanGstin = String(gstin || "").trim().toUpperCase();
  if (cleanGstin && !GSTIN_REGEX.test(cleanGstin)) {
    throw new ApiError(400, "Enter a valid 15-character GSTIN (or leave it blank)");
  }
  const cleanAddress = String(address || "").trim();

  const existing = await Wholesaler.findOne({ username: cleanUsername });
  if (existing) {
    throw new ApiError(409, "Username already exists. Please choose another username.");
  }

  const wholesalerId = await nextWholesalerCode();

  const wholesaler = await Wholesaler.create({
    wholesalerId,
    name: cleanName,
    username: cleanUsername,
    mobile: cleanMobile,
    gstin: cleanGstin,
    address: cleanAddress,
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
      gstin: wholesaler.gstin,
      address: wholesaler.address,
      password,
    })
  );
});

// 2. MANAGER: List All Wholesalers
const getWholesalers = asyncHandler(async (req, res) => {
  const list = await Wholesaler.find().sort({ createdAt: -1 });
  return res.status(200).json(new ApiResponse(200, "Wholesalers fetched", list));
});

// Validates items against products and calculates subtotal + CGST/SGST totals.
const buildItemsAndTotals = async ({ items, cgstRate, sgstRate, gstPercent }) => {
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

  return {
    formattedItems,
    subtotal,
    resolvedCgstRate,
    resolvedSgstRate,
    cgstAmount,
    sgstAmount,
    totalGst,
    finalAmount,
  };
};

// WH-ORD-000001, 000002 ... Safe after deletions: never reuses a number that still exists.
const nextWholesaleOrderNumber = async () => {
  const last = await Order.findOne({ orderNumber: /^WH-ORD-\d+$/ })
    .sort({ orderNumber: -1 })
    .select("orderNumber")
    .lean();
  const lastNo = last ? Number(String(last.orderNumber).replace("WH-ORD-", "")) : 0;
  const count = await Order.countDocuments();
  return `WH-ORD-${String(Math.max(lastNo, count) + 1).padStart(6, "0")}`;
};

const toOrderItemDocs = (orderId, formattedItems) =>
  formattedItems.map((fi) => ({
    orderId,
    productId: fi.productId,
    productName: `${fi.productName} (${fi.unit})`,
    quantity: fi.quantity,
    price: fi.price,
    total: fi.total,
  }));

// 3. MANAGER: Create Wholesale Order with Custom CGST + SGST + Total Price
const createWholesaleOrder = asyncHandler(async (req, res) => {
  const {
    wholesalerId,
    items,
    cgstRate,
    sgstRate,
    gstPercent,
    notes,
    carrier,
    buyerName,
    buyerGstin,
    buyerAddress,
  } = req.body;

  const wholesaler = await Wholesaler.findById(wholesalerId);
  if (!wholesaler) throw new ApiError(404, "Wholesaler account not found");

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, "Add at least one product to the wholesale order");
  }

  // Invoice details entered by the manager (fall back to the wholesaler account)
  const invoiceGstin = String(buyerGstin ?? wholesaler.gstin ?? "").trim().toUpperCase();
  if (invoiceGstin && !GSTIN_REGEX.test(invoiceGstin)) {
    throw new ApiError(400, "Enter a valid 15-character GSTIN (or leave it blank)");
  }
  const invoiceName = String(buyerName ?? "").trim() || wholesaler.name;
  const invoiceAddress = String(buyerAddress ?? wholesaler.address ?? "").trim();

  const {
    formattedItems,
    subtotal,
    resolvedCgstRate,
    resolvedSgstRate,
    cgstAmount,
    sgstAmount,
    totalGst,
    finalAmount,
  } = await buildItemsAndTotals({ items, cgstRate, sgstRate, gstPercent });

  const orderNumber = await nextWholesaleOrderNumber();

  const order = await Order.create({
    orderNumber,
    orderType: "WHOLESALE",
    wholesalerId: wholesaler._id,
    customerName: wholesaler.name,
    customerMobile: wholesaler.mobile,
    buyerName: invoiceName,
    buyerGstin: invoiceGstin,
    buyerAddress: invoiceAddress,
    carrier: String(carrier || "").trim(),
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

  await OrderItem.insertMany(toOrderItemDocs(order._id, formattedItems));

  try {
    const remember = {};
    if (!wholesaler.gstin && invoiceGstin) remember.gstin = invoiceGstin;
    if (!wholesaler.address && invoiceAddress) remember.address = invoiceAddress;
    if (Object.keys(remember).length) await Wholesaler.updateOne({ _id: wholesaler._id }, { $set: remember });
  } catch (err) {
    console.error("Could not save invoice details on wholesaler account:", err.message);
  }

  // Assign the GST invoice number only after the order exists, so numbers stay gap-free.
  // If numbering fails for any reason, the order is still created; the number is then
  // assigned automatically the first time the invoice is downloaded.
  let invoicedOrder = order;
  try {
    invoicedOrder = (await ensureInvoiceNumber(order)) || order;
  } catch (err) {
    console.error("Invoice number assignment failed (will retry on download):", err.message);
  }

  return res.status(201).json(
    new ApiResponse(201, "Wholesale order created with CGST & SGST and sent to wholesaler", invoicedOrder)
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

// 6a. MANAGER / ADMIN: Edit the buyer details printed on the GST invoice of an order
const updateInvoiceDetails = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.orderId, orderType: "WHOLESALE" });
  if (!order) throw new ApiError(404, "Wholesale order not found");

  const { buyerName, buyerGstin, buyerAddress, carrier } = req.body;

  if (buyerGstin !== undefined) {
    const gstin = String(buyerGstin || "").trim().toUpperCase();
    if (gstin && !GSTIN_REGEX.test(gstin)) {
      throw new ApiError(400, "Enter a valid 15-character GSTIN (or leave it blank)");
    }
    order.buyerGstin = gstin;
  }
  if (buyerName !== undefined) {
    const name = String(buyerName || "").trim();
    if (!name) throw new ApiError(400, "Buyer name cannot be empty");
    order.buyerName = name;
  }
  if (buyerAddress !== undefined) order.buyerAddress = String(buyerAddress || "").trim();
  if (carrier !== undefined) order.carrier = String(carrier || "").trim();

  await order.save();

  return res.status(200).json(new ApiResponse(200, "Invoice details updated", order));
});

// 6. MANAGER / ADMIN / WHOLESALER (own orders): Download GST Tax Invoice PDF
const downloadWholesaleInvoice = asyncHandler(async (req, res) => {
  const { fileName, pdfBuffer } = await getWholesaleInvoicePdf(req.params.orderId, req.user);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName.replace(/[\r\n"\\]/g, "_")}"`);
  res.setHeader("Content-Length", pdfBuffer.length);
  return res.status(200).send(pdfBuffer);
});

// 7. MANAGER / ADMIN: Edit a wholesale order (items, GST rates, invoice details)
//    Only until it is paid. Paid orders can still get their invoice details edited.
const updateWholesaleOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.orderId, orderType: "WHOLESALE" });
  if (!order) throw new ApiError(404, "Wholesale order not found");

  if (!["PENDING", "FAILED"].includes(order.paymentStatus)) {
    throw new ApiError(
      400,
      "This order is already paid, so items and prices cannot be changed. You can still edit the invoice details."
    );
  }

  const { items, cgstRate, sgstRate, gstPercent, notes, carrier, buyerName, buyerGstin, buyerAddress } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, "Add at least one product to the wholesale order");
  }

  const gstin = String(buyerGstin ?? order.buyerGstin ?? "").trim().toUpperCase();
  if (gstin && !GSTIN_REGEX.test(gstin)) {
    throw new ApiError(400, "Enter a valid 15-character GSTIN (or leave it blank)");
  }
  const name = String(buyerName ?? order.buyerName ?? "").trim();
  if (!name) throw new ApiError(400, "Buyer name cannot be empty");

  const totals = await buildItemsAndTotals({ items, cgstRate, sgstRate, gstPercent });

  order.items = totals.formattedItems;
  order.subtotal = totals.subtotal;
  order.cgstRate = totals.resolvedCgstRate;
  order.sgstRate = totals.resolvedSgstRate;
  order.cgstAmount = totals.cgstAmount;
  order.sgstAmount = totals.sgstAmount;
  order.totalGst = totals.totalGst;
  order.finalAmount = totals.finalAmount;
  order.buyerName = name;
  order.buyerGstin = gstin;
  if (buyerAddress !== undefined) order.buyerAddress = String(buyerAddress || "").trim();
  if (carrier !== undefined) order.carrier = String(carrier || "").trim();
  if (notes !== undefined) order.notes = String(notes || "").trim();

  await order.save();

  await OrderItem.deleteMany({ orderId: order._id });
  await OrderItem.insertMany(toOrderItemDocs(order._id, totals.formattedItems));

  return res.status(200).json(new ApiResponse(200, "Wholesale order updated", order));
});

// 8. MANAGER / ADMIN: Delete a wholesale order and everything linked to it
const deleteWholesaleOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.orderId, orderType: "WHOLESALE" });
  if (!order) throw new ApiError(404, "Wholesale order not found");

  if (["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(order.status)) {
    throw new ApiError(400, "This order has already been dispatched and cannot be deleted.");
  }

  if (order.paymentStatus === "PAID" && String(req.query.confirmPaid) !== "true") {
    throw new ApiError(409, "This order is already paid. Please confirm that you want to delete a paid order.");
  }

  // Safety: never delete an order that has money records attached to it.
  const [commissions, sellingPoints] = await Promise.all([
    ProductOrderCommission.countDocuments({ order: order._id }),
    SellingPointTransaction.countDocuments({ order: order._id }),
  ]);
  if (commissions > 0 || sellingPoints > 0) {
    throw new ApiError(409, "This order has commission or selling-point records and cannot be deleted.");
  }

  await Promise.all([
    OrderItem.deleteMany({ orderId: order._id }),
    PackagingAssignment.deleteMany({ order: order._id }),
    PhonePeCheckoutSession.deleteMany({ createdOrderId: order._id }),
  ]);
  await Order.deleteOne({ _id: order._id });

  return res.status(200).json(
    new ApiResponse(200, `Order ${order.orderNumber} deleted`, { _id: order._id, orderNumber: order.orderNumber })
  );
});

// 9. MANAGER / ADMIN: Edit a wholesale account
const updateWholesaler = asyncHandler(async (req, res) => {
  const wholesaler = await Wholesaler.findById(req.params.id);
  if (!wholesaler) throw new ApiError(404, "Wholesaler account not found");

  const { name, username, mobile, gstin, address, password, isActive } = req.body;

  if (name !== undefined) {
    const cleanName = String(name || "").trim();
    if (!cleanName) throw new ApiError(400, "Name cannot be empty");
    wholesaler.name = cleanName;
  }

  if (username !== undefined) {
    const cleanUsername = String(username || "").trim().toLowerCase();
    if (!cleanUsername) throw new ApiError(400, "Username cannot be empty");
    if (cleanUsername !== wholesaler.username) {
      const taken = await Wholesaler.findOne({ username: cleanUsername, _id: { $ne: wholesaler._id } });
      if (taken) throw new ApiError(409, "Username already exists. Please choose another username.");
      wholesaler.username = cleanUsername;
    }
  }

  if (mobile !== undefined) {
    const cleanMobile = String(mobile || "").replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) throw new ApiError(400, "Enter a valid 10-digit mobile number");
    wholesaler.mobile = cleanMobile;
  }

  if (gstin !== undefined) {
    const cleanGstin = String(gstin || "").trim().toUpperCase();
    if (cleanGstin && !GSTIN_REGEX.test(cleanGstin)) {
      throw new ApiError(400, "Enter a valid 15-character GSTIN (or leave it blank)");
    }
    wholesaler.gstin = cleanGstin;
  }

  if (address !== undefined) wholesaler.address = String(address || "").trim();

  if (isActive !== undefined) wholesaler.isActive = Boolean(isActive);

  // Only change the password when a new one is typed
  if (password !== undefined && String(password).trim() !== "") {
    if (String(password).length < 4) throw new ApiError(400, "Password must be at least 4 characters");
    wholesaler.password = String(password);
    wholesaler.plainPasswordHint = String(password);
  }

  await wholesaler.save();

  const safe = wholesaler.toObject();
  delete safe.password;

  return res.status(200).json(new ApiResponse(200, "Wholesale account updated", safe));
});

// 10. MANAGER / ADMIN: Delete a wholesale account
//     - no orders            -> deleted
//     - only unpaid orders   -> deleted together with those orders, only when ?deleteOrders=true
//     - paid/dispatched ones -> blocked (those invoices must be kept; use "Disable" instead)
const deleteWholesaler = asyncHandler(async (req, res) => {
  const wholesaler = await Wholesaler.findById(req.params.id);
  if (!wholesaler) throw new ApiError(404, "Wholesaler account not found");

  const orders = await Order.find({ orderType: "WHOLESALE", wholesalerId: wholesaler._id })
    .select("_id orderNumber paymentStatus status")
    .lean();

  if (orders.length > 0) {
    const kept = orders.filter(
      (o) => o.paymentStatus === "PAID" || ["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(o.status)
    );
    if (kept.length > 0) {
      throw new ApiError(
        409,
        `This wholesaler has ${kept.length} paid or dispatched order(s) (${kept
          .slice(0, 3)
          .map((o) => o.orderNumber)
          .join(", ")}${kept.length > 3 ? ", ..." : ""}). Their invoices must be kept, so the account cannot be deleted. Disable the account instead.`
      );
    }

    if (String(req.query.deleteOrders) !== "true") {
      throw new ApiError(
        409,
        `This wholesaler has ${orders.length} unpaid order(s). Confirm to delete the account together with these orders.`
      );
    }

    const ids = orders.map((o) => o._id);
    const [commissions, sellingPoints] = await Promise.all([
      ProductOrderCommission.countDocuments({ order: { $in: ids } }),
      SellingPointTransaction.countDocuments({ order: { $in: ids } }),
    ]);
    if (commissions > 0 || sellingPoints > 0) {
      throw new ApiError(409, "Some orders have commission or selling-point records, so the account cannot be deleted.");
    }

    await Promise.all([
      OrderItem.deleteMany({ orderId: { $in: ids } }),
      PackagingAssignment.deleteMany({ order: { $in: ids } }),
      PhonePeCheckoutSession.deleteMany({ createdOrderId: { $in: ids } }),
    ]);
    await Order.deleteMany({ _id: { $in: ids } });
  }

  await Wholesaler.deleteOne({ _id: wholesaler._id });

  return res.status(200).json(
    new ApiResponse(200, `Wholesale account ${wholesaler.name} deleted`, {
      _id: wholesaler._id,
      deletedOrders: orders.length,
    })
  );
});

module.exports = {
  createWholesaler,
  getWholesalers,
  createWholesaleOrder,
  getWholesaleOrders,
  verifyWholesalePayment,
  downloadWholesaleInvoice,
  updateInvoiceDetails,
  updateWholesaleOrder,
  deleteWholesaleOrder,
  updateWholesaler,
  deleteWholesaler,
};