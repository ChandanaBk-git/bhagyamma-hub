import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { useNavigate } from "react-router-dom";
import {
  getPackagingOrders,
  updatePackagingStatus,
  downloadPackagingOrderBill,
} from "../../api/packaging.api";

const STATUS_TABS = [
  "ALL",
  "ASSIGNED",
  "PACKING",
  "PACKED",
  "READY_FOR_DISPATCH",
];

const NEXT_STATUS_MAP = {
  ASSIGNED: "PACKING",
  PACKING: "PACKED",
  PACKED: "READY_FOR_DISPATCH",
};

const TAB_LABELS = {
  ALL: "All",
  ASSIGNED: "Assigned",
  PACKING: "Packing",
  PACKED: "Packed",
  READY_FOR_DISPATCH: "Ready",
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

const NEXT_ACTION_LABELS = {
  PACKING: "Packing",
  PACKED: "Packed",
  READY_FOR_DISPATCH: "Ready",
};

const getStoredToken = () =>
  localStorage.getItem("packagingToken") ||
  sessionStorage.getItem("packagingToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token") ||
  "";

const resolveOrderId = (entry) => {
  const ord = entry?.order;
  if (ord && typeof ord === "object" && ord._id) return String(ord._id);
  if (entry?.orderId && typeof entry.orderId === "object" && entry.orderId._id) {
    return String(entry.orderId._id);
  }
  if (entry?.orderId) return String(entry.orderId);
  return "";
};

const PackagingOrders = () => {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [downloadingId, setDownloadingId] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadOrders = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      const token = getStoredToken();
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      const res = await getPackagingOrders(token);
      const rawList = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
          ? res.data
          : [];

      const validList = rawList.filter((entry) => {
        const ord = entry?.order;
        return Boolean(ord && (ord._id || ord.orderNumber));
      });

      setOrders(validList);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        localStorage.removeItem("packagingToken");
        localStorage.removeItem("packagingUser");
        navigate("/login", { replace: true });
        return;
      }
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load assigned packaging orders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleAdvanceStatus = async (orderId, nextStatus) => {
    if (!orderId || !nextStatus) return;
    try {
      setUpdatingId(orderId);
      setError("");
      setSuccess("");
      const token = getStoredToken();
      await updatePackagingStatus(orderId, nextStatus, token);
      const label = STATUS_STYLES[nextStatus]?.label || nextStatus;
      setSuccess(`Updated to ${label}.`);
      await loadOrders(true);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update packaging status."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const handleDownloadBill = async (orderId, orderNumber) => {
    if (!orderId) return;
    try {
      setDownloadingId(orderId);
      const token = getStoredToken();
      const res = await downloadPackagingOrderBill(orderId, token);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Bhagyamma-Hub-${orderNumber || orderId}-Bill.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to download order bill PDF."
      );
    } finally {
      setDownloadingId("");
    }
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((entry) => {
      const status = String(entry?.status || "ASSIGNED").toUpperCase();
      if (activeTab !== "ALL" && status !== activeTab) return false;
      if (!q) return true;

      const ord = entry?.order || {};
      const orderNo = String(ord.orderNumber || ord._id || "").toLowerCase();
      const custName = String(
        ord.deliveryDetails?.name || ord.customerName || ord.userId?.name || ""
      ).toLowerCase();
      const custMobile = String(
        ord.deliveryDetails?.mobile || ord.customerMobile || ord.userId?.mobile || ""
      ).toLowerCase();

      return (
        orderNo.includes(q) ||
        custName.includes(q) ||
        custMobile.includes(q)
      );
    });
  }, [orders, activeTab, search]);

  const headCellSx = {
    fontWeight: 700,
    bgcolor: "#F8FAFC",
    color: "#64748B",
    letterSpacing: "0.3px",
    textTransform: "uppercase",
    fontSize: { xs: "9.5px", sm: "11px" },
    px: { xs: "6px", sm: "16px" },
    py: { xs: "8px", sm: "11px" },
    borderBottom: "1px solid #E2E8F0",
  };

  const bodyCellSx = {
    px: { xs: "6px", sm: "16px" },
    py: { xs: "8px", sm: "12px" },
    borderBottom: "1px solid #F1F5F9",
    verticalAlign: "middle",
  };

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
      {/* CLEAN HEADER */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        gap={1}
        sx={{ mb: 1.5 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            fontWeight={800}
            sx={{
              fontSize: { xs: "16px", sm: "20px" },
              color: "#0F172A",
              lineHeight: 1.2,
            }}
          >
            Packaging Orders
          </Typography>
          <Typography
            color="text.secondary"
            sx={{ fontSize: { xs: "11px", sm: "12.5px" }, mt: 0.25 }}
          >
            Prepare and mark assigned orders ready for dispatch
          </Typography>
        </Box>

        <Button
          size="small"
          variant="outlined"
          color="success"
          startIcon={
            refreshing ? (
              <CircularProgress size={12} color="inherit" />
            ) : (
              <RefreshRoundedIcon sx={{ fontSize: 15 }} />
            )
          }
          onClick={() => loadOrders(true)}
          disabled={refreshing}
          sx={{
            minHeight: "30px !important",
            borderRadius: "999px",
            textTransform: "none",
            fontWeight: 700,
            fontSize: { xs: "11px", sm: "12px" },
            px: 1.5,
            py: 0.3,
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

      {/* FILTER PILLS + COMPACT SEARCH */}
      <Stack spacing={1} sx={{ mb: 1.5 }}>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.6 }}>
          {STATUS_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <Chip
                key={tab}
                size="small"
                label={TAB_LABELS[tab]}
                onClick={() => setActiveTab(tab)}
                sx={{
                  height: 24,
                  fontWeight: 700,
                  fontSize: "11px",
                  borderRadius: "999px",
                  bgcolor: active ? "#1B5E20" : "#FFFFFF",
                  color: active ? "#FFFFFF" : "#475569",
                  border: active ? "1px solid #1B5E20" : "1px solid #E2E8F0",
                  "&:hover": {
                    bgcolor: active ? "#144718" : "#F8FAFC",
                  },
                }}
              />
            );
          })}
        </Box>

        <TextField
          fullWidth
          size="small"
          placeholder="Search order number, customer, mobile..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{
            "& .MuiOutlinedInput-root": {
              height: 36,
              borderRadius: 2,
              bgcolor: "#FFFFFF",
              fontSize: "12px",
            },
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ fontSize: 17, color: "#94A3B8" }} />
              </InputAdornment>
            ),
          }}
        />
      </Stack>

      {/* PREMIUM 4-COLUMN TABLE */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
          <CircularProgress size={24} color="success" />
        </Box>
      ) : filteredOrders.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            border: "1px solid #E2E8F0",
            borderRadius: 2.5,
            textAlign: "center",
            py: 4,
            px: 2,
            bgcolor: "#FFFFFF",
          }}
        >
          <Inventory2OutlinedIcon sx={{ fontSize: 34, color: "#94A3B8", mb: 0.75 }} />
          <Typography fontWeight={700} sx={{ fontSize: "14px", color: "#1E293B" }}>
            No Packaging Orders
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: "11.5px", mt: 0.25 }}>
            Assigned orders will appear here.
          </Typography>
        </Paper>
      ) : (
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            width: "100%",
            maxWidth: "100%",
            border: "1px solid #E2E8F0",
            borderRadius: 2.5,
            bgcolor: "#FFFFFF",
            overflowX: "hidden",
          }}
        >
          <Table size="small" sx={{ width: "100%", tableLayout: "fixed" }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...headCellSx, width: { xs: "26%", sm: "24%" } }}>
                  Order
                </TableCell>
                <TableCell sx={{ ...headCellSx, width: { xs: "28%", sm: "30%" } }}>
                  Customer
                </TableCell>
                <TableCell align="center" sx={{ ...headCellSx, width: { xs: "21%", sm: "20%" } }}>
                  Status
                </TableCell>
                <TableCell align="right" sx={{ ...headCellSx, width: { xs: "25%", sm: "26%" } }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredOrders.map((entry, idx) => {
                const ord = entry.order || {};
                const orderId = resolveOrderId(entry);
                const status = String(entry.status || "ASSIGNED").toUpperCase();
                const nextStatus = NEXT_STATUS_MAP[status];
                const badge = STATUS_STYLES[status] || {
                  label: status,
                  bg: "#F1F5F9",
                  color: "#334155",
                  border: "#CBD5E1",
                };

                const customerName =
                  ord.deliveryDetails?.name ||
                  ord.customerName ||
                  ord.userId?.name ||
                  "Customer";
                const customerMobile =
                  ord.deliveryDetails?.mobile ||
                  ord.customerMobile ||
                  ord.userId?.mobile ||
                  "";

                return (
                  <TableRow
                    key={entry.assignmentId || orderId || idx}
                    hover
                    sx={{
                      "&:hover": { bgcolor: "#F8FAFC" },
                      "&:last-child td": { borderBottom: 0 },
                    }}
                  >
                    {/* 1. ORDER */}
                    <TableCell sx={{ ...bodyCellSx, wordBreak: "break-word" }}>
                      <Typography
                        fontWeight={700}
                        sx={{
                          fontSize: { xs: "10px", sm: "12.5px" },
                          color: "#0F172A",
                          lineHeight: 1.25,
                        }}
                      >
                        #{ord.orderNumber || "—"}
                      </Typography>
                    </TableCell>

                    {/* 2. CUSTOMER */}
                    <TableCell sx={{ ...bodyCellSx, overflowWrap: "anywhere" }}>
                      <Typography
                        fontWeight={600}
                        sx={{
                          fontSize: { xs: "10.5px", sm: "12.5px" },
                          color: "#1E293B",
                          lineHeight: 1.25,
                        }}
                      >
                        {customerName}
                      </Typography>
                      {customerMobile && (
                        <Typography
                          sx={{
                            display: "block",
                            fontSize: { xs: "9px", sm: "11px" },
                            color: "#64748B",
                            lineHeight: 1.25,
                            mt: 0.2,
                          }}
                        >
                          {customerMobile}
                        </Typography>
                      )}
                    </TableCell>

                    {/* 3. SINGLE-LINE STATUS PILL */}
                    <TableCell align="center" sx={bodyCellSx}>
                      <Box
                        sx={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          px: { xs: "7px", sm: "10px" },
                          py: "2.5px",
                          borderRadius: "999px",
                          bgcolor: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          fontWeight: 700,
                          fontSize: { xs: "9px", sm: "11px" },
                          lineHeight: 1.2,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {badge.label}
                      </Box>
                    </TableCell>

                    {/* 4. SLEEK COMPACT ACTIONS */}
                    <TableCell align="right" sx={bodyCellSx}>
                      <Stack
                        direction="column"
                        spacing={0.5}
                        alignItems="flex-end"
                      >
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Tooltip title="View Details">
                            <IconButton
                              size="small"
                              disabled={!orderId}
                              onClick={() => navigate(`/packaging/orders/${orderId}`)}
                              sx={{
                                width: 22,
                                height: 22,
                                minHeight: "22px !important",
                                p: 0,
                                bgcolor: "#F0FDF4",
                                color: "#15803D",
                                border: "1px solid #BBF7D0",
                                "&:hover": { bgcolor: "#DCFCE7" },
                              }}
                            >
                              <VisibilityOutlinedIcon sx={{ fontSize: 13 }} />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Bill PDF">
                            <IconButton
                              size="small"
                              disabled={!orderId || downloadingId === orderId}
                              onClick={() => handleDownloadBill(orderId, ord.orderNumber)}
                              sx={{
                                width: 22,
                                height: 22,
                                minHeight: "22px !important",
                                p: 0,
                                bgcolor: "#FFFBEB",
                                color: "#B45309",
                                border: "1px solid #FDE68A",
                                "&:hover": { bgcolor: "#FEF3C7" },
                              }}
                            >
                              {downloadingId === orderId ? (
                                <CircularProgress size={10} color="inherit" />
                              ) : (
                                <PictureAsPdfOutlinedIcon sx={{ fontSize: 13 }} />
                              )}
                            </IconButton>
                          </Tooltip>
                        </Stack>

                        {nextStatus && orderId && (
                          <Button
                            size="small"
                            variant="contained"
                            disabled={updatingId === orderId}
                            onClick={() => handleAdvanceStatus(orderId, nextStatus)}
                            sx={{
                              minWidth: "0 !important",
                              width: "auto",
                              height: { xs: "20px !important", sm: "24px !important" },
                              minHeight: { xs: "20px !important", sm: "24px !important" },
                              maxHeight: { xs: "20px !important", sm: "24px !important" },
                              px: { xs: "8px !important", sm: "12px !important" },
                              py: "0 !important",
                              borderRadius: "999px",
                              textTransform: "none",
                              fontWeight: 700,
                              fontSize: { xs: "9px !important", sm: "11px !important" },
                              lineHeight: 1,
                              whiteSpace: "nowrap",
                              bgcolor: "#6A1B9A",
                              color: "#FFFFFF",
                              boxShadow: "none",
                              "&:hover": {
                                bgcolor: "#4A148C",
                                boxShadow: "none",
                              },
                            }}
                          >
                            {updatingId === orderId
                              ? "..."
                              : NEXT_ACTION_LABELS[nextStatus]}
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default PackagingOrders;