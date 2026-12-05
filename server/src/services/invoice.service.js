const ApiError = require("../utils/ApiError");
const Order = require("../models/order.model");
const OrderItem = require("../models/orderItem.model");
const Wholesaler = require("../models/wholesaler.model");
const Counter = require("../models/counter.model");
const { createGstInvoicePdf } = require("../utils/gstInvoicePdf");


// Indian financial year (1 Apr - 31 Mar), evaluated in IST.  e.g. "26-27"
const financialYearCode = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);
  const year = Number(parts.find((x) => x.type === "year").value);
  const month = Number(parts.find((x) => x.type === "month").value);
  const start = month >= 4 ? year : year - 1;
  return `${String(start).slice(-2)}-${String(start + 1).slice(-2)}`;
};

// Plain running number: 001, 002, 003 ... 999, 1000. Never repeats (the number is unique in the database).
const nextInvoiceNumber = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "invoice-sequence" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return String(counter.seq).padStart(3, "0");
};

/**
 * Gives the order an invoice number/date if it does not have one yet.
 * Safe to call repeatedly: an existing number is never changed.
 */
const ensureInvoiceNumber = async (order) => {
  if (order.invoiceNumber) return order;

  const when = new Date();
  const invoiceNumber = await nextInvoiceNumber();

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, $or: [{ invoiceNumber: { $exists: false } }, { invoiceNumber: null }, { invoiceNumber: "" }] },
    { $set: { invoiceNumber, invoiceDate: when } },
    { new: true }
  );

  // Another request assigned a number first – use theirs.
  return updated || (await Order.findById(order._id));
};

/**
 * Builds the GST tax invoice PDF for a wholesale order.
 * @param {string|object} orderOrId
 * @param {object} [requester] req.user – a WHOLESALER can only fetch their own invoice
 */
const getWholesaleInvoicePdf = async (orderOrId, requester = null) => {
  let order = typeof orderOrId === "object" && orderOrId._id ? orderOrId : await Order.findById(orderOrId);
  if (!order) throw new ApiError(404, "Order not found");
  if (order.orderType !== "WHOLESALE") throw new ApiError(400, "GST tax invoice is available for wholesale orders only");

  if (requester?.role === "WHOLESALER" && String(order.wholesalerId) !== String(requester.id || requester._id)) {
    throw new ApiError(403, "You do not have access to this invoice");
  }

  order = await ensureInvoiceNumber(order);

  const wholesaler = order.wholesalerId ? await Wholesaler.findById(order.wholesalerId).lean() : null;
  const buyer = {
    name: order.buyerName || order.customerName || wholesaler?.name || "",
    gstin: order.buyerGstin || wholesaler?.gstin || "",
    address: order.buyerAddress || wholesaler?.address || "",
    mobile: order.customerMobile || wholesaler?.mobile || "",
  };

  const plain = order.toObject ? order.toObject() : order;
  const fallbackItems = plain.items?.length ? [] : await OrderItem.find({ orderId: order._id }).lean();

  const pdfBuffer = await createGstInvoicePdf(plain, buyer, fallbackItems);
  const safeNo = String(order.invoiceNumber).replace(/[^A-Za-z0-9-]+/g, "-");

  return {
    orderNumber: order.orderNumber,
    invoiceNumber: order.invoiceNumber,
    fileName: `Tax-Invoice-${safeNo}.pdf`,
    pdfBuffer,
  };
};

module.exports = { getWholesaleInvoicePdf, ensureInvoiceNumber, nextInvoiceNumber, financialYearCode };
