import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Divider,
  Grid,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  ArrowBack,
  CheckCircleOutline,
  LockOutlined,
  PlaceOutlined,
  ShoppingBagOutlined,
} from "@mui/icons-material";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import { useCart } from "../../context/CartContext";
import useAuth from "../../hooks/useAuth";

import {
  createPhonePePayment,
  createGuestPhonePePayment,
  openPhonePeCheckout,
} from "../../services/payment.service";


/* =========================================================
   DELIVERY CONFIGURATION
========================================================= */

const DELIVERY_CHARGE = 50;


/* =========================================================
   HELPERS
========================================================= */

const getNumber = (value) => {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : 0;
};


const getCartItems = (cart) => {
  if (!cart) {
    return [];
  }

  if (Array.isArray(cart.items)) {
    return cart.items;
  }

  if (Array.isArray(cart.cartItems)) {
    return cart.cartItems;
  }

  if (Array.isArray(cart.products)) {
    return cart.products;
  }

  if (Array.isArray(cart)) {
    return cart;
  }

  return [];
};


const getProduct = (item) => {
  if (!item) {
    return {};
  }

  return (
    item.product ||
    item.productId ||
    item.productDetails ||
    {}
  );
};


const getProductName = (item) => {
  const product = getProduct(item);

  return (
    item?.productName ||
    product?.productName ||
    product?.name ||
    "Product"
  );
};


const getProductPrice = (item) => {
  const product = getProduct(item);

  return getNumber(
    item?.price ??
      item?.productPrice ??
      product?.price ??
      product?.sellingPrice ??
      0
  );
};


const getQuantity = (item) => {
  return Math.max(
    1,
    getNumber(
      item?.quantity ??
        item?.qty ??
        item?.count ??
        1
    )
  );
};


const isValidEmailWithExtension = (email) => {
  const trimmed = String(email || "").trim();
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed);
};


/* =========================================================
   COMPACT TEXT FIELD STYLE
========================================================= */

const compactFieldSx = {
  "& .MuiOutlinedInput-root": {
    minHeight: {
      xs: 40,
      sm: 42,
    },

    height: {
      xs: 40,
      sm: 42,
    },

    borderRadius: 0,

    backgroundColor: "#fff",

    "& fieldset": {
      borderColor: "#C9CEC9",
    },

    "&:hover fieldset": {
      borderColor: "#8DB58F",
    },

    "&.Mui-focused fieldset": {
      borderColor: "#2E7D32",
      borderWidth: "1px",
    },
  },

  "& .MuiInputBase-input": {
    padding: {
      xs: "9px 12px",
      sm: "10px 12px",
    },

    fontSize: {
      xs: "0.68rem",
      sm: "0.72rem",
    },

    lineHeight: 1.2,
  },

  "& .MuiInputLabel-root": {
    fontSize: {
      xs: "0.68rem",
      sm: "0.72rem",
    },
  },

  "& .MuiInputLabel-root.MuiInputLabel-shrink": {
    fontSize: {
      xs: "0.62rem",
      sm: "0.66rem",
    },
  },
};


const compactMultilineSx = {
  ...compactFieldSx,

  "& .MuiOutlinedInput-root": {
    minHeight: {
      xs: 62,
      sm: 68,
    },

    height: "auto",

    borderRadius: 0,

    alignItems: "flex-start",

    backgroundColor: "#fff",

    "& fieldset": {
      borderColor: "#C9CEC9",
    },

    "&:hover fieldset": {
      borderColor: "#8DB58F",
    },

    "&.Mui-focused fieldset": {
      borderColor: "#2E7D32",
      borderWidth: "1px",
    },
  },

  "& .MuiInputBase-input": {
    padding: {
      xs: "11px 12px",
      sm: "12px",
    },

    fontSize: {
      xs: "0.68rem",
      sm: "0.72rem",
    },

    lineHeight: 1.35,
  },
};


/* =========================================================
   CHECKOUT COMPONENT
========================================================= */

const Checkout = () => {
  const navigate = useNavigate();
  const { user } = useAuth();


  /* =======================================================
     CART
  ======================================================= */

  const {
    cart,
    loading: cartLoading,
  } = useCart();


  /* =======================================================
     CART ITEMS
  ======================================================= */

  const items = useMemo(
    () => getCartItems(cart),
    [cart]
  );


  /* =======================================================
     SUBTOTAL
  ======================================================= */

  const subtotal = useMemo(() => {
    return items.reduce(
      (total, item) => {
        const price = getProductPrice(item);
        const quantity = getQuantity(item);

        return total + price * quantity;
      },
      0
    );
  }, [items]);


  /* =======================================================
     DELIVERY CHARGE
     ALWAYS ₹50 FOR NON-EMPTY CART
  ======================================================= */

  const deliveryCharge = useMemo(() => {
    if (
      items.length === 0 ||
      subtotal <= 0
    ) {
      return 0;
    }

    return DELIVERY_CHARGE;
  }, [
    items.length,
    subtotal,
  ]);


  /* =======================================================
     MEMBER DISCOUNT
  ======================================================= */

  const isActiveMember =
    String(user?.membershipStatus || "").toLowerCase() ===
    "active";

  const discount = useMemo(() => {
    if (!isActiveMember || subtotal <= 0) {
      return 0;
    }

    return Number(
      (subtotal * 0.20).toFixed(2)
    );
  }, [
    isActiveMember,
    subtotal,
  ]);


  /* =======================================================
     PRODUCT PAYABLE
  ======================================================= */

  const productPayable = useMemo(() => {
    return Math.max(
      0,
      subtotal - discount
    );
  }, [
    subtotal,
    discount,
  ]);


  /* =======================================================
     FINAL AMOUNT
  ======================================================= */

  const finalAmount = useMemo(() => {
    return productPayable + deliveryCharge;
  }, [
    productPayable,
    deliveryCharge,
  ]);


  /* =======================================================
     FORM
  ======================================================= */

  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    address: "",
    place: "",
    city: "",
    district: "",
    state: "Karnataka",
    pincode: "",
  });


  /* =======================================================
     PINCODE LOCATION STATES
  ======================================================= */

  const [placesList, setPlacesList] = useState([]);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeStatus, setPincodeStatus] = useState({
    valid: false,
    message: "",
  });
  const lastFetchedPincodeRef = useRef("");


  /* =======================================================
     STATES
  ======================================================= */

  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  /* =======================================================
     FETCH EXACT PLACE, CITY & DISTRICT FROM 6-DIGIT PINCODE
  ======================================================= */

  const lookupPincode = useCallback(async (rawPincode) => {
    const cleanPin = String(rawPincode || "")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (cleanPin.length !== 6) {
      setPlacesList([]);
      setPincodeStatus({ valid: false, message: "" });
      lastFetchedPincodeRef.current = "";
      return;
    }

    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      setPlacesList([]);
      setPincodeStatus({
        valid: false,
        message: "Please enter a valid 6-digit Indian pincode.",
      });
      return;
    }

    if (lastFetchedPincodeRef.current === cleanPin) {
      return;
    }

    try {
      setPincodeLoading(true);
      setPincodeStatus({ valid: false, message: "" });

      const response = await fetch(
        `https://api.postalpincode.in/pincode/${cleanPin}`
      );
      const data = await response.json();
      const result = Array.isArray(data) ? data[0] : null;

      if (
        result?.Status === "Success" &&
        Array.isArray(result.PostOffice) &&
        result.PostOffice.length > 0
      ) {
        const seen = new Set();
        const uniquePlaces = [];

        result.PostOffice.forEach((entry) => {
          const placeName = String(entry?.Name || "").trim();
          if (!placeName || seen.has(placeName.toLowerCase())) return;
          seen.add(placeName.toLowerCase());

          uniquePlaces.push({
            place: placeName,
            city: String(
              entry?.Block || entry?.Taluk || entry?.Division || entry?.District || ""
            ).trim(),
            district: String(entry?.District || "").trim(),
            state: String(entry?.State || "Karnataka").trim(),
          });
        });

        const primary = uniquePlaces[0];

        lastFetchedPincodeRef.current = cleanPin;
        setPlacesList(uniquePlaces);
        setPincodeStatus({
          valid: true,
          message: [primary.place, primary.city, primary.district, primary.state]
            .filter(Boolean)
            .join(", "),
        });

        setForm((previous) => {
          const existingMatch = uniquePlaces.find(
            (item) => item.place === previous.place
          );
          const chosen = existingMatch || primary;

          return {
            ...previous,
            place: chosen.place,
            city: chosen.city || previous.city,
            district: chosen.district || previous.district,
            state: chosen.state || previous.state,
          };
        });
      } else {
        lastFetchedPincodeRef.current = "";
        setPlacesList([]);
        setPincodeStatus({
          valid: false,
          message: "Pincode not found. Please enter a valid 6-digit Indian pincode.",
        });
      }
    } catch (lookupErr) {
      console.error("PINCODE LOOKUP ERROR:", lookupErr);
      lastFetchedPincodeRef.current = "";
      setPlacesList([]);
      setPincodeStatus({
        valid: false,
        message: "Unable to verify pincode location. Check your internet connection.",
      });
    } finally {
      setPincodeLoading(false);
    }
  }, []);


  /* =======================================================
     LOAD USER INFORMATION
  ======================================================= */

  useEffect(() => {
    const loadUser = async () => {
      try {
        const savedUser = JSON.parse(
          localStorage.getItem("user") ||
            sessionStorage.getItem("user") ||
            "{}"
        );

        const initialPincode = String(
          savedUser?.pincode ||
            savedUser?.pinCode ||
            ""
        )
          .replace(/\D/g, "")
          .slice(0, 6);

        setForm((previous) => ({
          ...previous,

          name:
            savedUser?.name ||
            savedUser?.fullName ||
            previous.name,

          mobile:
            savedUser?.mobile ||
            savedUser?.phone ||
            savedUser?.mobileNumber ||
            previous.mobile,

          email:
            savedUser?.email ||
            previous.email,

          address:
            savedUser?.address ||
            previous.address,

          place:
            savedUser?.place ||
            savedUser?.area ||
            previous.place,

          city:
            savedUser?.city ||
            previous.city,

          district:
            savedUser?.district ||
            savedUser?.city ||
            previous.district,

          state:
            savedUser?.state ||
            "Karnataka",

          pincode:
            initialPincode ||
            previous.pincode,
        }));

        if (initialPincode.length === 6) {
          lookupPincode(initialPincode);
        }
      } catch (err) {
        console.log(
          "USER DETAILS LOAD ERROR:",
          err
        );
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [lookupPincode]);


  /* =======================================================
     HANDLE INPUT
  ======================================================= */

  const handleChange = (event) => {
    const {
      name,
      value,
    } = event.target;

    let newValue = value;

    if (name === "mobile") {
      newValue = value
        .replace(/\D/g, "")
        .slice(0, 10);
    }

    if (name === "pincode") {
      newValue = value
        .replace(/\D/g, "")
        .slice(0, 6);

      if (newValue.length === 6) {
        lookupPincode(newValue);
      } else {
        lastFetchedPincodeRef.current = "";
        setPlacesList([]);
        setPincodeStatus({ valid: false, message: "" });
        setForm((previous) => ({
          ...previous,
          pincode: newValue,
          place: "",
          city: "",
          district: "",
        }));
        setError("");
        return;
      }
    }

    if (name === "place") {
      const selectedPlace = placesList.find((item) => item.place === value);
      if (selectedPlace) {
        setPincodeStatus({
          valid: true,
          message: [
            selectedPlace.place,
            selectedPlace.city,
            selectedPlace.district,
            selectedPlace.state,
          ]
            .filter(Boolean)
            .join(", "),
        });

        setForm((previous) => ({
          ...previous,
          place: selectedPlace.place,
          city: selectedPlace.city || previous.city,
          district: selectedPlace.district || previous.district,
          state: selectedPlace.state || previous.state,
        }));
        setError("");
        return;
      }
    }

    setForm((previous) => ({
      ...previous,
      [name]: newValue,
    }));

    setError("");
  };


  /* =======================================================
     VALIDATE FORM
  ======================================================= */

  const validateForm = () => {
    if (!form.name.trim()) {
      return "Please enter your full name.";
    }

    const mobile = form.mobile.replace(
      /\D/g,
      ""
    );

    if (
      mobile.length !== 10 ||
      !/^[6-9]\d{9}$/.test(mobile)
    ) {
      return "Please enter a valid 10-digit mobile number.";
    }

    const email = form.email.trim();
    if (!email) {
      return "Please enter your email address.";
    }

    if (!isValidEmailWithExtension(email)) {
      return "Please enter a valid email address with extension (e.g. name@gmail.com).";
    }

    const pincode = form.pincode.replace(
      /\D/g,
      ""
    );

    if (pincode.length !== 6 || !/^[1-9][0-9]{5}$/.test(pincode)) {
      return "Please enter a valid 6-digit Indian pincode.";
    }

    if (pincodeLoading) {
      return "Please wait while we verify your 6-digit pincode location.";
    }

    if (!pincodeStatus.valid || placesList.length === 0) {
      return "Please enter a valid 6-digit pincode so we can verify your exact place.";
    }

    if (!form.place.trim()) {
      return "Please select your place.";
    }

    if (!form.address.trim()) {
      return "Please enter your delivery address.";
    }

    if (!form.city.trim()) {
      return "Please enter your city.";
    }

    if (!form.district.trim()) {
      return "Please enter your district.";
    }

    if (!form.state.trim()) {
      return "Please enter your state.";
    }

    return "";
  };


  /* =======================================================
     CREATE PHONEPE CHECKOUT SESSION
     NO ORDER IS CREATED BEFORE PAYMENT VERIFICATION
  ======================================================= */

  const handlePlaceOrder = async () => {
    if (placingOrder) return;

    setError("");
    setSuccess("");

    if (!items.length) {
      setError(
        "Your cart is empty. Please add products before checkout."
      );
      return;
    }

    if (subtotal <= 0) {
      setError(
        "Unable to calculate the cart amount. Please return to the cart and try again."
      );
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setPlacingOrder(true);

      const customerName = form.name.trim();
      const customerMobile = form.mobile.replace(/\D/g, "");
      const customerEmail = form.email.trim().toLowerCase();
      const exactPlace = form.place.trim();
      const rawAddress = form.address.trim();
      const customerAddress =
        exactPlace &&
        !rawAddress.toLowerCase().includes(exactPlace.toLowerCase())
          ? `${rawAddress}, ${exactPlace}`
          : rawAddress;
      const customerCity = form.city.trim();
      const customerDistrict = form.district.trim();
      const customerState = form.state.trim();
      const customerPincode = form.pincode.replace(/\D/g, "");

      const checkoutData = {
        name: customerName,
        mobile: customerMobile,
        email: customerEmail,

        customerName,
        customerMobile,
        customerEmail,

        address: customerAddress,
        place: exactPlace,
        area: exactPlace,
        city: customerCity,
        district: customerDistrict,
        state: customerState,
        pincode: customerPincode,

        deliveryDetails: {
          name: customerName,
          mobile: customerMobile,
          email: customerEmail,
          address: customerAddress,
          place: exactPlace,
          area: exactPlace,
          city: customerCity,
          district: customerDistrict,
          state: customerState,
          pincode: customerPincode,
        },

        items: items.map((item) => ({
          productId:
            item?.product?._id ||
            item?.productId?._id ||
            item?.productId ||
            item?._id,
          quantity: getQuantity(item),
        })),

        paymentMethod: "PHONEPE",
      };

      // Save temporary checkout details only.
      // Do not create an order or clear the cart here.
      sessionStorage.setItem(
        "bhagyamma_pending_checkout",
        JSON.stringify(checkoutData)
      );

      setSuccess("Preparing secure PhonePe payment...");

      const authToken =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      const paymentResponse = authToken
        ? await createPhonePePayment(checkoutData)
        : await createGuestPhonePePayment(checkoutData);

      const paymentResult =
        paymentResponse?.data?.data ||
        paymentResponse?.data ||
        paymentResponse;

      const merchantOrderId =
        paymentResult?.merchantOrderId;

      const sessionToken =
        paymentResult?.sessionToken;

      const redirectUrl =
        paymentResult?.redirectUrl ||
        paymentResult?.redirectURL ||
        paymentResult?.data?.redirectUrl;

      if (!merchantOrderId || !sessionToken) {
        throw new Error(
          "PhonePe did not return the checkout session credentials. Please try again."
        );
      }

      if (
        !redirectUrl ||
        !/^(https:\/\/|intent:\/\/|upi:\/\/|phonepe:\/\/)/i.test(redirectUrl)
      ) {
        throw new Error(
          "PhonePe did not return a valid secure payment URL."
        );
      }

      // The callback uses these values to verify payment.
      sessionStorage.setItem(
        "bhagyamma_pending_checkout_session",
        JSON.stringify({
          merchantOrderId,
          sessionToken,
        })
      );

      openPhonePeCheckout(redirectUrl);
    } catch (err) {
      console.error(
        "PHONEPE CHECKOUT SESSION ERROR:",
        err
      );

      console.error(
        "BACKEND RESPONSE:",
        err?.response?.data
      );

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Unable to initiate payment. Please try again."
      );
    } finally {
      setPlacingOrder(false);
    }
  };


  /* =======================================================
     BACK TO CART
  ======================================================= */

  const handleBackToCart = () => {
    navigate("/cart");
  };


  /* =======================================================
     LOADING
  ======================================================= */

  if (loading || cartLoading) {
    return (
      <Box
        sx={{
          minHeight: "50vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress
          size={26}
          color="success"
        />
      </Box>
    );
  }


  /* =======================================================
     EMPTY CART
  ======================================================= */

  if (!items.length) {
    return (
      <Box
        sx={{
          minHeight: "70vh",
          bgcolor: "#F5F7F6",
          py: 3,
        }}
      >
        <Container
          maxWidth="sm"
          sx={{ px: 1.5 }}
        >
          <Card
            elevation={0}
            sx={{
              border: "1px solid #E1E6E2",
              borderRadius: 0,
              textAlign: "center",
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <ShoppingBagOutlined
                sx={{
                  fontSize: 44,
                  color: "#9E9E9E",
                  mb: 0.5,
                }}
              />

              <Typography
                sx={{
                  fontSize: "1rem",
                  fontWeight: 800,
                }}
              >
                Your Cart is Empty
              </Typography>

              <Typography
                sx={{
                  mt: 0.5,
                  mb: 1.5,
                  fontSize: "0.62rem",
                  color: "text.secondary",
                }}
              >
                Add products to your cart
                before proceeding to checkout.
              </Typography>

              <Button
                variant="contained"
                onClick={() => navigate("/products")}
                sx={{
                  minHeight: 34,
                  px: 2.5,
                  borderRadius: 0,
                  textTransform: "none",
                  fontSize: "0.65rem",
                  fontWeight: 700,
                }}
              >
                Browse Products
              </Button>
            </CardContent>
          </Card>
        </Container>
      </Box>
    );
  }


  /* =======================================================
     MAIN PAGE
  ======================================================= */

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#F5F7F6",
        py: {
          xs: 1,
          sm: 2,
          md: 2.5,
        },
      }}
    >
      <Container
        maxWidth="md"
        sx={{
          px: {
            xs: 1,
            sm: 1.5,
          },
        }}
      >

        {/* BACK TO CART */}

        <Button
          variant="text"
          startIcon={
            <ArrowBack
              sx={{
                fontSize: "13px !important",
              }}
            />
          }
          onClick={handleBackToCart}
          sx={{
            display: "inline-flex",
            minWidth: "auto",
            minHeight: 24,
            height: 24,
            p: 0,
            mb: 0.5,
            backgroundColor: "transparent !important",
            color: "#2E7D32 !important",
            boxShadow: "none !important",
            borderRadius: "0 !important",
            textTransform: "none",
            fontSize: "0.6rem",
            lineHeight: 1,
            fontWeight: 700,

            "&:hover": {
              backgroundColor: "transparent !important",
              boxShadow: "none !important",
            },

            "& .MuiButton-startIcon": {
              marginRight: "3px",
              marginLeft: 0,
            },
          }}
        >
          Back to Cart
        </Button>


        {/* HEADER */}

        <Box sx={{ mb: 1.2 }}>
          <Typography
            component="h1"
            sx={{
              fontSize: {
                xs: "1.15rem",
                sm: "1.4rem",
              },
              lineHeight: 1.15,
              fontWeight: 900,
              color: "#222",
            }}
          >
            Checkout
          </Typography>

          <Typography
            sx={{
              mt: 0.2,
              fontSize: {
                xs: "0.58rem",
                sm: "0.66rem",
              },
              lineHeight: 1.3,
              color: "text.secondary",
            }}
          >
            Enter your delivery details
            and continue to payment.
          </Typography>
        </Box>


        {/* ERROR */}

        {error && (
          <Alert
            severity="error"
            sx={{
              mb: 1,
              py: 0,
              px: 0.8,
              minHeight: 32,
              borderRadius: 0,
              fontSize: "0.6rem",

              "& .MuiAlert-icon": {
                fontSize: 16,
                py: 0.5,
              },

              "& .MuiAlert-message": {
                py: 0.6,
              },
            }}
          >
            {error}
          </Alert>
        )}


        {/* SUCCESS */}

        {success && (
          <Alert
            severity="success"
            sx={{
              mb: 1,
              py: 0,
              px: 0.8,
              minHeight: 32,
              borderRadius: 0,
              fontSize: "0.6rem",

              "& .MuiAlert-icon": {
                fontSize: 16,
                py: 0.5,
              },

              "& .MuiAlert-message": {
                py: 0.6,
              },
            }}
          >
            {success}
          </Alert>
        )}


        {/* DELIVERY INFORMATION */}

        <Card
          elevation={0}
          sx={{
            border: "1px solid #DDE4DD",
            borderRadius: 0,
            mb: 1.2,
            backgroundColor: "#fff",
          }}
        >
          <CardContent
            sx={{
              p: {
                xs: 1.2,
                sm: 1.6,
              },

              "&:last-child": {
                pb: {
                  xs: 1.2,
                  sm: 1.6,
                },
              },
            }}
          >
            <Typography
              sx={{
                fontSize: {
                  xs: "0.72rem",
                  sm: "0.82rem",
                },
                fontWeight: 800,
                mb: {
                  xs: 0.9,
                  sm: 1.1,
                },
              }}
            >
              Delivery Information
            </Typography>

            <Grid
              container
              spacing={{
                xs: 0.8,
                sm: 1,
              }}
            >

              {/* NAME */}

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  required
                  label="Full Name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  size="small"
                  sx={compactFieldSx}
                />
              </Grid>


              {/* MOBILE */}

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Mobile Number"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleChange}
                  inputProps={{
                    maxLength: 10,
                    inputMode: "numeric",
                  }}
                  size="small"
                  sx={compactFieldSx}
                />
              </Grid>


              {/* EMAIL */}

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  type="email"
                  label="Email Address"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  error={
                    Boolean(form.email.trim()) &&
                    !isValidEmailWithExtension(form.email)
                  }
                  helperText={
                    Boolean(form.email.trim()) &&
                    !isValidEmailWithExtension(form.email)
                      ? "Enter valid email with domain (e.g. name@gmail.com)"
                      : ""
                  }
                  FormHelperTextProps={{
                    sx: { fontSize: "0.56rem", mx: 0, mt: 0.2 },
                  }}
                  size="small"
                  sx={compactFieldSx}
                />
              </Grid>


              {/* PINCODE */}

              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  required
                  label="Pincode (6 digits)"
                  name="pincode"
                  value={form.pincode}
                  onChange={handleChange}
                  inputProps={{
                    maxLength: 6,
                    inputMode: "numeric",
                  }}
                  error={
                    form.pincode.length === 6 &&
                    !pincodeLoading &&
                    !pincodeStatus.valid
                  }
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        {pincodeLoading ? (
                          <CircularProgress size={14} color="success" />
                        ) : pincodeStatus.valid ? (
                          <CheckCircleOutline
                            sx={{ fontSize: 16, color: "#2E7D32" }}
                          />
                        ) : null}
                      </InputAdornment>
                    ),
                  }}
                  size="small"
                  sx={compactFieldSx}
                />
              </Grid>


              {/* PLACE (JUST THE PLACE NAME) */}

              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Place"
                  name="place"
                  value={form.place}
                  onChange={handleChange}
                  disabled={placesList.length === 0}
                  size="small"
                  sx={compactFieldSx}
                >
                  {placesList.length === 0 ? (
                    <MenuItem value="" sx={{ fontSize: "0.68rem" }}>
                      Enter 6-digit pincode first
                    </MenuItem>
                  ) : (
                    placesList.map((item, idx) => (
                      <MenuItem
                        key={`${item.place}-${idx}`}
                        value={item.place}
                        sx={{ fontSize: "0.68rem" }}
                      >
                        {item.place}
                      </MenuItem>
                    ))
                  )}
                </TextField>
              </Grid>


              {/* VERIFIED LOCATION BANNER */}

              {pincodeStatus.message && (
                <Grid size={{ xs: 12 }}>
                  <Box
                    sx={{
                      px: 1,
                      py: 0.6,
                      border: `1px solid ${
                        pincodeStatus.valid ? "#A5D6A7" : "#EF9A9A"
                      }`,
                      backgroundColor: pincodeStatus.valid
                        ? "#F1F8E9"
                        : "#FFEBEE",
                      display: "flex",
                      alignItems: "center",
                      gap: 0.6,
                    }}
                  >
                    <PlaceOutlined
                      sx={{
                        fontSize: 15,
                        color: pincodeStatus.valid ? "#2E7D32" : "#C62828",
                        flexShrink: 0,
                      }}
                    />
                    <Typography
                      sx={{
                        fontSize: "0.6rem",
                        fontWeight: 700,
                        color: pincodeStatus.valid ? "#1B5E20" : "#B71C1C",
                      }}
                    >
                      {pincodeStatus.message}
                    </Typography>
                  </Box>
                </Grid>
              )}


              {/* ADDRESS */}

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  required
                  multiline
                  minRows={2}
                  label="House / Street / Landmark Address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  size="small"
                  sx={compactMultilineSx}
                />
              </Grid>


              {/* CITY */}

              <Grid size={{ xs: 4, sm: 4 }}>
                <TextField
                  fullWidth
                  required
                  label="City"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  InputProps={{ readOnly: pincodeStatus.valid }}
                  size="small"
                  sx={compactFieldSx}
                />
              </Grid>


              {/* DISTRICT */}

              <Grid size={{ xs: 4, sm: 4 }}>
                <TextField
                  fullWidth
                  required
                  label="District"
                  name="district"
                  value={form.district}
                  onChange={handleChange}
                  InputProps={{ readOnly: pincodeStatus.valid }}
                  size="small"
                  sx={compactFieldSx}
                />
              </Grid>


              {/* STATE */}

              <Grid size={{ xs: 4, sm: 4 }}>
                <TextField
                  fullWidth
                  required
                  label="State"
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  InputProps={{ readOnly: pincodeStatus.valid }}
                  size="small"
                  sx={compactFieldSx}
                />
              </Grid>

            </Grid>
          </CardContent>
        </Card>


        {/* ORDER SUMMARY */}

        <Card
          elevation={0}
          sx={{
            border: "1px solid #DDE4DD",
            borderRadius: 0,
            backgroundColor: "#fff",
          }}
        >
          <CardContent
            sx={{
              p: {
                xs: 1.2,
                sm: 1.6,
              },

              "&:last-child": {
                pb: {
                  xs: 1.2,
                  sm: 1.6,
                },
              },
            }}
          >
            <Typography
              sx={{
                fontSize: {
                  xs: "0.72rem",
                  sm: "0.82rem",
                },
                fontWeight: 800,
                mb: 0.7,
              }}
            >
              Order Summary
            </Typography>

            <Divider sx={{ mb: 0.9 }} />


            {/* PRODUCTS */}

            <Stack spacing={0.65}>
              {items.map((item, index) => {
                const name = getProductName(item);
                const price = getProductPrice(item);
                const quantity = getQuantity(item);
                const itemTotal = price * quantity;

                return (
                  <Box
                    key={
                      item?._id ||
                      item?.productId?._id ||
                      item?.productId ||
                      item?.product?._id ||
                      index
                    }
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontSize: {
                            xs: "0.61rem",
                            sm: "0.68rem",
                          },
                          fontWeight: 700,
                          lineHeight: 1.25,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          maxWidth: {
                            xs: 260,
                            sm: 400,
                          },
                        }}
                      >
                        {name}
                      </Typography>

                      <Typography
                        sx={{
                          mt: 0.1,
                          fontSize: {
                            xs: "0.51rem",
                            sm: "0.57rem",
                          },
                          color: "text.secondary",
                        }}
                      >
                        Qty: {quantity} × ₹
                        {price.toLocaleString("en-IN")}
                      </Typography>
                    </Box>

                    <Typography
                      sx={{
                        flexShrink: 0,
                        fontSize: {
                          xs: "0.62rem",
                          sm: "0.68rem",
                        },
                        fontWeight: 800,
                      }}
                    >
                      ₹
                      {itemTotal.toLocaleString("en-IN")}
                    </Typography>
                  </Box>
                );
              })}
            </Stack>


            <Divider sx={{ my: 0.9 }} />


            {/* SUBTOTAL */}

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                mb: 0.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: {
                    xs: "0.6rem",
                    sm: "0.67rem",
                  },
                  color: "text.secondary",
                }}
              >
                Subtotal
              </Typography>

              <Typography
                sx={{
                  fontSize: {
                    xs: "0.62rem",
                    sm: "0.68rem",
                  },
                  fontWeight: 700,
                }}
              >
                ₹{subtotal.toLocaleString("en-IN")}
              </Typography>
            </Box>


            {/* DISCOUNT */}

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                mb: 0.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: {
                    xs: "0.6rem",
                    sm: "0.67rem",
                  },
                  color: "text.secondary",
                }}
              >
                Discount
              </Typography>

              <Typography
                sx={{
                  fontSize: {
                    xs: "0.62rem",
                    sm: "0.68rem",
                  },
                  fontWeight: 700,
                  color:
                    discount > 0
                      ? "#2E7D32"
                      : "text.primary",
                }}
              >
                -₹{discount.toLocaleString("en-IN")}
              </Typography>
            </Box>


            {/* PRODUCT PAYABLE */}

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                mb: 0.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: {
                    xs: "0.6rem",
                    sm: "0.67rem",
                  },
                  color: "text.secondary",
                }}
              >
                Product Payable
              </Typography>

              <Typography
                sx={{
                  fontSize: {
                    xs: "0.62rem",
                    sm: "0.68rem",
                  },
                  fontWeight: 700,
                }}
              >
                ₹{productPayable.toLocaleString("en-IN")}
              </Typography>
            </Box>


            {/* DELIVERY */}

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                mb: 0.8,
              }}
            >
              <Typography
                sx={{
                  fontSize: {
                    xs: "0.6rem",
                    sm: "0.67rem",
                  },
                  color: "text.secondary",
                }}
              >
                Delivery Charges
              </Typography>

              <Typography
                sx={{
                  fontSize: {
                    xs: "0.62rem",
                    sm: "0.68rem",
                  },
                  fontWeight: 700,
                  color: "#2E7D32",
                }}
              >
                ₹{deliveryCharge.toLocaleString("en-IN")}
              </Typography>
            </Box>


            <Divider sx={{ mb: 0.8 }} />


            {/* GRAND TOTAL */}

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 0.9,
              }}
            >
              <Typography
                sx={{
                  fontSize: {
                    xs: "0.68rem",
                    sm: "0.75rem",
                  },
                  fontWeight: 900,
                }}
              >
                Grand Total
              </Typography>

              <Typography
                sx={{
                  fontSize: {
                    xs: "0.95rem",
                    sm: "1.1rem",
                  },
                  fontWeight: 900,
                  color: "#2E7D32",
                }}
              >
                ₹{finalAmount.toLocaleString("en-IN")}
              </Typography>
            </Box>


            {/* =================================================
                PHONEPE PAYMENT INFORMATION
            ================================================= */}

            <Box
              sx={{
                p: {
                  xs: 0.8,
                  sm: 1,
                },
                bgcolor: "#F5F0FF",
                border: "1px solid #D7C5F5",
                borderRadius: 0,
                mb: 0.8,
              }}
            >
              <Stack
                direction="row"
                spacing={0.7}
                alignItems="center"
              >
                <LockOutlined
                  sx={{
                    color: "#5F259F",
                    fontSize: {
                      xs: 18,
                      sm: 20,
                    },
                  }}
                />

                <Box>
                  <Typography
                    sx={{
                      fontSize: {
                        xs: "0.6rem",
                        sm: "0.68rem",
                      },
                      fontWeight: 800,
                      color: "#5F259F",
                      lineHeight: 1.2,
                    }}
                  >
                    Pay Securely with PhonePe
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.15,
                      fontSize: {
                        xs: "0.49rem",
                        sm: "0.55rem",
                      },
                      lineHeight: 1.3,
                      color: "text.secondary",
                    }}
                  >
                    Continue to PhonePe's secure checkout.
                    Available payment methods will be shown
                    on the PhonePe payment page.
                  </Typography>
                </Box>
              </Stack>
            </Box>


            {/* =================================================
                PHONEPE PAYMENT BUTTON
            ================================================= */}

            <Button
              fullWidth
              variant="contained"
              disabled={
                placingOrder ||
                pincodeLoading ||
                !items.length ||
                finalAmount <= 0
              }
              onClick={handlePlaceOrder}
              startIcon={
                placingOrder ? (
                  <CircularProgress
                    size={14}
                    color="inherit"
                  />
                ) : (
                  <LockOutlined
                    sx={{
                      fontSize: "17px !important",
                    }}
                  />
                )
              }
              sx={{
                minHeight: {
                  xs: 36,
                  sm: 40,
                },
                height: {
                  xs: 36,
                  sm: 40,
                },
                p: 0,
                borderRadius: "0 !important",
                textTransform: "none",
                fontWeight: 800,
                fontSize: {
                  xs: "0.59rem",
                  sm: "0.68rem",
                },
                bgcolor: "#5F259F",
                color: "#FFFFFF",
                boxShadow: "none",

                "&:hover": {
                  bgcolor: "#4A1D7A",
                  boxShadow: "none",
                },

                "&.Mui-disabled": {
                  bgcolor: "#BDBDBD",
                  color: "#FFFFFF",
                },
              }}
            >
              {placingOrder
                ? "Preparing PhonePe Payment..."
                : `Pay ₹${finalAmount.toLocaleString(
                    "en-IN"
                  )} with PhonePe`}
            </Button>


            {/* =================================================
                SECURITY
            ================================================= */}

            <Stack
              direction="row"
              spacing={0.3}
              justifyContent="center"
              alignItems="center"
              sx={{ mt: 0.6 }}
            >
              <LockOutlined
                sx={{
                  fontSize: 12,
                  color: "text.secondary",
                }}
              />

              <Typography
                sx={{
                  fontSize: "0.48rem",
                  color: "text.secondary",
                }}
              >
                Securely processed
              </Typography>
            </Stack>

          </CardContent>
        </Card>

      </Container>
    </Box>
  );
};

export default Checkout;