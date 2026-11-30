import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Breadcrumbs,
  Link,
  Paper,
  Typography,
} from "@mui/material";

import { Home } from "@mui/icons-material";

import ProductForm from "../../components/products/ProductForm";
import { createProduct } from "../../services/product.service";

const AddProduct = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // =========================================
  // SUBMIT PRODUCT
  // =========================================

  const handleSubmit = async (formData) => {
    try {
      setLoading(true);
      setError("");

      await createProduct(formData);

      alert("✅ Product added successfully");

      navigate("/admin/products");
    } catch (err) {
      console.error("Create product error:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to create product."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", lg: "1140px" },
        minWidth: 0,
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
        px: {
          xs: 1,
          sm: 2,
          md: 2.5,
          lg: 0,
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
      {/* =========================================
          BREADCRUMBS
      ========================================= */}

      <Breadcrumbs
        sx={{
          mb: { xs: 1, sm: 1.5, md: 2 },
          fontSize: { xs: "11px", sm: "12.5px", md: "13.5px" },
          "& .MuiBreadcrumbs-ol": {
            flexWrap: "wrap",
            rowGap: 0.25,
          },
          "& .MuiBreadcrumbs-li": {
            minWidth: 0,
          },
        }}
      >
        <Link
          underline="hover"
          color="inherit"
          sx={{
            display: "flex",
            alignItems: "center",
            cursor: "pointer",
            fontSize: "inherit",
          }}
          onClick={() => navigate("/admin/dashboard")}
        >
          <Home
            sx={{
              mr: 0.4,
              fontSize: { xs: 15, sm: 17, md: 18 },
            }}
          />
          Dashboard
        </Link>

        <Link
          underline="hover"
          color="inherit"
          sx={{
            cursor: "pointer",
            fontSize: "inherit",
          }}
          onClick={() => navigate("/admin/products")}
        >
          Products
        </Link>

        <Typography
          color="text.primary"
          sx={{
            fontSize: "inherit",
            fontWeight: 600,
          }}
        >
          Add Product
        </Typography>
      </Breadcrumbs>

      {/* =========================================
          PAGE HEADER
      ========================================= */}

      <Box sx={{ mb: { xs: 1.5, sm: 2, md: 2.5 } }}>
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
          Add New Product
        </Typography>

        <Typography
          sx={{
            mt: 0.35,
            fontSize: { xs: "11.5px", sm: "13px", md: "14px" },
            color: "#666666",
          }}
        >
          Fill in the product details, pricing, specifications, and images below.
        </Typography>
      </Box>

      {/* =========================================
          ERROR MESSAGE
      ========================================= */}

      {error && (
        <Alert
          severity="error"
          sx={{
            mb: { xs: 1.5, sm: 2, md: 2.5 },
            borderRadius: { xs: "8px", sm: "10px", md: "12px" },
            fontSize: { xs: "12px", sm: "13px", md: "14px" },
            "& .MuiAlert-message": {
              py: "2px",
            },
          }}
        >
          {error}
        </Alert>
      )}

      {/* =========================================
          PRODUCT FORM CONTAINER
      ========================================= */}

      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          m: 0,
          p: {
            xs: "12px",
            sm: "20px",
            md: "26px",
            lg: "32px",
          },
          borderRadius: {
            xs: "10px",
            sm: "12px",
            md: "14px",
          },
          border: "1px solid #D8D8D8",
          backgroundColor: "#FFFFFF",
          boxShadow: {
            xs: "none",
            sm: "0 1px 5px rgba(0,0,0,0.06)",
            md: "0 2px 10px rgba(0,0,0,0.08)",
          },
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            m: 0,
            p: 0,
            boxSizing: "border-box",
            overflowX: "hidden",

            // Prevent any input, select, or grid item from overflowing on mobile/tablet
            "& .MuiGrid-container": {
              width: "100% !important",
              marginLeft: "0 !important",
            },
            "& .MuiGrid-item": {
              minWidth: 0,
            },
            "& .MuiTextField-root, & .MuiFormControl-root, & .MuiAutocomplete-root": {
              width: "100%",
              maxWidth: "100%",
            },
            "& .MuiInputBase-input": {
              fontSize: { xs: "13px", sm: "14px", md: "15px" },
            },
            "& .MuiInputLabel-root": {
              fontSize: { xs: "13px", sm: "14px" },
            },
            "& input, & textarea": {
              maxWidth: "100%",
              boxSizing: "border-box",
            },

            // Stack action buttons full-width on mobile, inline on tablet/desktop
            "& .MuiButton-root": {
              width: { xs: "100%", sm: "auto" },
              maxWidth: "100%",
              minHeight: { xs: "40px", sm: "42px" },
              fontSize: { xs: "13px", sm: "14px" },
              textTransform: "none",
            },
          }}
        >
          <ProductForm
            mode="create"
            loading={loading}
            onSubmit={handleSubmit}
            onCancel={() => navigate("/admin/products")}
          />
        </Box>
      </Paper>
    </Box>
  );
};

export default AddProduct;