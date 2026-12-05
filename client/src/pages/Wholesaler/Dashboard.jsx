import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { Payment, Download } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import {
  retryPhonePePayment,
  openPhonePeCheckout,
} from "../../services/payment.service";
import { downloadWholesaleInvoice } from "../../services/invoice.service";

const fmt = (val) =>
  Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const WholesalerDashboard = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingOrderId, setPayingOrderId] = useState("");
  const [downloadingOrderId, setDownloadingOrderId] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await api.get("/wholesale/orders");
      setOrders(res.data?.data || []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.response?.data?.message || "Unable to load wholesale orders.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handlePhonePePay = async (order) => {
    try {
      setPayingOrderId(order._id);
      setFeedback({ type: "", text: "" });

      const payment = await retryPhonePePayment(order._id);
      const redirectUrl =
        payment?.redirectUrl ||
        payment?.data?.redirectUrl ||
        payment?.instrumentResponse?.redirectInfo?.url;

      if (!redirectUrl) {
        throw new Error("PhonePe checkout URL was not returned.");
      }

      openPhonePeCheckout(redirectUrl);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err?.response?.data?.message ||
          err?.message ||
          "PhonePe payment could not be initiated.",
      });
    } finally {
      setPayingOrderId("");
    }
  };

  const handleDownloadInvoice = async (order) => {
    try {
      setDownloadingOrderId(order._id);
      setFeedback({ type: "", text: "" });

      // Check if Wholesaler has completed Business Profile & GSTIN
      const profileRes = await api.get("/wholesale/profile");
      const profile = profileRes.data?.data || {};

      if (!String(profile.gstin || "").trim() || !String(profile.firmName || "").trim()) {
        window.alert(
          "Please complete your profile (Business / Firm Name & GSTIN) before downloading the GST invoice."
        );
        navigate("/wholesaler/profile");
        return;
      }

      await downloadWholesaleInvoice(
        order._id,
        order.invoiceNumber || order.orderNumber
      );
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err?.response?.data?.message ||
          "Unable to download the GST invoice. Please complete your profile or try again.",
      });
    } finally {
      setDownloadingOrderId("");
    }
  };

  return (
    <Box sx={{ maxWidth: 960, mx: "auto" }}>
      <Box sx={{ mb: 2.5 }}>
        <Typography variant="h5" fontWeight={800}>
          Wholesale Orders & Invoices
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Review your approved product units, quantities, CGST & SGST breakdown, download GST invoices, and pay securely via PhonePe.
        </Typography>
      </Box>

      {feedback.text && (
        <Alert severity={feedback.type || "info"} sx={{ mb: 2 }}>
          {feedback.text}
        </Alert>
      )}

      {loading ? (
        <Stack alignItems="center" sx={{ py: 5 }}>
          <CircularProgress color="success" />
        </Stack>
      ) : orders.length === 0 ? (
        <Card variant="outlined" sx={{ borderRadius: 2 }}>
          <CardContent>
            <Typography color="text.secondary">
              No wholesale orders assigned yet. Once the manager adds your requested items, they will appear here.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {orders.map((order) => {
            const isPaid = order.paymentStatus === "PAID";
            const isPaying = payingOrderId === order._id;
            const isDownloading = downloadingOrderId === order._id;
            const cgstRate = Number(order.cgstRate || 0);
            const sgstRate = Number(order.sgstRate || 0);
            const totalGstRate = Math.round((cgstRate + sgstRate) * 100) / 100;

            return (
              <Card
                key={order._id}
                elevation={0}
                sx={{ borderRadius: 2, border: "1px solid #DDE7DE" }}
              >
                <CardContent>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    gap={1}
                  >
                    <Box>
                      <Typography fontWeight={800}>{order.orderNumber}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Order Status: <strong>{order.status}</strong>
                      </Typography>
                    </Box>

                    <Chip
                      size="small"
                      label={`Payment: ${order.paymentStatus}`}
                      color={isPaid ? "success" : "warning"}
                      sx={{ fontWeight: 700 }}
                    />
                  </Stack>

                  <Divider sx={{ my: 1.5 }} />

                  <Box sx={{ overflowX: "auto" }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Product Details</TableCell>
                          <TableCell>Unit</TableCell>
                          <TableCell>Quantity</TableCell>
                          <TableCell>Unit Price</TableCell>
                          <TableCell align="right">Amount</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {order.items?.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell>
                              <strong>{item.productName}</strong>
                            </TableCell>
                            <TableCell>{item.unit || "Unit"}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>₹{fmt(item.price)}</TableCell>
                            <TableCell align="right">
                              <strong>₹{fmt(item.total)}</strong>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Box>

                  <Divider sx={{ my: 1.5 }} />

                  {/* FULL TAX & AMOUNT BREAKDOWN */}
                  <Box
                    sx={{
                      maxWidth: 360,
                      ml: "auto",
                      mb: 1.5,
                      p: 1.5,
                      bgcolor: "#F8FAFC",
                      borderRadius: 1.5,
                      border: "1px solid #E2E8F0",
                    }}
                  >
                    <Stack spacing={0.6}>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" color="text.secondary">
                          Subtotal (Taxable Value):
                        </Typography>
                        <Typography variant="body2" fontWeight={700}>
                          ₹{fmt(order.subtotal)}
                        </Typography>
                      </Stack>

                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" color="text.secondary">
                          CGST ({cgstRate}%):
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          +₹{fmt(order.cgstAmount)}
                        </Typography>
                      </Stack>

                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" color="text.secondary">
                          SGST ({sgstRate}%):
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          +₹{fmt(order.sgstAmount)}
                        </Typography>
                      </Stack>

                      <Divider sx={{ my: 0.5 }} />

                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" fontWeight={700}>
                          Total GST ({totalGstRate}%):
                        </Typography>
                        <Typography variant="body2" fontWeight={700}>
                          +₹{fmt(order.totalGst)}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>

                  <Divider sx={{ my: 1.5 }} />

                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "stretch", sm: "center" }}
                    gap={1.5}
                  >
                    <Typography variant="h6" fontWeight={900} color="success.main">
                      Total Payable (Incl. GST): ₹{fmt(order.finalAmount)}
                    </Typography>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                      <Button
                        variant="outlined"
                        color="success"
                        startIcon={
                          isDownloading ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : (
                            <Download />
                          )
                        }
                        disabled={isDownloading}
                        onClick={() => handleDownloadInvoice(order)}
                        sx={{ fontWeight: 700, textTransform: "none" }}
                      >
                        {isDownloading ? "Preparing..." : "GST Invoice"}
                      </Button>

                      {!isPaid ? (
                        <Button
                          variant="contained"
                          startIcon={<Payment />}
                          disabled={isPaying}
                          onClick={() => handlePhonePePay(order)}
                          sx={{
                            bgcolor: "#5F259F",
                            fontWeight: 700,
                            textTransform: "none",
                            px: 3,
                            "&:hover": { bgcolor: "#4B1C80" },
                          }}
                        >
                          {isPaying ? "Opening PhonePe..." : "Pay Now with PhonePe"}
                        </Button>
                      ) : (
                        <Chip
                          label="Paid — Sent to Packaging Team"
                          color="success"
                          sx={{ fontWeight: 700, height: 36 }}
                        />
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );
};

export default WholesalerDashboard;