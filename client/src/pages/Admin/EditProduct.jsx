import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Alert,
  Box,
  Breadcrumbs,
  CircularProgress,
  Link,
  Paper,
  Typography,
} from "@mui/material";

import { Home } from "@mui/icons-material";

import ProductForm from "../../components/products/ProductForm";

import {
  getProductById,
  updateProduct,
} from "../../services/product.service";

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [product, setProduct] = useState(null);

  useEffect(() => {
    if (id) {
      loadProduct();
    }
  }, [id]);

  const loadProduct = async () => {
    try {
      setFetching(true);
      const data = await getProductById(id);
      setProduct(data);
    } catch (err) {
      console.error(err);
      setError("Unable to load product.");
    } finally {
      setFetching(false);
    }
  };

  const handleUpdate = async (formData) => {
    try {
      setLoading(true);
      setError("");

      await updateProduct(id, formData);

      alert("✅ Product Updated Successfully");

      navigate("/admin/products");
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update product."
      );
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <Box
        sx={{
          width: "100%",
          minHeight: { xs: "40vh", md: "60vh" },
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress color="success" size={28} />
      </Box>
    );
  }

  if (!product) {
    return (
      <Box sx={{ p: { xs: 1.5, sm: 3 } }}>
        <Alert severity="error">{error || "Product not found."}</Alert>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", lg: "1140px" },
        minWidth: 0,
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
        px: { xs: 1, sm: 2, md: 2.5, lg: 0 },
        pt: { xs: 1, sm: 1.5, md: 2 },
        pb: { xs: 3, sm: 4, md: 5 },
      }}
    >
      <Breadcrumbs
        sx={{
          mb: { xs: 1, sm: 1.5, md: 2 },
          fontSize: { xs: "11px", sm: "12.5px", md: "13.5px" },
          "& .MuiBreadcrumbs-ol": {
            flexWrap: "wrap",
            rowGap: 0.25,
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
          <Home sx={{ mr: 0.4, fontSize: { xs: 15, sm: 17, md: 18 } }} />
          Dashboard
        </Link>

        <Link
          underline="hover"
          color="inherit"
          sx={{ cursor: "pointer", fontSize: "inherit" }}
          onClick={() => navigate("/admin/products")}
        >
          Products
        </Link>

        <Typography color="text.primary" sx={{ fontSize: "inherit", fontWeight: 600 }}>
          Edit Product
        </Typography>
      </Breadcrumbs>

      <Typography
        component="h1"
        sx={{
          m: 0,
          mb: { xs: 1.5, sm: 2, md: 2.5 },
          fontSize: { xs: "20px", sm: "24px", md: "28px", lg: "30px" },
          lineHeight: 1.25,
          fontWeight: 700,
          color: "#292929",
        }}
      >
        Edit Product
      </Typography>

      {error && (
        <Alert
          severity="error"
          sx={{
            mb: { xs: 1.5, sm: 2, md: 2.5 },
            borderRadius: { xs: "8px", sm: "10px" },
            fontSize: { xs: "12px", sm: "13px", md: "14px" },
          }}
        >
          {error}
        </Alert>
      )}

      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          p: { xs: "12px", sm: "20px", md: "26px", lg: "32px" },
          borderRadius: { xs: "10px", sm: "12px", md: "14px" },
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
            boxSizing: "border-box",
            overflowX: "hidden",
            "& .MuiGrid-container": {
              width: "100% !important",
              marginLeft: "0 !important",
            },
            "& .MuiGrid-item": { minWidth: 0 },
            "& .MuiTextField-root, & .MuiFormControl-root, & .MuiAutocomplete-root": {
              width: "100%",
              maxWidth: "100%",
            },
            "& input, & textarea": {
              maxWidth: "100%",
              boxSizing: "border-box",
            },
            "& .MuiButton-root": {
              width: { xs: "100%", sm: "auto" },
              maxWidth: "100%",
              minHeight: { xs: "40px", sm: "42px" },
              textTransform: "none",
            },
          }}
        >
          <ProductForm
            mode="edit"
            initialValues={product}
            loading={loading}
            onSubmit={handleUpdate}
            onCancel={() => navigate("/admin/products")}
          />
        </Box>
      </Paper>
    </Box>
  );
};

export default EditProduct;