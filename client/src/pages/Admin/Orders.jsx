import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";

import { CheckCircle, Download, Visibility } from "@mui/icons-material";

import {
  getAdminOrders,
  updateOrderStatus,
  updatePaymentStatus,
} from "../../services/order.service";

import {
  assignPackagingOrder,
  getPackagingStaff,
} from "../../api/packaging.api";

import { downloadWholesaleInvoice } from "../../services/invoice.service";

const ORDER_STATUSES = [
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
];

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updating, setUpdating] = useState(false);

  const [packagingStaff, setPackagingStaff] = useState([]);
  const [packagingLoading, setPackagingLoading] = useState(false);

  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [orderToAssign, setOrderToAssign] = useState(null);
  const [selectedPackagingStaff, setSelectedPackagingStaff] = useState("");
  const [assigningOrder, setAssigningOrder] = useState(false);

  useEffect(() => {
    loadOrders();
    loadPackagingStaff();
  }, []);

  const handleDownloadInvoice = async (order) => {
    try {
      await downloadWholesaleInvoice(
        order._id,
        order.invoiceNumber || order.orderNumber
      );
    } catch (err) {
      setError("Unable to download the GST invoice. Please try again.");
    }
  };

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAdminOrders();

      let adminOrders = [];
      if (Array.isArray(response)) {
        adminOrders = response;
      } else if (Array.isArray(response?.orders)) {
        adminOrders = response.orders;
      } else if (Array.isArray(response?.data)) {
        adminOrders = response.data;
      } else if (Array.isArray(response?.data?.orders)) {
        adminOrders = response.data.orders;
      }

      setOrders(adminOrders);
    } catch (err) {
      console.error("ADMIN ORDERS ERROR:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadPackagingStaff = async () => {
    try {
      setPackagingLoading(true);
      const response = await getPackagingStaff();
      const rawData = response?.data?.data ?? response?.data ?? response;
      const staff = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.staff)
          ? rawData.staff
          : [];

      setPackagingStaff(staff.filter((member) => member?.isActive !== false));
    } catch (err) {
      console.error("PACKAGING STAFF ERROR:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load Packaging Team."
      );
    } finally {
      setPackagingLoading(false);
    }
  };

  const openAssignDialog = (order) => {
    setOrderToAssign(order);
    setSelectedPackagingStaff(
      order?.packagingAssignment?.staff?._id ||
        order?.packagingAssignment?.staff?.id ||
        order?.packagingAssignment?.staff ||
        ""
    );
    setAssignDialogOpen(true);
  };

  const closeAssignDialog = () => {
    if (assigningOrder) return;
    setAssignDialogOpen(false);
    setOrderToAssign(null);
    setSelectedPackagingStaff("");
  };

  const handleAssignPackaging = async () => {
    if (!orderToAssign?._id) {
      setError("Order not found.");
      return;
    }
    if (!selectedPackagingStaff) {
      setError("Please select a Packaging Team.");
      return;
    }

    try {
      setAssigningOrder(true);
      setError("");

      const response = await assignPackagingOrder(
        orderToAssign._id,
        selectedPackagingStaff
      );

      const assignment = response?.data?.data ?? response?.data ?? response;
      const assignedStaff =
        assignment?.staff ||
        packagingStaff.find(
          (staff) =>
            String(staff?._id || staff?.id) === String(selectedPackagingStaff)
        );

      const packagingAssignment = {
        ...assignment,
        staff: assignedStaff || assignment?.staff,
      };

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderToAssign._id
            ? { ...order, packagingAssignment }
            : order
        )
      );

      setSelectedOrder((previous) =>
        previous?._id === orderToAssign._id
          ? { ...previous, packagingAssignment }
          : previous
      );

      setAssignDialogOpen(false);
      setOrderToAssign(null);
      setSelectedPackagingStaff("");
    } catch (err) {
      console.error("ASSIGN PACKAGING ERROR:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to assign Packaging Team."
      );
    } finally {
      setAssigningOrder(false);
    }
  };

  const handlePaymentStatus = async (orderId, paymentStatus) => {
    try {
      setUpdating(true);
      setError("");

      const response = await updatePaymentStatus(orderId, paymentStatus);
      const updatedOrder = response?.data?.data || response?.data || response;

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId ? { ...order, ...updatedOrder } : order
        )
      );

      setSelectedOrder((previous) =>
        previous?._id === orderId ? { ...previous, ...updatedOrder } : previous
      );
    } catch (err) {
      console.error("UPDATE PAYMENT STATUS ERROR:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update payment status."
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      setUpdating(true);
      setError("");

      const response = await updateOrderStatus(orderId, status);
      const updatedOrder = response?.data?.data || response?.data || response;

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId ? { ...order, ...updatedOrder } : order
        )
      );

      setSelectedOrder((previous) =>
        previous?._id === orderId ? { ...previous, ...updatedOrder } : previous
      );
    } catch (err) {
      console.error("UPDATE ORDER STATUS ERROR:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update order status."
      );
    } finally {
      setUpdating(false);
    }
  };

  const statusColor = (status) => {
    switch (String(status || "").toUpperCase()) {
      case "DELIVERED":
        return "success";
      case "CANCELLED":
        return "error";
      case "SHIPPED":
        return "info";
      case "CONFIRMED":
      case "PACKED":
        return "primary";
      case "PLACED":
      default:
        return "warning";
    }
  };

  const paymentColor = (status) => {
    switch (String(status || "").toUpperCase()) {
      case "PAID":
        return "success";
      case "FAILED":
      case "REFUNDED":
        return "error";
      case "PENDING":
      default:
        return "warning";
    }
  };

  const formatDate = (date) => {
    if (!date) return "-";
    try {
      return new Date(date).toLocaleString("en-IN");
    } catch {
      return "-";
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "200px",
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress color="success" size={26} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", xl: "1400px" },
        minWidth: 0,
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
        px: { xs: 1.25, sm: 2, md: 2.5, lg: 1 },
        pt: { xs: 1.25, sm: 1.75, md: 2 },
        pb: { xs: 3, sm: 4 },
      }}
    >
      <Typography
        component="h1"
        sx={{
          fontSize: { xs: "21px", sm: "24px", md: "28px" },
          lineHeight: 1.25,
          fontWeight: 700,
          color: "#292929",
          m: 0,
          mb: { xs: 1.5, sm: 2, md: 2.5 },
        }}
      >
        Orders ({orders.length})
      </Typography>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 1.75, fontSize: { xs: "12px", sm: "13px" } }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {orders.length === 0 ? (
        <Card
          elevation={0}
          sx={{
            border: "1px solid #E0E0E0",
            borderRadius: { xs: "10px", sm: "12px" },
          }}
        >
          <CardContent sx={{ py: { xs: 4, sm: 5 }, textAlign: "center" }}>
            <Typography
              color="text.secondary"
              sx={{ fontSize: { xs: "13px", sm: "14px" } }}
            >
              No orders found.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Box
          sx={{
            width: "100%",
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "repeat(2, minmax(0, 1fr))",
            },
            gap: { xs: 1.25, sm: 1.75, md: 2 },
          }}
        >
          {orders.map((order) => (
            <Card
              key={order._id}
              elevation={0}
              sx={{
                width: "100%",
                maxWidth: "100%",
                display: "flex",
                flexDirection: "column",
                border: "1px solid #E2E2E2",
                borderRadius: { xs: "14px", sm: "16px", md: "18px" },
                backgroundColor: "#FFFFFF",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                overflow: "hidden",
              }}
            >
              <CardContent
                sx={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  p: { xs: "14px !important", sm: "18px !important" },
                }}
              >
                {/* TOP ORDER INFO */}
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 1.25,
                    mb: 1.25,
                  }}
                >
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography
                      sx={{
                        fontSize: { xs: "15px", sm: "16.5px" },
                        lineHeight: 1.25,
                        fontWeight: 700,
                        color: "#292929",
                        wordBreak: "break-word",
                        mb: 0.4,
                      }}
                    >
                      {order.orderNumber || "Order"}
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: { xs: "13.5px", sm: "14.5px" },
                        color: "#333333",
                        wordBreak: "break-word",
                      }}
                    >
                      {order.customerName || "Customer"}
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: { xs: "12.5px", sm: "13.5px" },
                        color: "text.secondary",
                        mt: 0.25,
                      }}
                    >
                      {order.customerMobile || "-"}
                    </Typography>

                    <Chip
                      size="small"
                      label={order.orderType || "ORDER"}
                      sx={{
                        mt: 0.75,
                        height: 22,
                        fontSize: "10.5px",
                        backgroundColor: "#EEEEEE",
                      }}
                    />
                  </Box>

                  <Box sx={{ flexShrink: 0, textAlign: "right" }}>
                    <Typography
                      sx={{
                        fontSize: { xs: "11px", sm: "12px" },
                        color: "text.secondary",
                        mb: 0.25,
                      }}
                    >
                      Amount
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: { xs: "16px", sm: "18px" },
                        fontWeight: 700,
                        color: "#43A047",
                      }}
                    >
                      ₹{Number(order.finalAmount || 0).toLocaleString("en-IN")}
                    </Typography>
                  </Box>
                </Box>

                <Divider sx={{ mb: 1.25 }} />

                {/* STATUS SECTION */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 1.25,
                    mb: 1.5,
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontSize: { xs: "11px", sm: "12px" },
                        color: "text.secondary",
                        mb: 0.5,
                      }}
                    >
                      Payment
                    </Typography>
                    <Chip
                      size="small"
                      label={order.paymentStatus || "PENDING"}
                      color={paymentColor(order.paymentStatus)}
                      sx={{ height: 24, fontSize: "10.5px", fontWeight: 600 }}
                    />
                  </Box>

                  <Box>
                    <Typography
                      sx={{
                        fontSize: { xs: "11px", sm: "12px" },
                        color: "text.secondary",
                        mb: 0.5,
                      }}
                    >
                      Order Status
                    </Typography>
                    <Chip
                      size="small"
                      label={order.status || "PLACED"}
                      color={statusColor(order.status)}
                      sx={{ height: 24, fontSize: "10.5px", fontWeight: 600 }}
                    />
                  </Box>
                </Box>

                {/* ACTION BUTTONS */}
                <Box
                  sx={{
                    mt: "auto",
                    display: "flex",
                    flexDirection: { xs: "column", sm: "row" },
                    gap: 1,
                  }}
                >
                  <Button
                    variant="outlined"
                    startIcon={<Visibility sx={{ fontSize: 17 }} />}
                    onClick={() => setSelectedOrder(order)}
                    sx={{
                      flex: 1,
                      minHeight: 36,
                      borderRadius: "9px",
                      borderColor: "#A5D6A7",
                      color: "#2E7D32",
                      textTransform: "none",
                      fontSize: { xs: "12px", sm: "13px" },
                      fontWeight: 600,
                      "&:hover": {
                        borderColor: "#66BB6A",
                        backgroundColor: "#F1F8F1",
                      },
                    }}
                  >
                    View Details
                  </Button>

                  {order.orderType === "WHOLESALE" && (
                    <Button
                      variant="outlined"
                      startIcon={<Download sx={{ fontSize: 17 }} />}
                      onClick={() => handleDownloadInvoice(order)}
                      sx={{
                        flex: 1,
                        minHeight: 36,
                        borderRadius: "9px",
                        borderColor: "#A5D6A7",
                        color: "#2E7D32",
                        textTransform: "none",
                        fontSize: { xs: "12px", sm: "13px" },
                        fontWeight: 600,
                      }}
                    >
                      GST Invoice
                    </Button>
                  )}

                  <Button
                    variant="contained"
                    onClick={() => openAssignDialog(order)}
                    disabled={
                      order.status === "CANCELLED" ||
                      order.status === "DELIVERED" ||
                      order.status === "SHIPPED"
                    }
                    sx={{
                      flex: 1,
                      minHeight: 36,
                      borderRadius: "9px",
                      background: "linear-gradient(135deg, #14532d, #16a34a)",
                      textTransform: "none",
                      fontSize: { xs: "12px", sm: "13px" },
                      fontWeight: 600,
                      "&:hover": {
                        background: "linear-gradient(135deg, #166534, #15803d)",
                      },
                    }}
                  >
                    {order?.packagingAssignment?.staff?.name
                      ? "Change Packaging"
                      : "Assign Packaging"}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      {/* ORDER DETAILS DIALOG */}
      <Dialog
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        fullWidth
        maxWidth="md"
        PaperProps={{
          sx: {
            m: { xs: 1.5, sm: 2.5 },
            width: { xs: "calc(100% - 24px)", sm: "100%" },
            maxHeight: "calc(100% - 24px)",
            borderRadius: { xs: "14px", sm: "16px" },
          },
        }}
      >
        {selectedOrder && (
          <>
            <DialogTitle
              sx={{
                p: { xs: "14px 16px", sm: "18px 24px" },
                fontSize: { xs: "18px", sm: "20px" },
                fontWeight: 700,
              }}
            >
              Order Details
            </DialogTitle>

            <DialogContent
              dividers
              sx={{ p: { xs: "14px 16px", sm: "20px 24px" } }}
            >
              <Stack spacing={{ xs: 1.25, sm: 2 }}>
                <Typography
                  sx={{
                    fontSize: { xs: "15px", sm: "18px" },
                    fontWeight: 700,
                    wordBreak: "break-word",
                  }}
                >
                  {selectedOrder.orderNumber || "-"}
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Customer: <strong>{selectedOrder.customerName || "-"}</strong>
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Mobile: {selectedOrder.customerMobile || "-"}
                </Typography>

                <Typography
                  sx={{
                    fontSize: { xs: "13px", sm: "14px" },
                    wordBreak: "break-word",
                  }}
                >
                  Email: {selectedOrder.customerEmail || "-"}
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Order Type: {selectedOrder.orderType || "-"}
                </Typography>

                {selectedOrder.orderType === "WHOLESALE" && (
                  <>
                    {selectedOrder.invoiceNumber && (
                      <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                        Invoice No: <strong>{selectedOrder.invoiceNumber}</strong>
                      </Typography>
                    )}

                    <Button
                      variant="outlined"
                      color="success"
                      startIcon={<Download />}
                      onClick={() => handleDownloadInvoice(selectedOrder)}
                      sx={{
                        width: { xs: "100%", sm: "fit-content" },
                        textTransform: "none",
                      }}
                    >
                      Download GST Invoice
                    </Button>
                  </>
                )}

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Date: {formatDate(selectedOrder.createdAt || selectedOrder.placedAt)}
                </Typography>

                <Divider />

                {/* PACKAGING ASSIGNMENT */}
                <Typography sx={{ fontSize: { xs: "15px", sm: "17px" }, fontWeight: 700 }}>
                  Packaging Assignment
                </Typography>

                {selectedOrder?.packagingAssignment?.staff?.name ? (
                  <>
                    <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                      Packaging Team:{" "}
                      <strong>{selectedOrder.packagingAssignment.staff.name}</strong>
                    </Typography>

                    <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                      Login ID:{" "}
                      {selectedOrder.packagingAssignment.staff.loginId || "-"}
                    </Typography>

                    <Chip
                      size="small"
                      color="success"
                      label={selectedOrder.packagingAssignment.status || "ASSIGNED"}
                      sx={{ width: "fit-content" }}
                    />

                    <Button
                      variant="outlined"
                      onClick={() => openAssignDialog(selectedOrder)}
                      sx={{
                        width: { xs: "100%", sm: "fit-content" },
                        textTransform: "none",
                      }}
                    >
                      Change Packaging Team
                    </Button>
                  </>
                ) : (
                  <>
                    <Typography
                      color="text.secondary"
                      sx={{ fontSize: { xs: "13px", sm: "14px" } }}
                    >
                      No Packaging Team assigned yet.
                    </Typography>

                    <Button
                      variant="contained"
                      onClick={() => openAssignDialog(selectedOrder)}
                      sx={{
                        width: { xs: "100%", sm: "fit-content" },
                        textTransform: "none",
                      }}
                    >
                      Assign Packaging Team
                    </Button>
                  </>
                )}

                <Divider />

                {/* DELIVERY DETAILS */}
                <Typography sx={{ fontSize: { xs: "15px", sm: "17px" }, fontWeight: 700 }}>
                  Delivery Details
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  {selectedOrder.deliveryDetails?.name ||
                    selectedOrder.customerName ||
                    "-"}
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Mobile:{" "}
                  {selectedOrder.deliveryDetails?.mobile ||
                    selectedOrder.customerMobile ||
                    "-"}
                </Typography>

                <Typography
                  sx={{
                    fontSize: { xs: "13px", sm: "14px" },
                    wordBreak: "break-word",
                  }}
                >
                  {selectedOrder.deliveryDetails?.address || "-"}
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  {selectedOrder.deliveryDetails?.city || "-"} -{" "}
                  {selectedOrder.deliveryDetails?.state || "-"}
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Pincode: {selectedOrder.deliveryDetails?.pincode || "-"}
                </Typography>

                <Divider />

                {/* ORDER ITEMS */}
                <Typography sx={{ fontSize: { xs: "15px", sm: "17px" }, fontWeight: 700 }}>
                  Order Items
                </Typography>

                {Array.isArray(selectedOrder.items) &&
                selectedOrder.items.length > 0 ? (
                  selectedOrder.items.map((item, index) => (
                    <Box
                      key={item._id || index}
                      sx={{
                        p: { xs: 1.25, sm: 1.5 },
                        backgroundColor: "#F7F7F7",
                        borderRadius: "8px",
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: { xs: "13px", sm: "14px" },
                          fontWeight: 700,
                        }}
                      >
                        {item.productName ||
                          item.productId?.productName ||
                          item.productId?.name ||
                          item.name ||
                          "Product"}
                      </Typography>

                      <Typography sx={{ fontSize: { xs: "12px", sm: "13px" } }}>
                        Quantity: {item.quantity || 0}
                      </Typography>

                      <Typography sx={{ fontSize: { xs: "12px", sm: "13px" } }}>
                        Price: ₹{Number(item.price || 0).toLocaleString("en-IN")}
                      </Typography>

                      <Typography sx={{ fontSize: { xs: "12px", sm: "13px" } }}>
                        Total: ₹
                        {Number(
                          item.total ||
                            Number(item.price || 0) * Number(item.quantity || 0)
                        ).toLocaleString("en-IN")}
                      </Typography>
                    </Box>
                  ))
                ) : (
                  <Typography
                    color="text.secondary"
                    sx={{ fontSize: { xs: "12px", sm: "13px" } }}
                  >
                    No item details available.
                  </Typography>
                )}

                <Divider />

                {/* ORDER TOTAL */}
                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Subtotal: ₹{Number(selectedOrder.subtotal || 0).toLocaleString("en-IN")}
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Delivery: ₹
                  {Number(selectedOrder.deliveryCharge || 0).toLocaleString("en-IN")}
                </Typography>

                <Typography
                  sx={{
                    fontSize: { xs: "16px", sm: "18px" },
                    fontWeight: 700,
                    color: "success.main",
                  }}
                >
                  Final Amount: ₹
                  {Number(selectedOrder.finalAmount || 0).toLocaleString("en-IN")}
                </Typography>

                <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                  Selling Points: {Number(selectedOrder.sellingPoints || 0)}
                </Typography>

                <Divider />

                <FormControl fullWidth size="small">
                  <InputLabel>Payment Status</InputLabel>
                  <Select
                    label="Payment Status"
                    value={selectedOrder.paymentStatus || "PENDING"}
                    disabled={updating}
                    onChange={(event) =>
                      handlePaymentStatus(selectedOrder._id, event.target.value)
                    }
                  >
                    {PAYMENT_STATUSES.map((status) => (
                      <MenuItem key={status} value={status}>
                        {status}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small">
                  <InputLabel>Order Status</InputLabel>
                  <Select
                    label="Order Status"
                    value={selectedOrder.status || "PLACED"}
                    disabled={updating}
                    onChange={(event) =>
                      handleOrderStatus(selectedOrder._id, event.target.value)
                    }
                  >
                    {ORDER_STATUSES.map((status) => (
                      <MenuItem key={status} value={status}>
                        {status}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {String(selectedOrder.paymentStatus || "").toUpperCase() ===
                  "PAID" && (
                  <Alert
                    severity="success"
                    icon={<CheckCircle />}
                    sx={{ fontSize: { xs: "12px", sm: "13px" } }}
                  >
                    Payment received.
                  </Alert>
                )}
              </Stack>
            </DialogContent>

            <DialogActions sx={{ p: { xs: "10px 16px", sm: "14px 24px" } }}>
              <Button
                onClick={() => setSelectedOrder(null)}
                sx={{
                  width: { xs: "100%", sm: "auto" },
                  fontSize: { xs: "12px", sm: "13px" },
                  textTransform: "none",
                }}
              >
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* ASSIGN PACKAGING DIALOG */}
      <Dialog
        open={assignDialogOpen}
        onClose={closeAssignDialog}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            m: { xs: 1.5, sm: 2.5 },
            width: { xs: "calc(100% - 24px)", sm: "100%" },
            borderRadius: { xs: "14px", sm: "16px" },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: { xs: "17px", sm: "20px" } }}>
          Assign Packaging Team
        </DialogTitle>

        <DialogContent dividers>
          {orderToAssign && (
            <Stack spacing={2}>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Order
                </Typography>
                <Typography fontWeight={700}>
                  {orderToAssign.orderNumber || "Order"}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Customer
                </Typography>
                <Typography fontWeight={600}>
                  {orderToAssign.customerName || "Customer"}
                </Typography>
              </Box>

              <FormControl
                fullWidth
                size="small"
                disabled={packagingLoading || assigningOrder}
              >
                <InputLabel>Packaging Team</InputLabel>
                <Select
                  value={selectedPackagingStaff}
                  label="Packaging Team"
                  onChange={(event) =>
                    setSelectedPackagingStaff(event.target.value)
                  }
                >
                  {packagingStaff.length === 0 ? (
                    <MenuItem disabled>
                      {packagingLoading
                        ? "Loading Packaging Team..."
                        : "No active Packaging accounts"}
                    </MenuItem>
                  ) : (
                    packagingStaff.map((staff) => (
                      <MenuItem
                        key={staff._id || staff.id}
                        value={staff._id || staff.id}
                      >
                        {staff.name} — {staff.loginId || ""}
                        {staff.branchName ? ` (${staff.branchName})` : ""}
                      </MenuItem>
                    ))
                  )}
                </Select>
              </FormControl>

              {orderToAssign?.packagingAssignment?.staff?.name && (
                <Alert severity="info">
                  Currently assigned to{" "}
                  <strong>{orderToAssign.packagingAssignment.staff.name}</strong>.
                </Alert>
              )}
            </Stack>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            p: { xs: 1.5, sm: 2 },
            flexDirection: { xs: "column-reverse", sm: "row" },
            gap: 1,
          }}
        >
          <Button
            onClick={closeAssignDialog}
            disabled={assigningOrder}
            sx={{
              width: { xs: "100%", sm: "auto" },
              m: "0 !important",
              textTransform: "none",
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleAssignPackaging}
            disabled={
              assigningOrder || packagingLoading || !selectedPackagingStaff
            }
            sx={{
              width: { xs: "100%", sm: "auto" },
              m: "0 !important",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            {assigningOrder ? (
              <>
                <CircularProgress size={18} color="inherit" sx={{ mr: 1 }} />
                Assigning...
              </>
            ) : (
              "Assign Order"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminOrders;