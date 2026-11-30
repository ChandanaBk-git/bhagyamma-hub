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
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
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
  Inventory2Outlined,
  PersonAdd,
  ReceiptLong,
  ShoppingCart,
  WhatsApp,
} from "@mui/icons-material";
import api from "../../api/axios";
import { getProducts } from "../../services/product.service";
import { getImageUrl } from "../../utils/imageUrl";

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
      setAccountForm({ name: "", username: "", password: "", mobile: "" });
      if (created?._id) {
        setSelectedWholesaler(created._id);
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
      await api.post("/wholesale/orders", {
        wholesalerId: selectedWholesaler,
        items: orderItems,
        cgstRate: safeCgstRate,
        sgstRate: safeSgstRate,
      });

      setOrderItems([]);
      await loadData();
      setActiveTab(2);
      setMessage({
        type: "success",
        text: "Wholesale order created with CGST & SGST and sent to the wholesaler!",
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: err?.response?.data?.message || "Failed to create wholesale order.",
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
                              setSelectedWholesaler(w._id);
                              setActiveTab(1);
                            }}
                            sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                          >
                            New Order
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
                            <TableCell>{w.name}</TableCell>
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
                                    setSelectedWholesaler(w._id);
                                    setActiveTab(1);
                                  }}
                                  sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.75rem" }}
                                >
                                  New Order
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
              Add Wholesale Products, CGST & SGST
            </Typography>

            <Stack spacing={1.5}>
              <TextField
                select
                size="small"
                label="Select Wholesaler"
                value={selectedWholesaler}
                onChange={(e) => setSelectedWholesaler(e.target.value)}
              >
                {wholesalers.map((w) => (
                  <MenuItem key={w._id} value={w._id}>
                    {w.name} — @{w.username} ({w.mobile})
                  </MenuItem>
                ))}
              </TextField>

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
                      {submitting ? "Sending..." : "Send Order to Wholesaler"}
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
    </Box>
  );
};

export default Wholesale;