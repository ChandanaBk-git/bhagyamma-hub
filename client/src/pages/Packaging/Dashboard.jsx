import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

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
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";

import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import AssignmentTurnedInRoundedIcon from "@mui/icons-material/AssignmentTurnedInRounded";
import BuildCircleRoundedIcon from "@mui/icons-material/BuildCircleRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import StoreRoundedIcon from "@mui/icons-material/StoreRounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";

import {
  getPackagingDashboard,
  getPackagingOrders,
} from "../../api/packaging.api";

/* =========================================================
   STAT CARDS
========================================================= */

const statCards = [
  {
    key: "totalAssigned",
    label: "Total Orders",
    description: "Assigned to you",
    icon: Inventory2RoundedIcon,
  },
  {
    key: "assigned",
    label: "Assigned",
    description: "Waiting to process",
    icon: AssignmentTurnedInRoundedIcon,
  },
  {
    key: "packing",
    label: "Packing",
    description: "Currently packing",
    icon: BuildCircleRoundedIcon,
  },
  {
    key: "packed",
    label: "Packed",
    description: "Packing done",
    icon: CheckCircleRoundedIcon,
  },
  {
    key: "readyForDispatch",
    label: "Ready",
    description: "Ready for dispatch",
    icon: LocalShippingRoundedIcon,
  },
];

/* =========================================================
   HELPERS
========================================================= */

const getPackagingUser = () => {
  try {
    const stored =
      localStorage.getItem("packagingUser") ||
      sessionStorage.getItem("packagingUser") ||
      localStorage.getItem("user") ||
      sessionStorage.getItem("user");

    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error("Packaging user parse error:", error);
    return {};
  }
};

const unwrapResponse = (response) => {
  return response?.data?.data ?? response?.data ?? response ?? {};
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "P";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const getCustomerName = (order) => {
  return (
    order?.deliveryDetails?.name ||
    order?.shippingAddress?.name ||
    order?.customerName ||
    order?.userId?.name ||
    "Customer"
  );
};

const getOrderNumber = (order) => {
  return (
    order?.orderNumber ||
    order?.orderNo ||
    order?.orderId ||
    order?._id ||
    "Order"
  );
};

const resolveOrderId = (item) => {
  const ord = item?.order;
  if (ord && typeof ord === "object" && ord._id) return String(ord._id);
  if (item?.orderId && typeof item.orderId === "object" && item.orderId._id) {
    return String(item.orderId._id);
  }
  if (item?.orderId) return String(item.orderId);
  return "";
};

const getItems = (item) => {
  if (Array.isArray(item?.items)) return item.items;
  if (Array.isArray(item?.order?.items)) return item.order.items;
  if (Array.isArray(item?.products)) return item.products;
  return [];
};

const getProductName = (orderItem) => {
  const product = orderItem?.productId;
  return (
    product?.name ||
    product?.productName ||
    orderItem?.productName ||
    orderItem?.name ||
    "Product"
  );
};

const getProductQuantity = (orderItem) => {
  return orderItem?.quantity ?? orderItem?.qty ?? 1;
};

const getProductImage = (orderItem) => {
  const product = orderItem?.productId;
  return (
    product?.image ||
    product?.imageUrl ||
    product?.thumbnail ||
    product?.images?.[0] ||
    orderItem?.image ||
    ""
  );
};

const STATUS_STYLES = {
  ASSIGNED: {
    label: "Assigned",
    bg: "#FFFBEB",
    color: "#B45309",
    border: "#FCD34D",
  },
  PACKING: {
    label: "Packing",
    bg: "#EFF6FF",
    color: "#1D4ED8",
    border: "#93C5FD",
  },
  PACKED: {
    label: "Packed",
    bg: "#F5F3FF",
    color: "#6D28D9",
    border: "#C4B5FD",
  },
  READY_FOR_DISPATCH: {
    label: "Ready",
    bg: "#ECFDF5",
    color: "#15803D",
    border: "#86EFAC",
  },
};

/* =========================================================
   COMPONENT
========================================================= */

const Dashboard = () => {
  const navigate = useNavigate();

  const [data, setData] = useState({
    totalAssigned: 0,
    assigned: 0,
    packing: 0,
    packed: 0,
    readyForDispatch: 0,
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  /* =======================================================
     LOAD DASHBOARD
  ======================================================= */

  const loadDashboard = async (showLoader = false) => {
    try {
      setError("");

      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const currentUser = getPackagingUser();
      setUser(currentUser);

      const [dashboardResponse, ordersResponse] = await Promise.all([
        getPackagingDashboard(),
        getPackagingOrders(),
      ]);

      const dashboardData = unwrapResponse(dashboardResponse);

      setData({
        totalAssigned: Number(dashboardData?.totalAssigned || 0),
        assigned: Number(dashboardData?.assigned || 0),
        packing: Number(dashboardData?.packing || 0),
        packed: Number(dashboardData?.packed || 0),
        readyForDispatch: Number(dashboardData?.readyForDispatch || 0),
      });

      const ordersData = unwrapResponse(ordersResponse);

      let rawOrders = [];
      if (Array.isArray(ordersData)) {
        rawOrders = ordersData;
      } else if (Array.isArray(ordersData?.orders)) {
        rawOrders = ordersData.orders;
      } else if (Array.isArray(ordersData?.data)) {
        rawOrders = ordersData.data;
      }

      const validOrders = rawOrders.filter((entry) => {
        const ord = entry?.order;
        return Boolean(ord && (ord._id || ord.orderNumber));
      });

      setRecentOrders(validOrders.slice(0, 6));
    } catch (err) {
      console.error("PACKAGING DASHBOARD ERROR:", err);

      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        localStorage.removeItem("packagingToken");
        localStorage.removeItem("packagingUser");
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err?.response?.data?.message || "Unable to load packaging dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard(true);
  }, []);

  /* =======================================================
     CALCULATIONS
  ======================================================= */

  const totalOrders = Number(data?.totalAssigned || 0);
  const completedOrders =
    Number(data?.packed || 0) + Number(data?.readyForDispatch || 0);

  const progress =
    totalOrders > 0
      ? Math.min(100, Math.round((completedOrders / totalOrders) * 100))
      : 0;

  const displayName = user?.name || "Packaging Staff";
  const initials = useMemo(() => getInitials(displayName), [displayName]);

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "50vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Stack spacing={1.25} alignItems="center">
          <CircularProgress size={26} color="secondary" />
          <Typography sx={{ fontSize: "12px", color: "#64748B" }}>
            Loading packaging dashboard...
          </Typography>
        </Stack>
      </Box>
    );
  }

  /* =======================================================
     UI
  ======================================================= */

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        overflowX: "hidden",
      }}
    >
      <Stack spacing={1.75}>
        {/* ERROR */}
        {error && (
          <Alert
            severity="error"
            sx={{ py: 0.3, fontSize: "11.5px", borderRadius: 2 }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => loadDashboard(false)}
                sx={{
                  minHeight: "24px !important",
                  textTransform: "none",
                  fontWeight: 700,
                  fontSize: "11px",
                }}
              >
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {/* WELCOME CARD */}
        <Card
          elevation={0}
          sx={{
            border: "1px solid #E2E8F0",
            borderRadius: 2.5,
            background: "linear-gradient(135deg, #ffffff 0%, #faf5ff 100%)",
          }}
        >
          <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                alignItems: { xs: "stretch", sm: "center" },
                gap: 1.5,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
                <Box
                  sx={{
                    width: { xs: 44, sm: 52 },
                    height: { xs: 44, sm: 52 },
                    flexShrink: 0,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "linear-gradient(135deg, #6A1B9A, #8E24AA)",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: { xs: "15px", sm: "18px" },
                  }}
                >
                  {initials}
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontSize: { xs: "16px", sm: "19px" },
                      fontWeight: 800,
                      color: "#0F172A",
                      lineHeight: 1.2,
                    }}
                  >
                    Welcome, {displayName}
                  </Typography>

                  <Typography
                    sx={{
                      fontSize: { xs: "11px", sm: "12.5px" },
                      color: "#64748B",
                      mt: 0.25,
                    }}
                  >
                    Prepare and manage your assigned customer orders.
                  </Typography>

                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.6, mt: 0.85 }}>
                    <Chip
                      icon={<StoreRoundedIcon sx={{ fontSize: "13px !important" }} />}
                      label={user?.branchName || "Branch not assigned"}
                      size="small"
                      sx={{ height: 22, fontSize: "10.5px", fontWeight: 600 }}
                    />

                    <Chip
                      icon={<BadgeRoundedIcon sx={{ fontSize: "13px !important" }} />}
                      label={user?.loginId || "No Login ID"}
                      size="small"
                      variant="outlined"
                      sx={{ height: 22, fontSize: "10.5px", fontWeight: 600 }}
                    />

                    <Chip
                      label="Packaging Staff"
                      size="small"
                      color="secondary"
                      variant="outlined"
                      sx={{ height: 22, fontSize: "10.5px", fontWeight: 600 }}
                    />
                  </Box>
                </Box>
              </Box>

              <Stack direction="row" spacing={0.75} sx={{ flexShrink: 0 }}>
                <Button
                  fullWidth
                  size="small"
                  variant="outlined"
                  startIcon={<PersonRoundedIcon sx={{ fontSize: 15 }} />}
                  onClick={() => navigate("/packaging/profile")}
                  sx={{
                    minHeight: "30px !important",
                    borderRadius: "999px",
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: "11px",
                    px: 1.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  Profile
                </Button>

                <Button
                  fullWidth
                  size="small"
                  variant="contained"
                  color="secondary"
                  startIcon={
                    <RefreshRoundedIcon
                      sx={{
                        fontSize: 15,
                        animation: refreshing ? "spin 1s linear infinite" : "none",
                        "@keyframes spin": {
                          from: { transform: "rotate(0deg)" },
                          to: { transform: "rotate(360deg)" },
                        },
                      }}
                    />
                  }
                  onClick={() => loadDashboard(false)}
                  disabled={refreshing}
                  sx={{
                    minHeight: "30px !important",
                    borderRadius: "999px",
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: "11px",
                    px: 1.5,
                    boxShadow: "none",
                    whiteSpace: "nowrap",
                    "&:hover": { boxShadow: "none" },
                  }}
                >
                  Refresh
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        {/* STAT CARDS */}
        <Grid container spacing={{ xs: 1, sm: 1.5 }}>
          {statCards.map(({ key, label, description, icon: Icon }) => (
            <Grid size={{ xs: 6, sm: 4, md: 2.4 }} key={key}>
              <Card
                elevation={0}
                sx={{
                  height: "100%",
                  border: "1px solid #E2E8F0",
                  borderRadius: 2.5,
                  bgcolor: "#FFFFFF",
                }}
              >
                <CardContent sx={{ p: { xs: 1.25, sm: 1.5 }, "&:last-child": { pb: { xs: 1.25, sm: 1.5 } } }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 1.75,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#F3E8FF",
                        color: "#6A1B9A",
                      }}
                    >
                      <Icon sx={{ fontSize: 18 }} />
                    </Box>

                    <Typography
                      sx={{
                        fontSize: { xs: "20px", sm: "24px" },
                        fontWeight: 800,
                        color: "#0F172A",
                        lineHeight: 1,
                      }}
                    >
                      {data?.[key] ?? 0}
                    </Typography>
                  </Stack>

                  <Typography
                    sx={{
                      mt: 1,
                      fontSize: "12px",
                      color: "#1E293B",
                      fontWeight: 700,
                      lineHeight: 1.2,
                    }}
                  >
                    {label}
                  </Typography>

                  <Typography sx={{ fontSize: "10px", color: "#64748B", mt: 0.2 }}>
                    {description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* PROGRESS */}
        <Card
          elevation={0}
          sx={{ border: "1px solid #E2E8F0", borderRadius: 2.5, bgcolor: "#FFFFFF" }}
        >
          <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography fontWeight={800} sx={{ fontSize: "13.5px", color: "#0F172A" }}>
                  Packaging Progress
                </Typography>
                <Typography sx={{ fontSize: "11px", color: "#64748B" }}>
                  Completed vs assigned orders
                </Typography>
              </Box>

              <Typography fontWeight={800} sx={{ fontSize: "12.5px", color: "#6A1B9A" }}>
                {progress}% completed
              </Typography>
            </Stack>

            <LinearProgress
              variant="determinate"
              value={progress}
              color="secondary"
              sx={{
                mt: 1.25,
                height: 7,
                borderRadius: 5,
                backgroundColor: "#F3E8FF",
              }}
            />

            <Grid container spacing={1} sx={{ mt: 0.75 }}>
              {[
                ["Assigned", data.assigned],
                ["Packing", data.packing],
                ["Packed", data.packed],
                ["Ready", data.readyForDispatch],
              ].map(([label, value]) => (
                <Grid size={{ xs: 3 }} key={label}>
                  <Box
                    sx={{
                      py: 0.75,
                      px: 0.5,
                      border: "1px solid #F1F5F9",
                      bgcolor: "#F8FAFC",
                      borderRadius: 1.75,
                      textAlign: "center",
                    }}
                  >
                    <Typography sx={{ fontSize: "10px", color: "#64748B", fontWeight: 600 }}>
                      {label}
                    </Typography>
                    <Typography fontWeight={800} sx={{ fontSize: "15px", color: "#0F172A" }}>
                      {value}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>

        {/* RECENT ASSIGNED ORDERS */}
        <Card
          elevation={0}
          sx={{ border: "1px solid #E2E8F0", borderRadius: 2.5, bgcolor: "#FFFFFF" }}
        >
          <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              gap={1}
            >
              <Box>
                <Typography fontWeight={800} sx={{ fontSize: "13.5px", color: "#0F172A" }}>
                  Recent Assigned Orders
                </Typography>
                <Typography sx={{ fontSize: "11px", color: "#64748B" }}>
                  Orders currently assigned to your account
                </Typography>
              </Box>

              <Button
                size="small"
                variant="outlined"
                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 14 }} />}
                onClick={() => navigate("/packaging/orders")}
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
                All Orders
              </Button>
            </Stack>

            <Divider sx={{ my: 1.25 }} />

            {recentOrders.length === 0 ? (
              <Box sx={{ py: 3.5, textAlign: "center" }}>
                <Inventory2RoundedIcon sx={{ fontSize: 36, color: "#94A3B8" }} />
                <Typography fontWeight={700} sx={{ fontSize: "13.5px", mt: 0.75 }}>
                  No Orders Assigned
                </Typography>
                <Typography sx={{ fontSize: "11px", color: "#64748B", mt: 0.25 }}>
                  New orders will appear here when assigned.
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.25}>
                {recentOrders.map((item, idx) => {
                  const order = item?.order || {};
                  const orderId = resolveOrderId(item);
                  const orderNumber = getOrderNumber(order);
                  const customer = getCustomerName(order);
                  const status = String(item?.status || "ASSIGNED").toUpperCase();
                  const badge = STATUS_STYLES[status] || {
                    label: status,
                    bg: "#F1F5F9",
                    color: "#334155",
                    border: "#CBD5E1",
                  };
                  const products = getItems(item);

                  return (
                    <Box
                      key={item?.assignmentId || item?._id || orderId || idx}
                      sx={{
                        border: "1px solid #E2E8F0",
                        borderRadius: 2,
                        p: 1.25,
                        bgcolor: "#FFFFFF",
                      }}
                    >
                      {/* ORDER TOP ROW */}
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        gap={1}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            fontWeight={800}
                            sx={{ fontSize: "12.5px", color: "#0F172A", lineHeight: 1.25 }}
                          >
                            #{orderNumber}
                          </Typography>

                          <Typography
                            sx={{ fontSize: "11.5px", color: "#334155", fontWeight: 600, mt: 0.2 }}
                          >
                            {customer}
                          </Typography>

                          <Typography sx={{ fontSize: "10px", color: "#64748B", mt: 0.2 }}>
                            {formatDate(item?.assignedAt || order?.createdAt)}
                            {formatTime(item?.assignedAt) &&
                              ` • ${formatTime(item?.assignedAt)}`}
                          </Typography>
                        </Box>

                        <Box
                          sx={{
                            display: "inline-flex",
                            alignItems: "center",
                            px: "8px",
                            py: "2.5px",
                            borderRadius: "999px",
                            bgcolor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            fontWeight: 700,
                            fontSize: "10px",
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                          }}
                        >
                          {badge.label}
                        </Box>
                      </Stack>

                      {/* COMPACT PRODUCTS LIST */}
                      {products.length > 0 && (
                        <Box
                          sx={{
                            mt: 1,
                            pt: 1,
                            borderTop: "1px solid #F1F5F9",
                          }}
                        >
                          <Stack spacing={0.6}>
                            {products.slice(0, 3).map((productItem, pIdx) => {
                              const image = getProductImage(productItem);

                              return (
                                <Stack
                                  key={productItem?._id || pIdx}
                                  direction="row"
                                  spacing={1}
                                  alignItems="center"
                                >
                                  <Box
                                    sx={{
                                      width: 32,
                                      height: 32,
                                      flexShrink: 0,
                                      borderRadius: 1,
                                      border: "1px solid #E2E8F0",
                                      overflow: "hidden",
                                      bgcolor: "#F8FAFC",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                    }}
                                  >
                                    {image ? (
                                      <Box
                                        component="img"
                                        src={image}
                                        alt={getProductName(productItem)}
                                        sx={{
                                          width: "100%",
                                          height: "100%",
                                          objectFit: "cover",
                                        }}
                                        onError={(e) => {
                                          e.currentTarget.style.display = "none";
                                        }}
                                      />
                                    ) : (
                                      <Inventory2RoundedIcon
                                        sx={{ fontSize: 15, color: "#94A3B8" }}
                                      />
                                    )}
                                  </Box>

                                  <Box sx={{ minWidth: 0, flex: 1 }}>
                                    <Typography
                                      sx={{
                                        fontSize: "11.5px",
                                        fontWeight: 700,
                                        color: "#1E293B",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {getProductName(productItem)}
                                    </Typography>
                                  </Box>

                                  <Typography
                                    sx={{
                                      fontSize: "11px",
                                      fontWeight: 700,
                                      color: "#64748B",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    × {getProductQuantity(productItem)}
                                  </Typography>
                                </Stack>
                              );
                            })}

                            {products.length > 3 && (
                              <Typography
                                sx={{ fontSize: "10.5px", color: "#6A1B9A", fontWeight: 700 }}
                              >
                                +{products.length - 3} more products
                              </Typography>
                            )}
                          </Stack>
                        </Box>
                      )}

                      {/* OPEN ORDER BUTTON */}
                      {orderId && (
                        <Button
                          fullWidth
                          size="small"
                          variant="outlined"
                          endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 14 }} />}
                          onClick={() => navigate(`/packaging/orders/${orderId}`)}
                          sx={{
                            mt: 1,
                            minHeight: "28px !important",
                            borderRadius: 1.75,
                            textTransform: "none",
                            fontWeight: 700,
                            fontSize: "11px",
                          }}
                        >
                          Open Order
                        </Button>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </CardContent>
        </Card>

        {/* ACCOUNT INFORMATION */}
        <Card
          elevation={0}
          sx={{ border: "1px solid #E2E8F0", borderRadius: 2.5, bgcolor: "#FFFFFF" }}
        >
          <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1.25 }}>
              <AccessTimeRoundedIcon color="secondary" sx={{ fontSize: 17 }} />
              <Typography fontWeight={800} sx={{ fontSize: "13.5px", color: "#0F172A" }}>
                Account Information
              </Typography>
            </Stack>

            <Grid container spacing={1.25}>
              <Grid size={{ xs: 4 }}>
                <Typography sx={{ fontSize: "10px", color: "#64748B" }}>
                  Staff Name
                </Typography>
                <Typography fontWeight={700} sx={{ fontSize: "11.5px", wordBreak: "break-word" }}>
                  {user?.name || "—"}
                </Typography>
              </Grid>

              <Grid size={{ xs: 4 }}>
                <Typography sx={{ fontSize: "10px", color: "#64748B" }}>
                  Login ID
                </Typography>
                <Typography fontWeight={700} sx={{ fontSize: "11.5px", wordBreak: "break-word" }}>
                  {user?.loginId || "—"}
                </Typography>
              </Grid>

              <Grid size={{ xs: 4 }}>
                <Typography sx={{ fontSize: "10px", color: "#64748B" }}>
                  Branch
                </Typography>
                <Typography fontWeight={700} sx={{ fontSize: "11.5px", wordBreak: "break-word" }}>
                  {user?.branchName || "—"}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
};

export default Dashboard;