import React, { useEffect, useState, useCallback } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Typography,
} from "@mui/material";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";
import PaymentRoundedIcon from "@mui/icons-material/PaymentRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";

import { useNavigate, useParams } from "react-router-dom";

import {
  getPackagingOrder,
  updatePackagingStatus,
  downloadPackagingOrderBill,
} from "../../api/packaging.api";

// =====================================================
// PACKAGING WORKFLOW
// =====================================================

const PACKAGING_STEPS = [
  "ASSIGNED",
  "PACKING",
  "PACKED",
  "READY_FOR_DISPATCH",
];

const STEP_SHORT_LABELS = {
  ASSIGNED: "Assigned",
  PACKING: "Packing",
  PACKED: "Packed",
  READY_FOR_DISPATCH: "Ready",
};

const STATUS_LABELS = {
  ASSIGNED: "Assigned",
  PACKING: "Packing",
  PACKED: "Packed",
  READY_FOR_DISPATCH: "Ready for Dispatch",
};

const getStatusLabel = (status) =>
  STATUS_LABELS[status] || status || "Unknown";

// =====================================================
// TOKEN HELPER
// =====================================================

const getStoredToken = () =>
  localStorage.getItem("packagingToken") ||
  sessionStorage.getItem("packagingToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token") ||
  "";

// =====================================================
// FORMAT HELPERS
// =====================================================

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";

  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

// =====================================================
// RESPONSE NORMALIZATION
// =====================================================

const getOrderData = (response) => {
  const data = response?.data?.data ?? response?.data ?? {};

  if (data.order) {
    return {
      order: data.order,
      items: Array.isArray(data.items) ? data.items : [],
      assignment:
        data.assignment ||
        data.packagingAssignment ||
        data.packaging ||
        null,
    };
  }

  return {
    order: data,
    items: Array.isArray(data.items) ? data.items : [],
    assignment:
      data.assignment ||
      data.packagingAssignment ||
      data.packaging ||
      null,
  };
};

const getCustomer = (order) =>
  order?.customer || order?.user || order?.member || {};

const getDeliveryDetails = (order) =>
  order?.deliveryDetails ||
  order?.shippingAddress ||
  order?.deliveryAddress ||
  order?.address ||
  {};

const getCustomerName = (order) => {
  const customer = getCustomer(order);
  const delivery = getDeliveryDetails(order);

  return (
    delivery?.name ||
    customer?.name ||
    customer?.fullName ||
    order?.customerName ||
    "Customer"
  );
};

const getCustomerMobile = (order) => {
  const customer = getCustomer(order);
  const delivery = getDeliveryDetails(order);

  return (
    delivery?.mobile ||
    delivery?.phone ||
    customer?.mobile ||
    customer?.phone ||
    customer?.phoneNumber ||
    order?.customerMobile ||
    order?.mobile ||
    order?.phone ||
    ""
  );
};

const getCustomerEmail = (order) => {
  const customer = getCustomer(order);
  return customer?.email || order?.customerEmail || order?.email || "";
};

const getOrderNumber = (order) =>
  order?.orderNumber ||
  order?.orderId ||
  order?.number ||
  order?._id ||
  "—";

const getAddressLine = (address) => {
  if (!address) return "";
  if (typeof address === "string") return address;

  return [
    address.address,
    address.addressLine1,
    address.addressLine2,
    address.street,
    address.area,
    address.locality,
  ]
    .filter(Boolean)
    .join(", ");
};

const getItemName = (item) =>
  item?.productName ||
  item?.productId?.name ||
  item?.productId?.productName ||
  item?.name ||
  item?.product?.name ||
  item?.product?.title ||
  "Product";

const getItemImage = (item) => {
  const images = item?.productId?.images;

  if (Array.isArray(images) && images.length > 0) {
    const firstImage = images[0];
    return typeof firstImage === "string"
      ? firstImage
      : firstImage?.url || firstImage?.secure_url || "";
  }

  return (
    item?.image ||
    item?.imageUrl ||
    item?.product?.image ||
    item?.product?.images?.[0] ||
    ""
  );
};

const getItemQuantity = (item) => Number(item?.quantity ?? item?.qty ?? 1);

const getItemPrice = (item) => {
  const product = item?.productId;

  return (
    item?.unitPrice ??
    item?.price ??
    item?.sellingPrice ??
    product?.sellingPrice ??
    product?.price ??
    0
  );
};

const getItemTotal = (item) => {
  const explicitTotal = item?.total ?? item?.subtotal ?? item?.lineTotal;

  if (
    explicitTotal !== undefined &&
    explicitTotal !== null &&
    explicitTotal !== ""
  ) {
    return Number(explicitTotal);
  }

  return Number(getItemPrice(item)) * getItemQuantity(item);
};

const getFirstAvailableValue = (source, keys) => {
  for (const key of keys) {
    const value = source?.[key];
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }
  return null;
};

const getOrderPricing = (order, items, savedOrderTotal) => {
  const productSubtotalFromOrder = getFirstAvailableValue(order, [
    "productSubtotal",
    "itemsSubtotal",
    "subTotal",
    "subtotal",
  ]);

  const productSubtotal =
    productSubtotalFromOrder !== null
      ? Number(productSubtotalFromOrder)
      : items.length > 0
        ? items.reduce((sum, item) => sum + getItemTotal(item), 0)
        : null;

  const discount = getFirstAvailableValue(order, [
    "discountAmount",
    "discount",
    "totalDiscount",
  ]);

  const deliveryCharge = getFirstAvailableValue(order, [
    "deliveryCharge",
    "shippingCharge",
    "shippingCost",
  ]);

  const paymentMethod =
    order?.paymentMethod ||
    order?.payment?.method ||
    order?.paymentType ||
    null;

  return {
    productSubtotal:
      productSubtotal !== null && Number.isFinite(productSubtotal)
        ? productSubtotal
        : null,
    discount:
      discount !== null && Number.isFinite(Number(discount))
        ? Number(discount)
        : null,
    deliveryCharge:
      deliveryCharge !== null && Number.isFinite(Number(deliveryCharge))
        ? Number(deliveryCharge)
        : null,
    finalTotal:
      savedOrderTotal !== undefined &&
      savedOrderTotal !== null &&
      savedOrderTotal !== "" &&
      Number.isFinite(Number(savedOrderTotal))
        ? Number(savedOrderTotal)
        : null,
    paymentMethod,
  };
};

// =====================================================
// WHATSAPP
// =====================================================

const getWhatsAppNumber = (mobile) => {
  if (!mobile) return "";
  let number = String(mobile).replace(/\D/g, "");
  if (number.length === 10) {
    number = `91${number}`;
  }
  return number;
};

const getWhatsAppMessage = (order, status) => {
  const name = getCustomerName(order);
  const orderNumber = getOrderNumber(order);

  const messages = {
    ASSIGNED: `Hello ${name}, your Bhagyamma Hub order #${orderNumber} has been assigned for processing. We will keep you updated.`,
    PACKING: `Hello ${name}, your Bhagyamma Hub order #${orderNumber} is currently being packed.`,
    PACKED: `Hello ${name}, your Bhagyamma Hub order #${orderNumber} has been packed successfully and is being prepared for dispatch.`,
    READY_FOR_DISPATCH: `Hello ${name}, your Bhagyamma Hub order #${orderNumber} is ready for dispatch.`,
  };

  return messages[status] || "";
};

const openWhatsApp = (order, status) => {
  const mobile = getWhatsAppNumber(getCustomerMobile(order));
  if (!mobile) {
    window.alert("Customer WhatsApp number is not available.");
    return;
  }

  const message = getWhatsAppMessage(order, status);
  if (!message) return;

  window.open(
    `https://wa.me/${mobile}?text=${encodeURIComponent(message)}`,
    "_blank",
    "noopener,noreferrer"
  );
};

// =====================================================
// MAIN COMPONENT
// =====================================================

const PackagingOrderDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [assignment, setAssignment] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [billLoading, setBillLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =================================================
  // LOAD ORDER
  // =================================================

  const loadOrder = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        setError("");

        const token = getStoredToken();
        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await getPackagingOrder(id, token);
        const data = getOrderData(response);

        setOrder(data.order || null);
        setItems(data.items || []);
        setAssignment(data.assignment || null);
      } catch (err) {
        console.error("Packaging order details error:", err);

        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem("packagingToken");
          localStorage.removeItem("packagingUser");
          sessionStorage.removeItem("packagingToken");
          navigate("/login", { replace: true });
          return;
        }

        setError(
          err?.response?.data?.message || "Unable to load order details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, navigate]
  );

  useEffect(() => {
    if (id) loadOrder();
  }, [id, loadOrder]);

  // =================================================
  // DOWNLOAD ORDER BILL PDF
  // =================================================

  const handleDownloadBill = async () => {
    if (!order?._id) {
      setError("Order ID is missing.");
      return;
    }

    try {
      setBillLoading(true);
      setError("");

      const token = getStoredToken();
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      const response = await downloadPackagingOrderBill(order._id, token);
      const blob = new Blob([response.data], { type: "application/pdf" });

      const contentType = String(
        response.headers?.["content-type"] || ""
      ).toLowerCase();

      if (
        blob.size === 0 ||
        (contentType && !contentType.includes("application/pdf"))
      ) {
        throw new Error(
          "The server did not return a valid PDF. Please try again."
        );
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeOrderNumber = String(getOrderNumber(order)).replace(
        /[\\/:*?"<>|\r\n]/g,
        "_"
      );

      link.href = url;
      link.download = `Bhagyamma-Hub-${safeOrderNumber}-Bill.pdf`;
      link.style.display = "none";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1500);
    } catch (err) {
      console.error("Bill download failed:", err);

      let message =
        err?.message || "Unable to download the order bill. Please try again.";

      if (err?.response?.status === 401) {
        localStorage.removeItem("packagingToken");
        localStorage.removeItem("packagingUser");
        sessionStorage.removeItem("packagingToken");
        navigate("/login", { replace: true });
        return;
      }

      if (err?.response?.status === 403) {
        message = "This order is not assigned to your account.";
      } else if (err?.response?.status === 404) {
        message = "Order or bill not found.";
      } else if (err?.response?.status >= 500) {
        message =
          "The server could not generate the order bill. Please try again.";
      } else if (!err?.response && !err?.message) {
        message = "Network error while downloading the order bill.";
      }

      setError(message);
    } finally {
      setBillLoading(false);
    }
  };

  // =================================================
  // PACKAGING STATUS
  // =================================================

  const currentStatus =
    assignment?.status || order?.packagingStatus || "ASSIGNED";

  const currentStep = Math.max(PACKAGING_STEPS.indexOf(currentStatus), 0);

  const nextStatus =
    currentStep < PACKAGING_STEPS.length - 1
      ? PACKAGING_STEPS[currentStep + 1]
      : null;

  // =================================================
  // UPDATE STATUS
  // =================================================

  const handleStatusUpdate = async (sendWhatsApp = false) => {
    if (!nextStatus || updating) return;

    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      const token = getStoredToken();
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      await updatePackagingStatus(id, nextStatus, token);

      if (sendWhatsApp) {
        openWhatsApp(order, nextStatus);
      }

      setSuccess(
        `Order moved to "${getStatusLabel(nextStatus)}" successfully.` +
          (sendWhatsApp ? " WhatsApp message opened." : "")
      );

      await loadOrder(true);
    } catch (err) {
      console.error("Update packaging status error:", err);
      setError(
        err?.response?.data?.message || "Unable to update packaging status."
      );
    } finally {
      setUpdating(false);
    }
  };

  // =================================================
  // LOADING / ERROR
  // =================================================

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: 320,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress size={26} color="success" />
      </Box>
    );
  }

  if (!order) {
    return (
      <Box>
        <Button
          size="small"
          startIcon={<ArrowBackRoundedIcon fontSize="small" />}
          onClick={() => navigate("/packaging/orders")}
          sx={{ textTransform: "none", fontWeight: 700, fontSize: "12px" }}
        >
          Back to Orders
        </Button>

        <Alert severity="error" sx={{ mt: 1.5, fontSize: "12px" }}>
          {error || "Order details are not available."}
        </Alert>
      </Box>
    );
  }

  // =================================================
  // DISPLAY DATA
  // =================================================

  const customerName = getCustomerName(order);
  const customerMobile = getCustomerMobile(order);
  const customerEmail = getCustomerEmail(order);
  const delivery = getDeliveryDetails(order);
  const addressText = getAddressLine(delivery);
  const orderNumber = getOrderNumber(order);

  const paymentStatus =
    order?.paymentStatus || order?.payment?.status || "—";

  const orderTotal =
    order?.finalAmount ??
    order?.grandTotal ??
    order?.totalAmount ??
    order?.total ??
    order?.orderTotal;

  const pricing = getOrderPricing(order, items, orderTotal);

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: "100%",
        pb: 2,
        boxSizing: "border-box",
        overflowX: "hidden",
      }}
    >
      {/* COMPACT HEADER */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
        sx={{ mb: 1.5 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Button
            size="small"
            startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 15 }} />}
            onClick={() => navigate("/packaging/orders")}
            sx={{
              mb: 0.25,
              ml: -0.75,
              minHeight: "24px !important",
              py: 0,
              textTransform: "none",
              fontWeight: 700,
              fontSize: "11.5px",
              color: "#475569",
            }}
          >
            Back to Orders
          </Button>

          <Typography
            fontWeight={800}
            sx={{
              fontSize: { xs: "16px", sm: "20px" },
              color: "#0F172A",
              lineHeight: 1.2,
              wordBreak: "break-word",
            }}
          >
            Order #{orderNumber}
          </Typography>
        </Box>

        <Button
          size="small"
          variant="outlined"
          color="success"
          startIcon={
            refreshing ? (
              <CircularProgress size={13} color="inherit" />
            ) : (
              <RefreshRoundedIcon sx={{ fontSize: 15 }} />
            )
          }
          onClick={() => loadOrder(true)}
          disabled={refreshing}
          sx={{
            minHeight: "28px !important",
            borderRadius: "999px",
            textTransform: "none",
            fontWeight: 700,
            fontSize: "11px",
            px: 1.5,
            flexShrink: 0,
          }}
        >
          Refresh
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 1.25, py: 0.25, fontSize: "11.5px", borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 1.25, py: 0.25, fontSize: "11.5px", borderRadius: 2 }}>
          {success}
        </Alert>
      )}

      {/* PACKAGING STATUS */}
      <Card
        sx={{
          borderRadius: 2.5,
          mb: 1.5,
          border: "1px solid #E2E8F0",
          bgcolor: "#FFFFFF",
        }}
        elevation={0}
      >
        <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            gap={1}
            sx={{ mb: 1.5 }}
          >
            <Box>
              <Typography fontWeight={800} sx={{ fontSize: "13px", color: "#0F172A" }}>
                Packaging Status
              </Typography>
              <Typography sx={{ fontSize: "11px", color: "#64748B" }}>
                Stage: <strong>{getStatusLabel(currentStatus)}</strong>
              </Typography>
            </Box>

            <Chip
              size="small"
              label={getStatusLabel(currentStatus)}
              icon={
                currentStatus === "PACKED" ? (
                  <CheckCircleRoundedIcon sx={{ fontSize: "14px !important" }} />
                ) : (
                  <Inventory2RoundedIcon sx={{ fontSize: "14px !important" }} />
                )
              }
              sx={{
                height: 23,
                fontWeight: 700,
                fontSize: "10.5px",
                color: "#6A1B9A",
                bgcolor: "rgba(106,27,154,0.10)",
              }}
            />
          </Stack>

          <Stepper
            activeStep={currentStep}
            alternativeLabel
            sx={{
              "& .MuiStepLabel-label": {
                fontSize: { xs: "9.5px", sm: "11.5px" },
                fontWeight: 700,
                mt: 0.5,
              },
              "& .MuiStepIcon-root": {
                fontSize: { xs: 18, sm: 22 },
              },
            }}
          >
            {PACKAGING_STEPS.map((step) => (
              <Step key={step}>
                <StepLabel>{STEP_SHORT_LABELS[step]}</StepLabel>
              </Step>
            ))}
          </Stepper>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            sx={{ mt: 1.75 }}
          >
            {nextStatus ? (
              <>
                <Button
                  fullWidth
                  size="small"
                  variant="outlined"
                  startIcon={
                    updating ? (
                      <CircularProgress size={13} />
                    ) : (
                      <CheckCircleRoundedIcon sx={{ fontSize: 15 }} />
                    )
                  }
                  onClick={() => handleStatusUpdate(false)}
                  disabled={updating}
                  sx={{
                    minHeight: "32px !important",
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: "11.5px",
                  }}
                >
                  {updating
                    ? "Updating..."
                    : `Mark as ${getStatusLabel(nextStatus)}`}
                </Button>

                <Button
                  fullWidth
                  size="small"
                  variant="contained"
                  startIcon={<WhatsAppIcon sx={{ fontSize: 15 }} />}
                  onClick={() => handleStatusUpdate(true)}
                  disabled={updating || !customerMobile}
                  sx={{
                    minHeight: "32px !important",
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: "11.5px",
                    bgcolor: "#25D366",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#128C7E", boxShadow: "none" },
                  }}
                >
                  Update & WhatsApp
                </Button>
              </>
            ) : (
              <Alert
                severity="success"
                sx={{ width: "100%", py: 0.25, fontSize: "11.5px", borderRadius: 2 }}
              >
                This order is ready for dispatch. Packaging workflow is complete.
              </Alert>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* CUSTOMER AND DELIVERY */}
      <Grid container spacing={1.5} sx={{ mb: 1.5 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              height: "100%",
              borderRadius: 2.5,
              border: "1px solid #E2E8F0",
              bgcolor: "#FFFFFF",
            }}
            elevation={0}
          >
            <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
              <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1 }}>
                <PersonRoundedIcon color="secondary" sx={{ fontSize: 17 }} />
                <Typography fontWeight={800} sx={{ fontSize: "13px" }}>
                  Customer Details
                </Typography>
              </Stack>

              <Stack spacing={0.75}>
                <Box>
                  <Typography sx={{ fontSize: "10px", color: "#64748B" }}>Name</Typography>
                  <Typography fontWeight={700} sx={{ fontSize: "12px" }}>
                    {customerName}
                  </Typography>
                </Box>

                <Box>
                  <Typography sx={{ fontSize: "10px", color: "#64748B" }}>Mobile</Typography>
                  <Typography fontWeight={600} sx={{ fontSize: "12px" }}>
                    {customerMobile || "—"}
                  </Typography>
                </Box>

                {customerEmail && (
                  <Box>
                    <Typography sx={{ fontSize: "10px", color: "#64748B" }}>Email</Typography>
                    <Typography sx={{ fontSize: "11.5px" }}>{customerEmail}</Typography>
                  </Box>
                )}

                <Button
                  fullWidth
                  size="small"
                  variant="contained"
                  startIcon={<WhatsAppIcon sx={{ fontSize: 15 }} />}
                  disabled={!customerMobile}
                  onClick={() => openWhatsApp(order, currentStatus)}
                  sx={{
                    mt: 0.5,
                    minHeight: "30px !important",
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: "11.5px",
                    bgcolor: "#25D366",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#128C7E", boxShadow: "none" },
                  }}
                >
                  WhatsApp Customer
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              height: "100%",
              borderRadius: 2.5,
              border: "1px solid #E2E8F0",
              bgcolor: "#FFFFFF",
            }}
            elevation={0}
          >
            <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
              <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1 }}>
                <LocationOnRoundedIcon color="secondary" sx={{ fontSize: 17 }} />
                <Typography fontWeight={800} sx={{ fontSize: "13px" }}>
                  Delivery Details
                </Typography>
              </Stack>

              <Stack spacing={0.75}>
                <Box>
                  <Typography sx={{ fontSize: "10px", color: "#64748B" }}>Delivery Name</Typography>
                  <Typography fontWeight={700} sx={{ fontSize: "12px" }}>
                    {delivery?.name || customerName}
                  </Typography>
                </Box>

                <Box>
                  <Typography sx={{ fontSize: "10px", color: "#64748B" }}>Address</Typography>
                  <Typography sx={{ fontSize: "11.5px", lineHeight: 1.45 }}>
                    {[
                      addressText,
                      delivery?.city,
                      delivery?.state,
                      delivery?.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </Typography>
                </Box>

                <Box>
                  <Typography sx={{ fontSize: "10px", color: "#64748B" }}>Mobile</Typography>
                  <Typography fontWeight={600} sx={{ fontSize: "12px" }}>
                    {delivery?.mobile || customerMobile || "—"}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ORDER INFORMATION AND DOWNLOAD BILL */}
      <Card
        sx={{
          borderRadius: 2.5,
          mb: 1.5,
          border: "1px solid #E2E8F0",
          bgcolor: "#FFFFFF",
        }}
        elevation={0}
      >
        <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1 }}>
            <PaymentRoundedIcon color="secondary" sx={{ fontSize: 17 }} />
            <Typography fontWeight={800} sx={{ fontSize: "13px" }}>
              Order Information
            </Typography>
          </Stack>

          <Grid container spacing={1.25}>
            <Grid size={{ xs: 4 }}>
              <Typography sx={{ fontSize: "10px", color: "#64748B" }}>
                Order No
              </Typography>
              <Typography fontWeight={700} sx={{ fontSize: "11.5px", wordBreak: "break-word" }}>
                #{orderNumber}
              </Typography>
            </Grid>

            <Grid size={{ xs: 4 }}>
              <Typography sx={{ fontSize: "10px", color: "#64748B" }}>
                Payment
              </Typography>
              <Typography fontWeight={700} sx={{ fontSize: "11.5px" }}>
                {paymentStatus}
              </Typography>
            </Grid>

            <Grid size={{ xs: 4 }}>
              <Typography sx={{ fontSize: "10px", color: "#64748B" }}>
                Total
              </Typography>
              <Typography fontWeight={800} sx={{ fontSize: "12px", color: "#245B35" }}>
                {formatCurrency(orderTotal)}
              </Typography>
            </Grid>
          </Grid>

          <Divider sx={{ my: 1.25 }} />

          <Button
            fullWidth
            size="small"
            variant="contained"
            startIcon={
              billLoading ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <DownloadRoundedIcon sx={{ fontSize: 16 }} />
              )
            }
            onClick={handleDownloadBill}
            disabled={billLoading || !order?._id}
            sx={{
              minHeight: "34px !important",
              bgcolor: "#245b35",
              color: "#ffffff",
              borderRadius: 2,
              fontWeight: 700,
              fontSize: "12px",
              textTransform: "none",
              boxShadow: "none",
              "&:hover": { bgcolor: "#194528", boxShadow: "none" },
            }}
          >
            {billLoading
              ? "Generating Order Bill..."
              : "Download Order Bill PDF"}
          </Button>
        </CardContent>
      </Card>

      {/* PRODUCTS */}
      <Card
        sx={{
          borderRadius: 2.5,
          mb: 1.5,
          border: "1px solid #E2E8F0",
          bgcolor: "#FFFFFF",
        }}
        elevation={0}
      >
        <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
          <Typography fontWeight={800} sx={{ fontSize: "13px", mb: 1 }}>
            Products ({items.length})
          </Typography>

          {items.length > 0 ? (
            <Stack spacing={1}>
              {items.map((item, index) => {
                const name = getItemName(item);
                const image = getItemImage(item);
                const quantity = getItemQuantity(item);
                const price = getItemPrice(item);
                const itemTotal = getItemTotal(item);

                return (
                  <Paper
                    key={item?._id || item?.id || index}
                    elevation={0}
                    sx={{
                      p: 1,
                      border: "1px solid #F1F5F9",
                      bgcolor: "#F8FAFC",
                      borderRadius: 2,
                    }}
                  >
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box
                        sx={{
                          width: 46,
                          height: 46,
                          borderRadius: 1.5,
                          overflow: "hidden",
                          bgcolor: "#FFFFFF",
                          border: "1px solid #E2E8F0",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {image ? (
                          <Box
                            component="img"
                            src={image}
                            alt={name}
                            sx={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <Inventory2RoundedIcon sx={{ fontSize: 18, color: "#94A3B8" }} />
                        )}
                      </Box>

                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography fontWeight={700} sx={{ fontSize: "12px", lineHeight: 1.25 }}>
                          {name}
                        </Typography>
                        <Typography sx={{ fontSize: "10.5px", color: "#64748B", mt: 0.2 }}>
                          Qty: <strong>{quantity}</strong> × {formatCurrency(price)}
                        </Typography>
                      </Box>

                      <Typography fontWeight={800} sx={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                        {formatCurrency(itemTotal)}
                      </Typography>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          ) : (
            <Alert severity="info" sx={{ py: 0.25, fontSize: "11px" }}>
              No product details are available for this order.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* ORDER PRICE BREAKDOWN */}
      <Card
        sx={{
          borderRadius: 2.5,
          mb: 1.5,
          border: "1px solid #E2E8F0",
          bgcolor: "#FFFFFF",
        }}
        elevation={0}
      >
        <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1 }}>
            <PaymentRoundedIcon color="secondary" sx={{ fontSize: 17 }} />
            <Typography fontWeight={800} sx={{ fontSize: "13px" }}>
              Order Price Breakdown
            </Typography>
          </Stack>

          <Stack spacing={0.75}>
            <Stack direction="row" justifyContent="space-between">
              <Typography sx={{ fontSize: "11.5px", color: "#64748B" }}>
                Product Subtotal
              </Typography>
              <Typography fontWeight={700} sx={{ fontSize: "11.5px" }}>
                {formatCurrency(pricing.productSubtotal)}
              </Typography>
            </Stack>

            <Stack direction="row" justifyContent="space-between">
              <Typography sx={{ fontSize: "11.5px", color: "#64748B" }}>
                Discount
              </Typography>
              <Typography fontWeight={700} color="success.main" sx={{ fontSize: "11.5px" }}>
                {pricing.discount !== null
                  ? `−${formatCurrency(pricing.discount)}`
                  : "Not available"}
              </Typography>
            </Stack>

            <Stack direction="row" justifyContent="space-between">
              <Typography sx={{ fontSize: "11.5px", color: "#64748B" }}>
                Delivery / Shipping
              </Typography>
              <Typography fontWeight={700} sx={{ fontSize: "11.5px" }}>
                {formatCurrency(pricing.deliveryCharge)}
              </Typography>
            </Stack>

            <Divider sx={{ my: 0.5 }} />

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography fontWeight={800} sx={{ fontSize: "12.5px" }}>
                Final Order Total
              </Typography>
              <Typography fontWeight={900} sx={{ fontSize: "15px", color: "#245b35" }}>
                {formatCurrency(pricing.finalTotal)}
              </Typography>
            </Stack>

            <Divider sx={{ my: 0.5 }} />

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography sx={{ fontSize: "11.5px", color: "#64748B" }}>
                Payment Method
              </Typography>
              <Typography
                fontWeight={700}
                sx={{ fontSize: "11.5px", textTransform: "capitalize" }}
              >
                {pricing.paymentMethod || "Not available"}
              </Typography>
            </Stack>

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography sx={{ fontSize: "11.5px", color: "#64748B" }}>
                Payment Status
              </Typography>
              <Chip
                size="small"
                label={paymentStatus}
                color={
                  String(paymentStatus).toLowerCase() === "paid"
                    ? "success"
                    : "warning"
                }
                variant="outlined"
                sx={{ height: 20, fontSize: "10px", fontWeight: 700 }}
              />
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* WHATSAPP STATUS UPDATES */}
      <Card
        sx={{
          borderRadius: 2.5,
          mb: 1.5,
          border: "1px solid #E2E8F0",
          bgcolor: "#FFFFFF",
        }}
        elevation={0}
      >
        <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
          <Typography fontWeight={800} sx={{ fontSize: "13px" }}>
            WhatsApp Customer Updates
          </Typography>

          <Typography sx={{ fontSize: "11px", color: "#64748B", mt: 0.25, mb: 1.25 }}>
            Send a WhatsApp update for each packaging stage.
          </Typography>

          <Stack spacing={0.85}>
            {PACKAGING_STEPS.map((step) => {
              const stepIndex = PACKAGING_STEPS.indexOf(step);
              const isCurrent = currentStatus === step;
              const isCompleted = currentStep > stepIndex;

              return (
                <Box
                  key={step}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1,
                    px: 1.25,
                    py: 0.9,
                    borderRadius: 2,
                    border: "1px solid #E2E8F0",
                    bgcolor: isCurrent ? "rgba(37,211,102,0.06)" : "#F8FAFC",
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                    {isCompleted ? (
                      <CheckCircleRoundedIcon color="secondary" sx={{ fontSize: 17 }} />
                    ) : (
                      <Inventory2RoundedIcon
                        sx={{ fontSize: 17, color: isCurrent ? "#25D366" : "#94A3B8" }}
                      />
                    )}

                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700} sx={{ fontSize: "11.5px", lineHeight: 1.2 }}>
                        {getStatusLabel(step)}
                      </Typography>
                      <Typography sx={{ fontSize: "10px", color: "#64748B" }}>
                        {isCurrent
                          ? "Current stage"
                          : isCompleted
                            ? "Completed"
                            : "Upcoming"}
                      </Typography>
                    </Box>
                  </Stack>

                  <Button
                    size="small"
                    variant={isCurrent ? "contained" : "outlined"}
                    startIcon={<WhatsAppIcon sx={{ fontSize: "13px !important" }} />}
                    disabled={!customerMobile}
                    onClick={() => openWhatsApp(order, step)}
                    sx={{
                      minHeight: "26px !important",
                      px: 1.25,
                      py: 0,
                      borderRadius: "999px",
                      textTransform: "none",
                      fontWeight: 700,
                      fontSize: "10.5px",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                      boxShadow: "none",
                      color: isCurrent ? "#ffffff" : "#128C7E",
                      bgcolor: isCurrent ? "#25D366" : "transparent",
                      borderColor: "#25D366",
                      "&:hover": {
                        bgcolor: "#128C7E",
                        color: "#ffffff",
                        borderColor: "#128C7E",
                        boxShadow: "none",
                      },
                    }}
                  >
                    WhatsApp
                  </Button>
                </Box>
              );
            })}
          </Stack>
        </CardContent>
      </Card>

      {/* PACKAGING TIMELINE */}
      {assignment && (
        <Card
          sx={{
            borderRadius: 2.5,
            border: "1px solid #E2E8F0",
            bgcolor: "#FFFFFF",
          }}
          elevation={0}
        >
          <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
            <Typography fontWeight={800} sx={{ fontSize: "13px", mb: 1 }}>
              Packaging Timeline
            </Typography>

            <Stack spacing={0.85}>
              {[
                { label: "Assigned", date: assignment?.assignedAt },
                { label: "Packing Started", date: assignment?.packingStartedAt },
                { label: "Packed", date: assignment?.packedAt },
                { label: "Ready for Dispatch", date: assignment?.readyForDispatchAt },
              ].map((entry) => (
                <Stack
                  key={entry.label}
                  direction="row"
                  spacing={1}
                  alignItems="center"
                >
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: entry.date ? "#6A1B9A" : "#CBD5E1",
                      flexShrink: 0,
                    }}
                  />

                  <Typography sx={{ flexGrow: 1, fontSize: "11.5px", fontWeight: 600 }}>
                    {entry.label}
                  </Typography>

                  <Typography sx={{ fontSize: "10.5px", color: "#64748B" }}>
                    {formatDate(entry.date)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default PackagingOrderDetails;