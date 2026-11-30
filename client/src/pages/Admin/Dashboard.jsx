import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";

import { getDashboard } from "../../services/admin.service";
import { getAdminOrders } from "../../services/order.service";

import DashboardCards from "../../components/dashboard/DashboardCards";

const Dashboard = () => {
  const [dashboard, setDashboard] = useState({
    totalMembers: 0,
    totalProducts: 0,
    totalLayers: 0,
  });

  const [orderStats, setOrderStats] = useState({
    totalOrders: 0,
    placedOrders: 0,
    confirmedOrders: 0,
    packedOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    paidOrders: 0,
    pendingOrders: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  /* ==========================================================
     FETCH DASHBOARD + ORDERS
  ========================================================== */

  useEffect(() => {
    fetchDashboardData(true);
  }, []);

  const fetchDashboardData = async (showInitialLoader = false) => {
    try {
      if (showInitialLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError("");

      /* ======================================================
         DASHBOARD DATA
      ====================================================== */

      const dashboardResponse = await getDashboard();
      const dashboardData = dashboardResponse?.data || {};

      setDashboard({
        totalMembers: dashboardData?.totalMembers || 0,
        totalProducts: dashboardData?.totalProducts || 0,
        totalLayers: dashboardData?.totalLayers || 0,
      });

      /* ======================================================
         ADMIN ORDERS
      ====================================================== */

      const ordersResponse = await getAdminOrders();

      let orders = [];

      if (Array.isArray(ordersResponse)) {
        orders = ordersResponse;
      } else if (Array.isArray(ordersResponse?.orders)) {
        orders = ordersResponse.orders;
      } else if (Array.isArray(ordersResponse?.data)) {
        orders = ordersResponse.data;
      } else if (Array.isArray(ordersResponse?.data?.orders)) {
        orders = ordersResponse.data.orders;
      }

      /* ======================================================
         CALCULATE ORDER STATISTICS
      ====================================================== */

      const countByStatus = (status) =>
        orders.filter(
          (order) => String(order?.status || "").toUpperCase() === status
        ).length;

      const totalOrders = orders.length;
      const placedOrders = countByStatus("PLACED");
      const confirmedOrders = countByStatus("CONFIRMED");
      const packedOrders = countByStatus("PACKED");
      const shippedOrders = countByStatus("SHIPPED");
      const deliveredOrders = countByStatus("DELIVERED");
      const cancelledOrders = countByStatus("CANCELLED");

      const paidOrders = orders.filter(
        (order) => String(order?.paymentStatus || "").toUpperCase() === "PAID"
      ).length;

      const pendingOrders = orders.filter(
        (order) =>
          String(order?.paymentStatus || "").toUpperCase() === "PENDING"
      ).length;

      setOrderStats({
        totalOrders,
        placedOrders,
        confirmedOrders,
        packedOrders,
        shippedOrders,
        deliveredOrders,
        cancelledOrders,
        paidOrders,
        pendingOrders,
      });
    } catch (err) {
      console.error("ADMIN DASHBOARD ERROR:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  /* ==========================================================
     LOADING
  ========================================================== */

  if (loading) {
    return (
      <Box
        sx={{
          width: "100%",
          minHeight: { xs: "220px", sm: "280px", md: "360px" },
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress color="success" size={28} />
      </Box>
    );
  }

  /* ==========================================================
     SUMMARY & ORDER STATUS ITEMS
  ========================================================== */

  const summaryItems = [
    {
      title: "Total Orders",
      value: orderStats.totalOrders,
      color: "#292929",
    },
    {
      title: "Paid Orders",
      value: orderStats.paidOrders,
      color: "#2E7D32",
    },
    {
      title: "Pending Orders",
      value: orderStats.pendingOrders,
      color: "#ED6C02",
    },
    {
      title: "Delivered",
      value: orderStats.deliveredOrders,
      color: "#2E7D32",
    },
  ];

  const orderStatusItems = [
    { title: "Placed", value: orderStats.placedOrders },
    { title: "Confirmed", value: orderStats.confirmedOrders },
    { title: "Packed", value: orderStats.packedOrders },
    { title: "Shipped", value: orderStats.shippedOrders },
    { title: "Delivered", value: orderStats.deliveredOrders },
    { title: "Cancelled", value: orderStats.cancelledOrders },
  ];

  /* ==========================================================
     MAIN DASHBOARD
  ========================================================== */

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", xl: "1360px" },
        minWidth: 0,
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
        px: {
          xs: 1.25,
          sm: 2,
          md: 2.5,
          lg: 1,
        },
        pt: {
          xs: 1,
          sm: 1.5,
          md: 2,
        },
        pb: {
          xs: 3,
          sm: 4,
          md: 5,
        },
      }}
    >
      {/* ======================================================
          HEADER
      ====================================================== */}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={{ xs: 1, sm: 2 }}
        sx={{
          mb: { xs: 1.5, sm: 2, md: 2.5 },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h1"
            sx={{
              m: 0,
              fontSize: {
                xs: "20px",
                sm: "24px",
                md: "28px",
                lg: "30px",
              },
              lineHeight: {
                xs: "26px",
                sm: "30px",
                md: "34px",
                lg: "38px",
              },
              fontWeight: 700,
              color: "#292929",
            }}
          >
            Admin Dashboard
          </Typography>

          <Typography
            sx={{
              mt: 0.25,
              fontSize: { xs: "11.5px", sm: "13px", md: "14px" },
              color: "#666666",
            }}
          >
            Overview of members, products, network layers, and orders.
          </Typography>
        </Box>

        <Button
          size="small"
          variant="outlined"
          color="success"
          startIcon={
            refreshing ? (
              <CircularProgress size={15} color="inherit" />
            ) : (
              <RefreshRoundedIcon fontSize="small" />
            )
          }
          disabled={refreshing}
          onClick={() => fetchDashboardData(false)}
          sx={{
            width: { xs: "100%", sm: "auto" },
            minHeight: { xs: "36px", sm: "38px" },
            px: 2,
            borderRadius: "8px",
            textTransform: "none",
            fontWeight: 600,
            fontSize: { xs: "12.5px", sm: "13.5px" },
            flexShrink: 0,
          }}
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </Stack>

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (
        <Alert
          severity="error"
          onClose={() => setError("")}
          sx={{
            width: "100%",
            mb: { xs: 1.5, sm: 2 },
            borderRadius: "10px",
            fontSize: { xs: "12px", sm: "13px", md: "14px" },
          }}
        >
          {error}
        </Alert>
      )}

      {/* ======================================================
          DASHBOARD CARDS
      ====================================================== */}

      <Box
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          m: 0,
          p: 0,
          boxSizing: "border-box",
          overflowX: "hidden",
          "& > *": {
            width: "100%",
            maxWidth: "100%",
            boxSizing: "border-box",
          },
        }}
      >
        <DashboardCards data={dashboard} />
      </Box>

      {/* ======================================================
          ORDER DETAILS
      ====================================================== */}

      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          mt: { xs: 1.75, sm: 2.25, md: 2.75 },
          p: { xs: 1.5, sm: 2.25, md: 2.75 },
          boxSizing: "border-box",
          backgroundColor: "#FFFFFF",
          border: "1px solid #E1E1E1",
          borderRadius: { xs: "12px", sm: "14px", md: "16px" },
          overflow: "hidden",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        {/* SECTION TITLE */}
        <Typography
          sx={{
            m: 0,
            mb: { xs: 1.5, sm: 1.75, md: 2.25 },
            fontSize: { xs: "16px", sm: "18px", md: "20px" },
            fontWeight: 700,
            color: "#292929",
          }}
        >
          Order Details
        </Typography>

        {/* SUMMARY BOXES: 2x2 ON MOBILE/SMALL TABLET, 4-COL ON MD+ */}
        <Grid container spacing={{ xs: 1, sm: 1.5, md: 2 }}>
          {summaryItems.map((item) => (
            <Grid
              key={item.title}
              size={{ xs: 6, sm: 6, md: 3 }}
              sx={{ display: "flex" }}
            >
              <Box
                sx={{
                  width: "100%",
                  p: { xs: "10px 12px", sm: "14px 16px", md: "16px 18px" },
                  border: "1px solid #E2E2E2",
                  borderRadius: { xs: "10px", sm: "12px" },
                  backgroundColor: "#FAFAFA",
                  boxSizing: "border-box",
                }}
              >
                <Typography
                  sx={{
                    fontSize: { xs: "11px", sm: "12px", md: "13px" },
                    color: "#777777",
                    mb: "4px",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.title}
                </Typography>

                <Typography
                  sx={{
                    fontSize: { xs: "19px", sm: "22px", md: "25px" },
                    lineHeight: 1.2,
                    fontWeight: 700,
                    color: item.color,
                  }}
                >
                  {item.value}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>

        {/* ORDER STATUS BREAKDOWN */}
        <Typography
          sx={{
            mt: { xs: 2, sm: 2.5 },
            mb: { xs: 1, sm: 1.25 },
            fontSize: { xs: "14px", sm: "15.5px", md: "16.5px" },
            fontWeight: 700,
            color: "#292929",
          }}
        >
          Order Status
        </Typography>

        <Box
          sx={{
            width: "100%",
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(3, minmax(0, 1fr))",
              md: "repeat(6, minmax(0, 1fr))",
            },
            gap: { xs: "8px", sm: "10px", md: "12px" },
          }}
        >
          {orderStatusItems.map((item) => (
            <Box
              key={item.title}
              sx={{
                minWidth: 0,
                p: { xs: "10px 8px", sm: "12px 10px", md: "14px 12px" },
                textAlign: "center",
                border: "1px solid #E2E2E2",
                borderRadius: { xs: "9px", sm: "10px" },
                backgroundColor: "#FFFFFF",
                boxSizing: "border-box",
              }}
            >
              <Typography
                sx={{
                  fontSize: { xs: "11px", sm: "12px", md: "12.5px" },
                  color: "#777777",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {item.title}
              </Typography>

              <Typography
                sx={{
                  mt: "4px",
                  fontSize: { xs: "17px", sm: "19px", md: "21px" },
                  lineHeight: 1.2,
                  fontWeight: 700,
                  color: "#292929",
                }}
              >
                {item.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Paper>
    </Box>
  );
};

export default Dashboard;