import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";
import {
  CheckCircleOutline,
  ErrorOutline,
  HourglassEmpty,
} from "@mui/icons-material";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../../api/axios";
import { verifyPhonePePayment } from "../../services/payment.service";

const getStoredUserRole = () => {
  try {
    const raw =
      localStorage.getItem("user") || sessionStorage.getItem("user") || "{}";
    const parsed = JSON.parse(raw);
    return String(parsed?.role || "").trim().toUpperCase();
  } catch {
    return "";
  }
};

const getStoredSession = () => {
  try {
    const raw = sessionStorage.getItem("bhagyamma_pending_checkout_session");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const PhonePeCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [status, setStatus] = useState("CHECKING"); // CHECKING | PAID | PENDING | FAILED
  const [message, setMessage] = useState(
    "Verifying your PhonePe payment, please wait..."
  );

  const role = getStoredUserRole();

  const getRedirectDestination = () => {
    if (role === "WHOLESALER") return "/wholesaler/dashboard";
    if (role === "MEMBER") return "/member/orders";
    return "/orders";
  };

  useEffect(() => {
    let isMounted = true;
    let redirectTimer = null;

    const verifyPayment = async () => {
      const savedSession = getStoredSession();

      const merchantOrderId =
        searchParams.get("merchantOrderId") ||
        searchParams.get("merchantTransactionId") ||
        searchParams.get("transactionId") ||
        searchParams.get("orderId") ||
        savedSession?.merchantOrderId ||
        "";

      const sessionToken =
        searchParams.get("sessionToken") ||
        savedSession?.sessionToken ||
        "";

      if (!merchantOrderId) {
        if (!isMounted) return;
        setStatus("FAILED");
        setMessage("Payment failed. Please try again later.");
        return;
      }

      try {
        let payload = {};

        if (sessionToken) {
          payload = await verifyPhonePePayment(merchantOrderId, sessionToken);
        } else {
          const res = await api.get(
            `/payment/phonepe/status/${encodeURIComponent(merchantOrderId)}`
          );
          payload = res?.data?.data || res?.data || {};
        }

        const paymentState = String(
          payload?.paymentStatus || payload?.state || payload?.status || ""
        )
          .trim()
          .toUpperCase();

        if (!isMounted) return;

        if (
          paymentState === "PAID" ||
          paymentState === "COMPLETED" ||
          paymentState === "SUCCESS"
        ) {
          sessionStorage.removeItem("bhagyamma_pending_checkout_session");
          sessionStorage.removeItem("bhagyamma_pending_checkout");

          setStatus("PAID");
          setMessage(
            role === "WHOLESALER"
              ? "Wholesale payment successful! Redirecting to your Wholesale Dashboard..."
              : "Payment successful! Redirecting to your orders..."
          );

          redirectTimer = window.setTimeout(() => {
            navigate(getRedirectDestination(), { replace: true });
          }, 2200);
        } else {
          setStatus("FAILED");
          setMessage("Payment failed. Please try again later.");
        }
      } catch (err) {
        if (!isMounted) return;
        console.error("PhonePe callback verification error:", err);
        setStatus("FAILED");
        setMessage("Payment failed. Please try again later.");
      }
    };

    verifyPayment();

    return () => {
      isMounted = false;
      if (redirectTimer) window.clearTimeout(redirectTimer);
    };
  }, [navigate, role, searchParams]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#F5F7FA",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        px: 2,
      }}
    >
      <Card
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 460,
          borderRadius: 3,
          border: "1px solid #DDE7DE",
          textAlign: "center",
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2} alignItems="center">
            {status === "CHECKING" && (
              <CircularProgress size={48} sx={{ color: "#5F259F" }} />
            )}

            {status === "PAID" && (
              <CheckCircleOutline sx={{ fontSize: 58, color: "#2E7D32" }} />
            )}

            {status === "PENDING" && (
              <HourglassEmpty sx={{ fontSize: 58, color: "#ED6C02" }} />
            )}

            {status === "FAILED" && (
              <ErrorOutline sx={{ fontSize: 58, color: "#D32F2F" }} />
            )}

            <Typography variant="h6" fontWeight={800}>
              {status === "CHECKING" && "Confirming PhonePe Payment"}
              {status === "PAID" && "Payment Successful"}
              {status === "PENDING" && "Payment Processing"}
              {status === "FAILED" && "Payment Failed"}
            </Typography>

            <Alert
              severity={
                status === "PAID"
                  ? "success"
                  : status === "FAILED"
                  ? "error"
                  : "warning"
              }
              sx={{ width: "100%", borderRadius: 2, textAlign: "left" }}
            >
              {message}
            </Alert>

            {status !== "CHECKING" && (
              <Button
                fullWidth
                variant="contained"
                color="success"
                onClick={() => navigate(getRedirectDestination(), { replace: true })}
                sx={{
                  mt: 1,
                  py: 1.2,
                  borderRadius: 2,
                  fontWeight: 700,
                  textTransform: "none",
                }}
              >
                {role === "WHOLESALER"
                  ? "Go to Wholesale Dashboard"
                  : "Go to My Orders"}
              </Button>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default PhonePeCallback;