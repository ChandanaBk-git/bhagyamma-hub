import { useEffect, useState } from "react";
import {
  Alert,
  Autocomplete,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  Add,
  CheckCircle,
  Delete,
  Download,
  Edit,
  Inventory2Outlined,
  PersonAdd,
  ReceiptLong,
  ShoppingCart,
  WhatsApp,
} from "@mui/icons-material";
import api from "../../api/axios";
import { getProducts } from "../../services/product.service";
import { getImageUrl } from "../../utils/imageUrl";
import { downloadWholesaleInvoice } from "../../services/invoice.service";

const UNIT_OPTIONS = ["Kg", "Gram", "Litre", "Box", "Pack", "Bag", "Piece"];
const GST_PRESETS = [0, 5, 12, 18, 28];

const round2 = (num) => Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;
const fmt = (val) =>
  Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const extractProductArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.products)) return res.products;
  if (Array.isArray(res?.data?.products)) return res.data.products;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

const getProductImage = (productOrItem) => {
  if (!productOrItem) return "";
  const populated =
    typeof productOrItem.productId === "object" ? productOrItem.productId : null;
  const source = populated || productOrItem;

  const raw =
    (Array.isArray(source.images) && source.images[0]) ||
    source.image ||
    source.imageUrl ||
    productOrItem.image ||
    "";

  if (!raw) return "";
  const resolved = typeof raw === "object" ? raw.url || raw.secure_url || "" : raw;
  return resolved ? getImageUrl(resolved) : "";
};

const Wholesale = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  // 0 = Create Account | 1 = Product Ordering | 2 = Past Orders
  const [activeTab, setActiveTab] = useState(0);

  // Account Form State
  const [accountForm, setAccountForm] = useState({
    name: "",
    username: "",
    password: "",
    mobile: "",
    gstin: "",
    address: "",
  });
  const [createdCreds, setCreatedCreds] = useState(null);
  const [wholesalers, setWholesalers] = useState([]);

  // Product Ordering State
  const [products, setProducts] = useState([]);
  const [selectedWholesaler, setSelectedWholesaler] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [unit, setUnit] = useState("Kg");
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState("");
  const [cgstRate, setCgstRate] = useState(2.5);
  const [sgstRate, setSgstRate] = useState(2.5);
  const [orderItems, setOrderItems] = useState([]);
  const [carrier, setCarrier] = useState("");
  // Invoice (buyer) details printed on the GST invoice - entered by the manager
  const [buyerName, setBuyerName] = useState("");
  const [buyerGstin, setBuyerGstin] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");

  // Edit / delete existing orders
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Edit / delete wholesaler accounts
  const [editAcc, setEditAcc] = useState(null);
  const [editAccForm, setEditAccForm] = useState({
    name: "", username: "", mobile: "", gstin: "", address: "", password: "", isActive: true,
  });
  const [savingAcc, setSavingAcc] = useState(false);
  const [deleteAcc, setDeleteAcc] = useState(null);
  const [deletingAcc, setDeletingAcc] = useState(false);
  // Shown after an account is edited, so the manager can WhatsApp the new details
  const [updatedAcc, setUpdatedAcc] = useState(null);

  // Edit invoice details of an existing order
  const [editOrder, setEditOrder] = useState(null);
  const [editForm, setEditForm] = useState({ buyerName: "", buyerGstin: "", buyerAddress: "", carrier: "" });
  const [savingEdit, setSavingEdit] = useState(false);

  // Past Orders State
  const [orders, setOrders] = useState([]);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    const [prodResult, accResult, ordResult] = await Promise.allSettled([
      getProducts(),
      api.get("/wholesale/accounts"),
      api.get("/wholesale/orders"),
    ]);

    if (prodResult.status === "fulfilled") {
      setProducts(extractProductArray(prodResult.value));
    }
    if (accResult.status === "fulfilled") {
      setWholesalers(accResult.value?.data?.data || []);
    }
    if (ordResult.status === "fulfilled") {
      setOrders(ordResult.value?.data?.data || []);
    }

    const failed = [accResult, ordResult].find((r) => r.status === "rejected");
    if (failed) {
      setMessage({
        type: "error",
        text: failed.reason?.response?.data?.message || "Failed to load wholesale data.",
      });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTabChange = (_, newValue) => {
    setActiveTab(newValue);
    setMessage({ type: "", text: "" });
  };

  // 1. Create Wholesale Account
  const handleCreateAccount = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setMessage({ type: "", text: "" });
      const res = await api.post("/wholesale/accounts", accountForm);
      const created = res.data?.data;
      setCreatedCreds(created);
      setAccountForm({ name: "", username: "", password: "", mobile: "", gstin: "", address: "" });
      if (created?._id) {
        setSelectedWholesaler(created._id);
        setBuyerName("");
        setBuyerGstin("");
        setBuyerAddress("");
      }
      setMessage({
        type: "success",
        text: "Wholesale account created! Share credentials via WhatsApp or switch to Product Ordering.",
      });
      loadData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err?.response?.data?.message || "Could not create wholesale account.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openWhatsAppUpdate = (acc) => {
    const cleanPhone = String(acc.mobile || "").replace(/\D/g, "").slice(-10);
    const loginUrl = `${window.location.origin}/login`;
    const disabled = acc.isActive === false;

    const lines = [
      `Hello ${acc.name},`,
      `Your *Bhagyamma Hub Wholesale Account* information has been updated. Your account details are now:`,
      ``,
      `*Name:* ${acc.name}`,
      `*Username:* ${acc.username}`,
      `*Password:* ${acc.newPassword ? acc.newPassword : "unchanged (use your existing password)"}`,
      `*Mobile:* ${acc.mobile}`,
    ];
    if (acc.gstin) lines.push(`*GSTIN:* ${acc.gstin}`);
    if (acc.address) lines.push(`*Address:* ${acc.address}`);
    lines.push(``);
    lines.push(
      disabled
        ? `Your account is currently *disabled*. Please contact us for help.`
        : `*Login URL:* ${loginUrl}\nPlease login with the details above to view your wholesale orders.`
    );

    window.open(
      `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(lines.join("\n"))}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const openWhatsAppCredentials = (cred) => {
    const cleanPhone = String(cred.mobile || "").replace(/\D/g, "").slice(-10);
    const loginUrl = `${window.location.origin}/login`;
    const text =
      `Hello ${cred.name},\n` +
      `Your *Bhagyamma Hub Wholesale Account* is active.\n\n` +
      `*Login URL:* ${loginUrl}\n` +
      `*Username:* ${cred.username}\n` +
      `*Password:* ${cred.password || cred.plainPasswordHint}\n\n` +
      `Please login with these exact details to view your wholesale order and pay via PhonePe.`;

    window.open(
      `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // 2. Add Product Row (With Image)
  const handleAddItem = () => {
    if (!selectedProduct) {
      setMessage({ type: "error", text: "Please select a product." });
      return;
    }
    if (!price || Number(price) <= 0) {
      setMessage({ type: "error", text: "Please enter a valid wholesale price." });
      return;
    }

    const qty = Math.max(1, Number(quantity || 1));
    const unitPrice = Number(price);

    setOrderItems((prev) => [
      ...prev,
      {
        productId: selectedProduct._id,
        productName: selectedProduct.productName || selectedProduct.name,
        image: getProductImage(selectedProduct),
        unit,
        quantity: qty,
        price: unitPrice,
        total: round2(qty * unitPrice),
      },
    ]);

    setSelectedProduct(null);
    setQuantity(1);
    setPrice("");
    setMessage({ type: "", text: "" });
  };

  const applyGstPreset = (totalSlab) => {
    const half = round2(totalSlab / 2);
    setCgstRate(half);
    setSgstRate(half);
  };

  // Live CGST + SGST + Total Calculation
  const subtotal = round2(orderItems.reduce((sum, item) => sum + item.total, 0));
  const safeCgstRate = Math.max(0, Number(cgstRate) || 0);
  const safeSgstRate = Math.max(0, Number(sgstRate) || 0);
  const cgstAmount = round2((subtotal * safeCgstRate) / 100);
  const sgstAmount = round2((subtotal * safeSgstRate) / 100);
  const totalGst = round2(cgstAmount + sgstAmount);
  const grandTotal = round2(subtotal + totalGst);

  const handleCreateOrder = async () => {
    if (!selectedWholesaler) {
      setMessage({ type: "error", text: "Please select a wholesaler account." });
      return;
    }
    if (orderItems.length === 0) {
      setMessage({ type: "error", text: "Add at least one product to the order." });
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        wholesalerId: selectedWholesaler,
        items: orderItems,
        cgstRate: safeCgstRate,
        sgstRate: safeSgstRate,
        carrier: carrier.trim(),
        buyerName: buyerName.trim(),
        buyerGstin: buyerGstin.trim(),
        buyerAddress: buyerAddress.trim(),
      };

      const wasEditing = Boolean(editingOrderId);
      if (wasEditing) {
        await api.patch(`/wholesale/orders/${editingOrderId}`, payload);
      } else {
        await api.post("/wholesale/orders", payload);
      }

      setEditingOrderId(null);
      setOrderItems([]);
      setCarrier("");
      await loadData();
      setActiveTab(2);
      setMessage({
        type: "success",
        text: wasEditing
          ? "Order updated. Download the invoice again to see the changes."
          : "Wholesale order created with CGST & SGST and sent to the wholesaler!",
      });
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err?.response?.data?.message ||
          (editingOrderId ? "Failed to update the order." : "Failed to create wholesale order."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  // 3. Verify Payment
  const handleVerifyPayment = async (orderId) => {
    try {
      await api.patch(`/wholesale/orders/${orderId}/verify-payment`);
      setMessage({
        type: "success",
        text: "Payment verified! Order is now visible in Admin Orders for Packaging assignment.",
      });
      loadData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err?.response?.data?.message || "Failed to verify payment.",
      });
    }
  };

  const resetOrderForm = () => {
    setEditingOrderId(null);
    setOrderItems([]);
    setCarrier("");
    setBuyerName("");
    setBuyerGstin("");
    setBuyerAddress("");
    setCgstRate(2.5);
    setSgstRate(2.5);
    setSelectedProduct(null);
    setQuantity(1);
    setPrice("");
  };

  // Load an unpaid order into the Product Ordering form for editing
  const startEditOrder = (ord) => {
    const wid = String(ord.wholesalerId?._id || ord.wholesalerId || "");
    setEditingOrderId(ord._id);
    setSelectedWholesaler(wid);
    setBuyerName(ord.buyerName || ord.customerName || "");
    setBuyerGstin(ord.buyerGstin || "");
    setBuyerAddress(ord.buyerAddress || "");
    setCarrier(ord.carrier || "");
    setCgstRate(Number(ord.cgstRate ?? 2.5));
    setSgstRate(Number(ord.sgstRate ?? 2.5));
    setOrderItems(
      (ord.items || []).map((it) => {
        const populated = it.productId && typeof it.productId === "object";
        const qty = Math.max(1, Number(it.quantity) || 1);
        const rate = Number(it.price) || 0;
        return {
          productId: populated ? it.productId._id : it.productId,
          productName: it.productName,
          image: getProductImage(populated ? it.productId : it),
          unit: it.unit || "Unit",
          quantity: qty,
          price: rate,
          total: round2(qty * rate),
        };
      })
    );
    setMessage({ type: "", text: "" });
    setActiveTab(1);
  };

  const cancelEditOrder = () => {
    resetOrderForm();
    setSelectedWholesaler("");
    setActiveTab(2);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const paid = deleteTarget.paymentStatus === "PAID";
      await api.delete(`/wholesale/orders/${deleteTarget._id}${paid ? "?confirmPaid=true" : ""}`);
      setMessage({ type: "success", text: `Order ${deleteTarget.orderNumber} deleted.` });
      if (editingOrderId === deleteTarget._id) resetOrderForm();
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err?.response?.data?.message || "Could not delete the order.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const openEditAccount = (w) => {
    setEditAcc(w);
    setEditAccForm({
      name: w.name || "",
      username: w.username || "",
      mobile: w.mobile || "",
      gstin: w.gstin || "",
      address: w.address || "",
      password: "",
      isActive: w.isActive !== false,
    });
  };

  const handleSaveAccount = async () => {
    if (!editAccForm.name.trim() || !editAccForm.username.trim()) {
      setMessage({ type: "error", text: "Name and username are required." });
      return;
    }
    try {
      setSavingAcc(true);
      const payload = { ...editAccForm };
      if (!payload.password.trim()) delete payload.password; // blank = keep current password
      const res = await api.patch(`/wholesale/accounts/${editAcc._id}`, payload);
      const saved = res?.data?.data || {};
      setEditAcc(null);
      setUpdatedAcc({
        name: saved.name || editAccForm.name.trim(),
        username: saved.username || editAccForm.username.trim(),
        mobile: saved.mobile || editAccForm.mobile,
        gstin: saved.gstin ?? editAccForm.gstin,
        address: saved.address ?? editAccForm.address,
        isActive: saved.isActive ?? editAccForm.isActive,
        newPassword: editAccForm.password.trim(),
      });
      setMessage({ type: "success", text: "Wholesale account updated." });
      loadData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err?.response?.data?.message || "Could not update the account.",
      });
    } finally {
      setSavingAcc(false);
    }
  };

  // Orders that belong to the wholesaler being deleted
  const ordersOf = (w) =>
    w ? orders.filter((o) => String(o.wholesalerId?._id || o.wholesalerId) === String(w._id)) : [];
  const isLockedOrder = (o) =>
    o.paymentStatus === "PAID" || ["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(o.status);

  const handleConfirmDeleteAccount = async () => {
    if (!deleteAcc) return;
    try {
      setDeletingAcc(true);
      const hasOrders = ordersOf(deleteAcc).length > 0;
      await api.delete(`/wholesale/accounts/${deleteAcc._id}${hasOrders ? "?deleteOrders=true" : ""}`);
      if (String(selectedWholesaler) === String(deleteAcc._id)) {
        resetOrderForm();
        setSelectedWholesaler("");
      }
      setMessage({ type: "success", text: `Account ${deleteAcc.name} deleted.` });
      setDeleteAcc(null);
      loadData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err?.response?.data?.message || "Could not delete the account.",
      });
      setDeleteAcc(null);
    } finally {
      setDeletingAcc(false);
    }
  };

  const handleSelectWholesaler = (id) => {
    setSelectedWholesaler(id);
    // Clear the fields; the effect below pre-fills them from the wholesaler account.
    setBuyerName("");
    setBuyerGstin("");
    setBuyerAddress("");
  };

  // Pre-fill name, GSTIN and address from the selected wholesaler's account.
  // Runs when a wholesaler is chosen (also right after creating an account) and
  // when the wholesaler list finishes loading. The manager can still edit everything.
  useEffect(() => {
    if (!selectedWholesaler) return;
    if (buyerName || buyerGstin || buyerAddress) return;
    const w = wholesalers.find((x) => x._id === selectedWholesaler);
    if (!w) return;
    setBuyerName(w.name || "");
    setBuyerGstin(w.gstin || "");
    setBuyerAddress(w.address || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWholesaler, wholesalers]);

  const cleanGstin = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15);

  const openEditInvoice = (ord) => {
    setEditOrder(ord);
    setEditForm({
      buyerName: ord.buyerName || ord.customerName || "",
      buyerGstin: ord.buyerGstin || "",
      buyerAddress: ord.buyerAddress || "",
      carrier: ord.carrier || "",
    });
  };

  const handleSaveInvoiceDetails = async () => {
    if (!editForm.buyerName.trim()) {
      setMessage({ type: "error", text: "Buyer name is required for the invoice." });
      return;
    }
    try {
      setSavingEdit(true);
      await api.patch(`/wholesale/orders/${editOrder._id}/invoice-details`, editForm);
      setEditOrder(null);
      setMessage({ type: "success", text: "Invoice details saved. Download the invoice again to see them." });
      loadData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err?.response?.data?.message || "Could not save invoice details.",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDownloadInvoice = async (ord) => {
    try {
      await downloadWholesaleInvoice(ord._id, ord.invoiceNumber || ord.orderNumber);
    } catch (err) {
      setMessage({
        type: "error",
        text: err?.response?.status
          ? "Unable to download the GST invoice. Please try again."
          : "Network error while downloading the GST invoice.",
      });
    }
  };

  const pendingOrdersCount = orders.filter((o) => o.paymentStatus !== "PAID").length;
  const selectedProductImg = getProductImage(selectedProduct);

  return (
    <Box
      sx={{
        p: { xs: 1.25, sm: 2.5 },
        maxWidth: 1050,
        mx: "auto",
        width: "100%",
        overflowX: "hidden",
      }}
    >
      <Typography
        variant="h5"
        fontWeight={800}
        sx={{ mb: 1.5, fontSize: { xs: "1.2rem", sm: "1.5rem" } }}
      >
        Wholesale Management
      </Typography>

      {/* 3 TAPPABLE TABS (MOBILE RESPONSIVE) */}
      <Paper
        elevation={0}
        sx={{
          mb: 2,
          borderRadius: 2,
          border: "1px solid #DDE7DE",
          bgcolor: "#FFFFFF",
          overflow: "hidden",
        }}
      >
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant="fullWidth"
          textColor="inherit"
          TabIndicatorProps={{
            sx: { bgcolor: "#2E7D32", height: 3 },
          }}
          sx={{
            minHeight: { xs: 44, sm: 48 },
            "& .MuiTab-root": {
              minHeight: { xs: 44, sm: 48 },
              minWidth: 0,
              px: { xs: 0.75, sm: 2 },
              textTransform: "none",
              fontWeight: 700,
              fontSize: { xs: "0.72rem", sm: "0.88rem" },
              color: "#475569",
              "&.Mui-selected": {
                color: "#1B5E20",
                bgcolor: "#F1F8E9",
              },
            },
          }}
        >
          <Tab
            icon={<PersonAdd sx={{ fontSize: { xs: 16, sm: 20 } }} />}
            iconPosition="start"
            label={isMobile ? "Account" : "Create Account"}
          />
          <Tab
            icon={<ShoppingCart sx={{ fontSize: { xs: 16, sm: 20 } }} />}
            iconPosition="start"
            label={isMobile ? "Order" : "Product Ordering"}
          />
          <Tab
            icon={
              <Badge
                badgeContent={pendingOrdersCount}
                color="warning"
                sx={{ "& .MuiBadge-badge": { fontSize: "0.62rem", height: 15, minWidth: 15 } }}
              >
                <ReceiptLong sx={{ fontSize: { xs: 16, sm: 20 } }} />
              </Badge>
            }
            iconPosition="start"
            label={isMobile ? `Orders (${orders.length})` : `Past Orders (${orders.length})`}
          />
        </Tabs>
      </Paper>

      {message.text && (
        <Alert
          severity={message.type || "info"}
          sx={{ mb: 2, borderRadius: 2, fontSize: { xs: "0.78rem", sm: "0.875rem" } }}
        >
          {message.text}
        </Alert>
      )}

      {/* =========================================================
          TAB 0: ACCOUNT CREATION PAGE
      ========================================================= */}
      {activeTab === 0 && (
        <Stack spacing={2}>
          <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: { xs: 1.75, sm: 3 } }}>
              <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                Create Wholesale Account
              </Typography>

              <Stack component="form" spacing={1.5} onSubmit={handleCreateAccount}>
                <TextField
                  size="small"
                  label="Wholesaler Name"
                  required
                  value={accountForm.name}
                  onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                />
                <TextField
                  size="small"
                  label="Username (Login ID)"
                  required
                  value={accountForm.username}
                  onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value })}
                />
                <TextField
                  size="small"
                  label="Password"
                  required
                  value={accountForm.password}
                  onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                />
                <TextField
                  size="small"
                  label="Wholesaler WhatsApp Number"
                  placeholder="10-digit mobile number"
                  required
                  inputProps={{ maxLength: 10, inputMode: "numeric" }}
                  value={accountForm.mobile}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                    })
                  }
                />
                <TextField
                  size="small"
                  label="Wholesaler GSTIN (for tax invoice)"
                  placeholder="15-character GSTIN (optional)"
                  inputProps={{ maxLength: 15 }}
                  value={accountForm.gstin}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                    })
                  }
                />
                <TextField
                  size="small"
                  label="Billing Address (for tax invoice)"
                  multiline
                  minRows={2}
                  value={accountForm.address}
                  onChange={(e) => setAccountForm({ ...accountForm, address: e.target.value })}
                />
                <Button
                  type="submit"
                  variant="contained"
                  color="success"
                  disabled={submitting}
                  sx={{ fontWeight: 700, textTransform: "none", py: 1.1 }}
                >
                  {submitting ? "Creating..." : "Create Account"}
                </Button>
              </Stack>

              {createdCreds && (
                <Box sx={{ mt: 2, p: 1.5, bgcolor: "#E8F5E9", borderRadius: 1.5 }}>
                  <Typography variant="body2" fontWeight={700}>
                    Account Ready: {createdCreds.name} (@{createdCreds.username})
                  </Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      startIcon={<WhatsApp />}
                      onClick={() => openWhatsAppCredentials(createdCreds)}
                      sx={{
                        bgcolor: "#25D366",
                        color: "#FFFFFF",
                        fontWeight: 700,
                        textTransform: "none",
                        "&:hover": { bgcolor: "#1EBE5D" },
                      }}
                    >
                      Send on WhatsApp ({createdCreds.mobile})
                    </Button>
                    <Button
                      fullWidth
                      variant="outlined"
                      color="success"
                      onClick={() => setActiveTab(1)}
                      sx={{ fontWeight: 700, textTransform: "none" }}
                    >
                      Create Order for {createdCreds.name} →
                    </Button>
                  </Stack>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* REGISTERED WHOLESALERS LIST */}
          {wholesalers.length > 0 && (
            <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
              <CardContent sx={{ p: { xs: 1.75, sm: 2.5 } }}>
                <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1.25 }}>
                  Registered Wholesaler Accounts ({wholesalers.length})
                </Typography>

                {isMobile ? (
                  <Stack spacing={1.25}>
                    {wholesalers.map((w) => (
                      <Paper
                        key={w._id}
                        variant="outlined"
                        sx={{ p: 1.25, borderRadius: 1.5, bgcolor: "#FAFAFA" }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Box>
                            <Typography variant="body2" fontWeight={800}>
                              {w.name}{" "}
                              <Typography component="span" variant="caption" color="text.secondary">
                                ({w.wholesalerId})
                              </Typography>
                              {w.isActive === false && (
                                <Chip size="small" color="warning" label="Disabled" sx={{ ml: 0.75, height: 20 }} />
                              )}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              @{w.username} • {w.mobile}
                            </Typography>
                          </Box>
                        </Stack>
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          <Button
                            fullWidth
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<WhatsApp />}
                            onClick={() => openWhatsAppCredentials(w)}
                            sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                          >
                            WhatsApp
                          </Button>
                          <Button
                            fullWidth
                            size="small"
                            variant="contained"
                            color="success"
                            onClick={() => {
                              handleSelectWholesaler(w._id);
                              setActiveTab(1);
                            }}
                            sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                          >
                            New Order
                          </Button>
                        </Stack>
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          <Button
                            fullWidth
                            size="small"
                            variant="outlined"
                            color="primary"
                            startIcon={<Edit />}
                            onClick={() => openEditAccount(w)}
                            sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                          >
                            Edit
                          </Button>
                          <Button
                            fullWidth
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<Delete />}
                            onClick={() => setDeleteAcc(w)}
                            sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                          >
                            Delete
                          </Button>
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>
                ) : (
                  <Box sx={{ overflowX: "auto" }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>ID</TableCell>
                          <TableCell>Name</TableCell>
                          <TableCell>Username</TableCell>
                          <TableCell>Mobile</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {wholesalers.map((w) => (
                          <TableRow key={w._id}>
                            <TableCell>
                              <strong>{w.wholesalerId}</strong>
                            </TableCell>
                            <TableCell>
                              {w.name}
                              {w.isActive === false && (
                                <Chip size="small" color="warning" label="Disabled" sx={{ ml: 0.75, height: 20 }} />
                              )}
                            </TableCell>
                            <TableCell>@{w.username}</TableCell>
                            <TableCell>{w.mobile}</TableCell>
                            <TableCell align="right">
                              <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="success"
                                  startIcon={<WhatsApp />}
                                  onClick={() => openWhatsAppCredentials(w)}
                                  sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                                >
                                  WhatsApp
                                </Button>
                                <Button
                                  size="small"
                                  variant="contained"
                                  color="success"
                                  onClick={() => {
                                    handleSelectWholesaler(w._id);
                                    setActiveTab(1);
                                  }}
                                  sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                                >
                                  New Order
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="primary"
                                  startIcon={<Edit />}
                                  onClick={() => openEditAccount(w)}
                                  sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  startIcon={<Delete />}
                                  onClick={() => setDeleteAcc(w)}
                                  sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                                >
                                  Delete
                                </Button>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Box>
                )}
              </CardContent>
            </Card>
          )}
        </Stack>
      )}

      {/* =========================================================
          TAB 1: PRODUCT ORDERING PAGE (WITH PRODUCT IMAGES)
      ========================================================= */}
      {activeTab === 1 && (
        <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ p: { xs: 1.75, sm: 3 } }}>
            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
              {editingOrderId ? "Edit Wholesale Order" : "Add Wholesale Products, CGST & SGST"}
            </Typography>

            {editingOrderId && (
              <Alert
                severity="info"
                sx={{ mb: 1.5 }}
                action={
                  <Button color="inherit" size="small" onClick={cancelEditOrder} sx={{ textTransform: "none", fontWeight: 700 }}>
                    Cancel editing
                  </Button>
                }
              >
                You are editing an existing order. Change the products, prices, GST or invoice details and press
                Update Order.
              </Alert>
            )}

            <Stack spacing={1.5}>
              <TextField
                select
                size="small"
                label="Select Wholesaler"
                disabled={Boolean(editingOrderId)}
                value={selectedWholesaler}
                onChange={(e) => handleSelectWholesaler(e.target.value)}
              >
                {wholesalers.map((w) => (
                  <MenuItem key={w._id} value={w._id}>
                    {w.name} — @{w.username} ({w.mobile})
                  </MenuItem>
                ))}
              </TextField>

              {/* INVOICE DETAILS PRINTED ON THE GST INVOICE */}
              {selectedWholesaler && (
                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: "#F8FAF8" }}>
                  <Typography variant="body2" fontWeight={800} sx={{ mb: 1 }}>
                    GST Invoice Details (printed on the invoice)
                  </Typography>
                  <Stack spacing={1.25}>
                    <TextField
                      size="small"
                      label="Buyer Name (M/s.)"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                    />
                    <TextField
                      size="small"
                      label="Buyer GSTIN"
                      placeholder="15-character GSTIN"
                      value={buyerGstin}
                      onChange={(e) => setBuyerGstin(cleanGstin(e.target.value))}
                      error={buyerGstin.length > 0 && buyerGstin.length !== 15}
                      helperText={
                        buyerGstin.length > 0 && buyerGstin.length !== 15
                          ? "GSTIN must be exactly 15 characters"
                          : ""
                      }
                    />
                    <TextField
                      size="small"
                      label="Buyer Address"
                      multiline
                      minRows={2}
                      value={buyerAddress}
                      onChange={(e) => setBuyerAddress(e.target.value)}
                    />
                    <TextField
                      size="small"
                      label="Carrier / Transport (optional)"
                      value={carrier}
                      onChange={(e) => setCarrier(e.target.value)}
                    />
                  </Stack>
                </Paper>
              )}

              {/* PRODUCT AUTOCOMPLETE WITH PRODUCT THUMBNAILS */}
              <Autocomplete
                options={products}
                value={selectedProduct}
                onChange={(_, val) => setSelectedProduct(val)}
                getOptionLabel={(opt) =>
                  `${opt.productName || opt.name} (Retail: ₹${opt.price || 0})`
                }
                isOptionEqualToValue={(opt, val) => opt._id === val?._id}
                renderOption={(props, option) => {
                  const { key, ...restProps } = props;
                  const imgSrc = getProductImage(option);
                  const title = option.productName || option.name;

                  return (
                    <Box
                      component="li"
                      key={key || option._id}
                      {...restProps}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.25,
                        py: 0.75,
                        px: 1.25,
                        borderBottom: "1px solid #F1F5F9",
                      }}
                    >
                      <Avatar
                        variant="rounded"
                        src={imgSrc}
                        alt={title}
                        sx={{
                          width: 42,
                          height: 42,
                          bgcolor: "#F1F8E9",
                          border: "1px solid #E2E8F0",
                          flexShrink: 0,
                          "& img": { objectFit: "contain" },
                        }}
                      >
                        <Inventory2Outlined fontSize="small" color="disabled" />
                      </Avatar>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          noWrap
                          sx={{ fontSize: { xs: "0.8rem", sm: "0.875rem" } }}
                        >
                          {title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block" noWrap>
                          Retail: ₹{option.price || 0}
                          {option.weight ? ` • ${option.weight}` : ""}
                          {option.brand ? ` • ${option.brand}` : ""}
                        </Typography>
                      </Box>
                    </Box>
                  );
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    size="small"
                    label="Select Product Name"
                    InputProps={{
                      ...params.InputProps,
                      startAdornment: selectedProduct ? (
                        <InputAdornment position="start" sx={{ mr: 0.5 }}>
                          <Avatar
                            variant="rounded"
                            src={selectedProductImg}
                            alt={selectedProduct.productName || selectedProduct.name}
                            sx={{
                              width: 26,
                              height: 26,
                              bgcolor: "#F1F8E9",
                              "& img": { objectFit: "contain" },
                            }}
                          >
                            <Inventory2Outlined sx={{ fontSize: 15 }} />
                          </Avatar>
                        </InputAdornment>
                      ) : (
                        params.InputProps.startAdornment
                      ),
                    }}
                  />
                )}
              />

              {/* UNIT + QUANTITY + PRICE + ADD BUTTON */}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <Stack direction="row" spacing={1} sx={{ width: { xs: "100%", sm: "auto" } }}>
                  <TextField
                    select
                    size="small"
                    label="Unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    sx={{ flex: 1, minWidth: { sm: 105 } }}
                  >
                    {UNIT_OPTIONS.map((u) => (
                      <MenuItem key={u} value={u}>
                        {u}
                      </MenuItem>
                    ))}
                  </TextField>

                  <TextField
                    size="small"
                    type="number"
                    label="Quantity"
                    inputProps={{ min: 1 }}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    sx={{ flex: 1, minWidth: { sm: 100 } }}
                  />
                </Stack>

                <TextField
                  size="small"
                  type="number"
                  label="Wholesale Price (₹)"
                  inputProps={{ min: 1 }}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  sx={{ flex: 1 }}
                />

                <Button
                  variant="contained"
                  color="success"
                  startIcon={<Add />}
                  onClick={handleAddItem}
                  sx={{
                    fontWeight: 700,
                    textTransform: "none",
                    whiteSpace: "nowrap",
                    minHeight: 40,
                  }}
                >
                  Add Product
                </Button>
              </Stack>

              {/* CGST & SGST INPUTS + QUICK SLABS */}
              <Box
                sx={{
                  p: 1.25,
                  bgcolor: "#F8FAFC",
                  borderRadius: 1.5,
                  border: "1px solid #E2E8F0",
                }}
              >
                <Stack
                  direction="row"
                  spacing={0.75}
                  alignItems="center"
                  flexWrap="wrap"
                  useFlexGap
                  sx={{ mb: 1.25 }}
                >
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    Quick GST Slabs:
                  </Typography>
                  {GST_PRESETS.map((slab) => {
                    const active = round2(safeCgstRate + safeSgstRate) === slab;
                    return (
                      <Chip
                        key={slab}
                        size="small"
                        label={`${slab}% (${slab / 2}% + ${slab / 2}%)`}
                        color={active ? "success" : "default"}
                        variant={active ? "filled" : "outlined"}
                        onClick={() => applyGstPreset(slab)}
                        sx={{ fontWeight: 700, fontSize: "0.7rem" }}
                      />
                    );
                  })}
                </Stack>

                <Stack direction="row" spacing={1.25}>
                  <TextField
                    size="small"
                    type="number"
                    label="CGST (%)"
                    inputProps={{ min: 0, step: "0.1" }}
                    value={cgstRate}
                    onChange={(e) => setCgstRate(e.target.value)}
                    fullWidth
                  />
                  <TextField
                    size="small"
                    type="number"
                    label="SGST (%)"
                    inputProps={{ min: 0, step: "0.1" }}
                    value={sgstRate}
                    onChange={(e) => setSgstRate(e.target.value)}
                    fullWidth
                  />
                </Stack>
              </Box>

              {/* ADDED ORDER ITEMS WITH IMAGES */}
              {orderItems.length > 0 && (
                <Box sx={{ border: "1px solid #E0E0E0", borderRadius: 1.5, p: { xs: 1, sm: 1.5 } }}>
                  {isMobile ? (
                    <Stack spacing={1}>
                      {orderItems.map((item, idx) => (
                        <Paper
                          key={idx}
                          variant="outlined"
                          sx={{ p: 1, borderRadius: 1.5, bgcolor: "#FFFFFF" }}
                        >
                          <Stack direction="row" spacing={1.25} alignItems="center">
                            <Avatar
                              variant="rounded"
                              src={item.image}
                              alt={item.productName}
                              sx={{
                                width: 46,
                                height: 46,
                                bgcolor: "#F1F8E9",
                                border: "1px solid #E2E8F0",
                                flexShrink: 0,
                                "& img": { objectFit: "contain" },
                              }}
                            >
                              <Inventory2Outlined fontSize="small" color="disabled" />
                            </Avatar>

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography variant="body2" fontWeight={700} noWrap>
                                {item.productName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" display="block">
                                {item.quantity} {item.unit} × ₹{fmt(item.price)}
                              </Typography>
                              <Typography variant="body2" fontWeight={800} color="success.main">
                                ₹{fmt(item.total)}
                              </Typography>
                            </Box>

                            <IconButton
                              size="small"
                              color="error"
                              onClick={() =>
                                setOrderItems((prev) => prev.filter((_, i) => i !== idx))
                              }
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Stack>
                        </Paper>
                      ))}
                    </Stack>
                  ) : (
                    <Box sx={{ overflowX: "auto" }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Product</TableCell>
                            <TableCell>Unit</TableCell>
                            <TableCell>Qty</TableCell>
                            <TableCell>Price</TableCell>
                            <TableCell>Total</TableCell>
                            <TableCell />
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {orderItems.map((item, idx) => (
                            <TableRow key={idx}>
                              <TableCell>
                                <Stack direction="row" spacing={1.25} alignItems="center">
                                  <Avatar
                                    variant="rounded"
                                    src={item.image}
                                    alt={item.productName}
                                    sx={{
                                      width: 38,
                                      height: 38,
                                      bgcolor: "#F1F8E9",
                                      border: "1px solid #E2E8F0",
                                      "& img": { objectFit: "contain" },
                                    }}
                                  >
                                    <Inventory2Outlined fontSize="small" color="disabled" />
                                  </Avatar>
                                  <Typography variant="body2" fontWeight={600}>
                                    {item.productName}
                                  </Typography>
                                </Stack>
                              </TableCell>
                              <TableCell>{item.unit}</TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>₹{fmt(item.price)}</TableCell>
                              <TableCell>
                                <strong>₹{fmt(item.total)}</strong>
                              </TableCell>
                              <TableCell>
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() =>
                                    setOrderItems((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                >
                                  <Delete fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </Box>
                  )}

                  <Divider sx={{ my: 1.25 }} />

                  {/* SUBTOTAL + CGST + SGST BREAKDOWN */}
                  <Stack spacing={0.5} sx={{ px: 0.5, mb: 1.25 }}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        Subtotal (Taxable Amount):
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        ₹{fmt(subtotal)}
                      </Typography>
                    </Stack>

                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        CGST ({safeCgstRate}%):
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        +₹{fmt(cgstAmount)}
                      </Typography>
                    </Stack>

                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        SGST ({safeSgstRate}%):
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        +₹{fmt(sgstAmount)}
                      </Typography>
                    </Stack>

                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        Total GST ({round2(safeCgstRate + safeSgstRate)}%):
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        +₹{fmt(totalGst)}
                      </Typography>
                    </Stack>
                  </Stack>

                  <Divider sx={{ my: 1 }} />

                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "stretch", sm: "center" }}
                    gap={1}
                  >
                    <Typography fontWeight={900} color="success.main">
                      Grand Total Payable: ₹{fmt(grandTotal)}
                    </Typography>
                    <Button
                      variant="contained"
                      color="success"
                      onClick={handleCreateOrder}
                      disabled={submitting}
                      sx={{ fontWeight: 700, textTransform: "none", py: 1 }}
                    >
                      {submitting
                        ? editingOrderId
                          ? "Updating..."
                          : "Sending..."
                        : editingOrderId
                        ? "Update Order"
                        : "Send Order to Wholesaler"}
                    </Button>
                  </Stack>
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* =========================================================
          TAB 2: PAST ORDERS & PAYMENT VERIFICATION PAGE
      ========================================================= */}
      {activeTab === 2 && (
        <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ p: { xs: 1.75, sm: 3 } }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 1.5 }}
            >
              <Typography variant="subtitle1" fontWeight={800}>
                Past Wholesale Orders
              </Typography>
              <Button
                size="small"
                variant="outlined"
                color="success"
                onClick={loadData}
                sx={{ textTransform: "none", fontWeight: 700 }}
              >
                Refresh
              </Button>
            </Stack>

            {orders.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
                No wholesale orders created yet. Switch to the <strong>Product Ordering</strong> tab to create one.
              </Typography>
            ) : isMobile ? (
              /* MOBILE RESPONSIVE ORDER CARDS */
              <Stack spacing={1.5}>
                {orders.map((ord) => (
                  <Paper
                    key={ord._id}
                    variant="outlined"
                    sx={{ p: 1.5, borderRadius: 2, bgcolor: "#FAFAFA" }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight={900}>
                        {ord.orderNumber}
                      </Typography>
                      <Chip
                        size="small"
                        label={ord.paymentStatus}
                        color={ord.paymentStatus === "PAID" ? "success" : "warning"}
                        sx={{ fontWeight: 700, fontSize: "0.7rem" }}
                      />
                    </Stack>

                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                      {ord.customerName} • {ord.customerMobile}
                    </Typography>

                    <Stack spacing={0.75} sx={{ mb: 1 }}>
                      {ord.items?.map((item, idx) => (
                        <Stack key={idx} direction="row" spacing={1} alignItems="center">
                          <Avatar
                            variant="rounded"
                            src={getProductImage(item)}
                            alt={item.productName}
                            sx={{
                              width: 34,
                              height: 34,
                              bgcolor: "#FFFFFF",
                              border: "1px solid #E2E8F0",
                              "& img": { objectFit: "contain" },
                            }}
                          >
                            <Inventory2Outlined sx={{ fontSize: 16 }} color="disabled" />
                          </Avatar>
                          <Typography variant="caption" fontWeight={600} sx={{ flex: 1 }}>
                            {item.productName} [{item.unit}] × {item.quantity}
                          </Typography>
                          <Typography variant="caption" fontWeight={700}>
                            ₹{fmt(item.total)}
                          </Typography>
                        </Stack>
                      ))}
                    </Stack>

                    <Divider sx={{ my: 1 }} />

                    <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">
                        Subtotal: ₹{fmt(ord.subtotal)} | CGST ({Number(ord.cgstRate || 0)}%): ₹
                        {fmt(ord.cgstAmount)} | SGST ({Number(ord.sgstRate || 0)}%): ₹
                        {fmt(ord.sgstAmount)}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ mt: 1 }}
                    >
                      <Typography variant="body2" fontWeight={900} color="success.main">
                        Total: ₹{fmt(ord.finalAmount)}
                      </Typography>

                      {["PENDING", "FAILED"].includes(ord.paymentStatus) && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          startIcon={<Edit />}
                          onClick={() => startEditOrder(ord)}
                          sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                        >
                          Edit Order
                        </Button>
                      )}

                      <Button
                        size="small"
                        variant="outlined"
                        color="inherit"
                        onClick={() => openEditInvoice(ord)}
                        sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                      >
                        Invoice Details
                      </Button>

                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<Delete />}
                        onClick={() => setDeleteTarget(ord)}
                        sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                      >
                        Delete
                      </Button>

                      <Button
                        size="small"
                        variant="outlined"
                        color="success"
                        startIcon={<Download />}
                        onClick={() => handleDownloadInvoice(ord)}
                        sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                      >
                        Invoice
                      </Button>

                      {ord.paymentStatus !== "PAID" ? (
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          startIcon={<CheckCircle />}
                          onClick={() => handleVerifyPayment(ord._id)}
                          sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                        >
                          Verify Payment
                        </Button>
                      ) : (
                        <Chip size="small" label="Verified" color="primary" />
                      )}
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            ) : (
              /* DESKTOP / TABLET TABLE */
              <Box sx={{ overflowX: "auto" }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Order No</TableCell>
                      <TableCell>Wholesaler</TableCell>
                      <TableCell>Products</TableCell>
                      <TableCell>Subtotal</TableCell>
                      <TableCell>CGST</TableCell>
                      <TableCell>SGST</TableCell>
                      <TableCell>Grand Total</TableCell>
                      <TableCell>Payment</TableCell>
                      <TableCell>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {orders.map((ord) => (
                      <TableRow key={ord._id}>
                        <TableCell>
                          <strong>{ord.orderNumber}</strong>
                          {ord.invoiceNumber && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              Inv: {ord.invoiceNumber}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          {ord.customerName} ({ord.customerMobile})
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.5}>
                            {ord.items?.map((i, idx) => (
                              <Stack key={idx} direction="row" spacing={0.75} alignItems="center">
                                <Avatar
                                  variant="rounded"
                                  src={getProductImage(i)}
                                  alt={i.productName}
                                  sx={{
                                    width: 28,
                                    height: 28,
                                    bgcolor: "#F8FAFC",
                                    border: "1px solid #E2E8F0",
                                    "& img": { objectFit: "contain" },
                                  }}
                                >
                                  <Inventory2Outlined sx={{ fontSize: 14 }} color="disabled" />
                                </Avatar>
                                <Typography variant="caption" fontWeight={600}>
                                  {i.productName} [{i.unit}] × {i.quantity}
                                </Typography>
                              </Stack>
                            ))}
                          </Stack>
                        </TableCell>
                        <TableCell>₹{fmt(ord.subtotal)}</TableCell>
                        <TableCell>
                          ₹{fmt(ord.cgstAmount)} ({Number(ord.cgstRate || 0)}%)
                        </TableCell>
                        <TableCell>
                          ₹{fmt(ord.sgstAmount)} ({Number(ord.sgstRate || 0)}%)
                        </TableCell>
                        <TableCell>
                          <strong>₹{fmt(ord.finalAmount)}</strong>
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={ord.paymentStatus}
                            color={ord.paymentStatus === "PAID" ? "success" : "warning"}
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<Download />}
                            onClick={() => handleDownloadInvoice(ord)}
                            sx={{ textTransform: "none", fontWeight: 700, whiteSpace: "nowrap", mb: 0.75 }}
                          >
                            GST Invoice
                          </Button>
                          <br />
                          {["PENDING", "FAILED"].includes(ord.paymentStatus) && (
                            <Button
                              size="small"
                              variant="text"
                              color="primary"
                              startIcon={<Edit />}
                              onClick={() => startEditOrder(ord)}
                              sx={{ textTransform: "none", fontWeight: 700, whiteSpace: "nowrap", mb: 0.5 }}
                            >
                              Edit Order
                            </Button>
                          )}
                          <Button
                            size="small"
                            variant="text"
                            color="inherit"
                            onClick={() => openEditInvoice(ord)}
                            sx={{ textTransform: "none", fontWeight: 700, whiteSpace: "nowrap", mb: 0.5 }}
                          >
                            Invoice Details
                          </Button>
                          <Button
                            size="small"
                            variant="text"
                            color="error"
                            startIcon={<Delete />}
                            onClick={() => setDeleteTarget(ord)}
                            sx={{ textTransform: "none", fontWeight: 700, whiteSpace: "nowrap", mb: 0.5 }}
                          >
                            Delete
                          </Button>
                          <br />
                          {ord.paymentStatus !== "PAID" ? (
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<CheckCircle />}
                              onClick={() => handleVerifyPayment(ord._id)}
                              sx={{ textTransform: "none", fontWeight: 700, whiteSpace: "nowrap" }}
                            >
                              Verify Payment
                            </Button>
                          ) : (
                            <Chip
                              size="small"
                              label="Verified (Ready for Admin Packaging)"
                              color="primary"
                            />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* EDIT WHOLESALER ACCOUNT */}
      <Dialog open={Boolean(editAcc)} onClose={() => !savingAcc && setEditAcc(null)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 800 }}>
          Edit Wholesale Account {editAcc ? `(${editAcc.wholesalerId})` : ""}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <TextField
              size="small"
              label="Name"
              required
              value={editAccForm.name}
              onChange={(e) => setEditAccForm({ ...editAccForm, name: e.target.value })}
            />
            <TextField
              size="small"
              label="Username"
              required
              value={editAccForm.username}
              onChange={(e) =>
                setEditAccForm({ ...editAccForm, username: e.target.value.toLowerCase().replace(/\s/g, "") })
              }
            />
            <TextField
              size="small"
              label="Mobile (10 digits)"
              value={editAccForm.mobile}
              inputProps={{ maxLength: 10 }}
              onChange={(e) => setEditAccForm({ ...editAccForm, mobile: e.target.value.replace(/\D/g, "") })}
            />
            <TextField
              size="small"
              label="GSTIN"
              value={editAccForm.gstin}
              onChange={(e) =>
                setEditAccForm({
                  ...editAccForm,
                  gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15),
                })
              }
              error={editAccForm.gstin.length > 0 && editAccForm.gstin.length !== 15}
              helperText={
                editAccForm.gstin.length > 0 && editAccForm.gstin.length !== 15
                  ? "GSTIN must be exactly 15 characters"
                  : ""
              }
            />
            <TextField
              size="small"
              label="Billing Address"
              multiline
              minRows={2}
              value={editAccForm.address}
              onChange={(e) => setEditAccForm({ ...editAccForm, address: e.target.value })}
            />
            <TextField
              size="small"
              label="New Password (leave blank to keep the current one)"
              value={editAccForm.password}
              onChange={(e) => setEditAccForm({ ...editAccForm, password: e.target.value })}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={editAccForm.isActive}
                  onChange={(e) => setEditAccForm({ ...editAccForm, isActive: e.target.checked })}
                />
              }
              label={editAccForm.isActive ? "Account active (can log in)" : "Account disabled (cannot log in)"}
            />
            <Typography variant="caption" color="text.secondary">
              Changes apply to new orders. Existing orders and invoices keep the details they were created with
              (use Edit Order / Invoice Details to change those).
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditAcc(null)} disabled={savingAcc} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="success"
            onClick={handleSaveAccount}
            disabled={savingAcc}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {savingAcc ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ACCOUNT UPDATED - SEND DETAILS ON WHATSAPP */}
      <Dialog open={Boolean(updatedAcc)} onClose={() => setUpdatedAcc(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Account updated</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1.5 }}>
            Send the updated details to the wholesaler on WhatsApp so they know about the change.
          </Typography>
          {updatedAcc && (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: "#F8FAF8" }}>
              <Typography variant="body2"><strong>Name:</strong> {updatedAcc.name}</Typography>
              <Typography variant="body2"><strong>Username:</strong> {updatedAcc.username}</Typography>
              <Typography variant="body2">
                <strong>Password:</strong> {updatedAcc.newPassword || "unchanged"}
              </Typography>
              <Typography variant="body2"><strong>Mobile:</strong> {updatedAcc.mobile}</Typography>
              {updatedAcc.gstin && (
                <Typography variant="body2"><strong>GSTIN:</strong> {updatedAcc.gstin}</Typography>
              )}
              {updatedAcc.address && (
                <Typography variant="body2"><strong>Address:</strong> {updatedAcc.address}</Typography>
              )}
              {updatedAcc.isActive === false && (
                <Typography variant="body2" color="warning.main" fontWeight={700}>
                  Account is disabled
                </Typography>
              )}
            </Paper>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setUpdatedAcc(null)} sx={{ textTransform: "none" }}>
            Close
          </Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<WhatsApp />}
            onClick={() => {
              openWhatsAppUpdate(updatedAcc);
              setUpdatedAcc(null);
            }}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            Send on WhatsApp
          </Button>
        </DialogActions>
      </Dialog>

      {/* DELETE WHOLESALER ACCOUNT */}
      <Dialog open={Boolean(deleteAcc)} onClose={() => !deletingAcc && setDeleteAcc(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Delete wholesale account?</DialogTitle>
        <DialogContent>
          {(() => {
            const linked = ordersOf(deleteAcc);
            const locked = linked.filter(isLockedOrder);
            return (
              <>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>{deleteAcc?.name}</strong> ({deleteAcc?.wholesalerId}) will be permanently deleted and can no
                  longer log in. This cannot be undone.
                </Typography>
                {linked.length > 0 && locked.length === 0 && (
                  <Alert severity="warning">
                    This account has {linked.length} unpaid order(s). They will be deleted together with the account.
                  </Alert>
                )}
                {locked.length > 0 && (
                  <Alert severity="error">
                    This account has {locked.length} paid or dispatched order(s). Their invoices must be kept, so the
                    account cannot be deleted. Use Edit and switch the account off (disabled) instead.
                  </Alert>
                )}
              </>
            );
          })()}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteAcc(null)} disabled={deletingAcc} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDeleteAccount}
            disabled={deletingAcc || ordersOf(deleteAcc).some(isLockedOrder)}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {deletingAcc ? "Deleting..." : "Yes, delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* DELETE ORDER CONFIRMATION */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Delete order?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Order <strong>{deleteTarget?.orderNumber}</strong>
            {deleteTarget?.invoiceNumber ? ` (Invoice ${deleteTarget.invoiceNumber})` : ""} for{" "}
            <strong>{deleteTarget?.buyerName || deleteTarget?.customerName}</strong> will be permanently deleted.
            This cannot be undone.
          </Typography>
          {deleteTarget?.paymentStatus === "PAID" && (
            <Alert severity="warning">
              This order is already <strong>paid</strong>. Deleting it removes the sale and its invoice number from your
              records. Make sure you have refunded or adjusted the payment.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDelete}
            disabled={deleting}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {deleting ? "Deleting..." : "Yes, delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* EDIT INVOICE DETAILS DIALOG */}
      <Dialog open={Boolean(editOrder)} onClose={() => setEditOrder(null)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 800 }}>
          Edit GST Invoice Details {editOrder?.invoiceNumber ? `(Invoice ${editOrder.invoiceNumber})` : ""}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <TextField
              size="small"
              label="Buyer Name (M/s.)"
              required
              value={editForm.buyerName}
              onChange={(e) => setEditForm({ ...editForm, buyerName: e.target.value })}
            />
            <TextField
              size="small"
              label="Buyer GSTIN"
              value={editForm.buyerGstin}
              onChange={(e) => setEditForm({ ...editForm, buyerGstin: cleanGstin(e.target.value) })}
              error={editForm.buyerGstin.length > 0 && editForm.buyerGstin.length !== 15}
              helperText={
                editForm.buyerGstin.length > 0 && editForm.buyerGstin.length !== 15
                  ? "GSTIN must be exactly 15 characters"
                  : ""
              }
            />
            <TextField
              size="small"
              label="Buyer Address"
              multiline
              minRows={2}
              value={editForm.buyerAddress}
              onChange={(e) => setEditForm({ ...editForm, buyerAddress: e.target.value })}
            />
            <TextField
              size="small"
              label="Carrier / Transport"
              value={editForm.carrier}
              onChange={(e) => setEditForm({ ...editForm, carrier: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditOrder(null)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="success"
            disabled={savingEdit}
            onClick={handleSaveInvoiceDetails}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {savingEdit ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Wholesale;