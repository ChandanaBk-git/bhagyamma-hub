import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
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

import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";

import { useNavigate } from "react-router-dom";

import {
  getProducts,
  deleteProduct,
  updateProduct,
} from "../../services/product.service";

import { getImageUrl } from "../../utils/imageUrl";

const ProductList = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [loading, setLoading] = useState(true);

  // =========================================
  // FETCH PRODUCTS
  // =========================================

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const productList = await getProducts(false);
      setProducts(Array.isArray(productList) ? productList : []);
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // =========================================
  // FILTERED PRODUCTS
  // =========================================

  const filteredProducts = products.filter((product) => {
    if (featuredOnly && !product.isFeatured) return false;

    if (!searchTerm) return true;
    const value = searchTerm.toLowerCase().trim();
    return (
      product.productName?.toLowerCase().includes(value) ||
      product.category?.toLowerCase().includes(value)
    );
  });

  const featuredCount = products.filter((p) => p.isFeatured).length;

  // =========================================
  // TOGGLE FEATURED PRODUCT
  // =========================================

const handleToggleFeatured = async (product) => {
    if (updatingId === product._id) return;

    const nextFeatured = !product.isFeatured;
    try {
      setUpdatingId(product._id);

      const formData = new FormData();
      formData.append("productName", product.productName || "");
      formData.append("description", product.description || "");
      formData.append("price", String(product.price ?? 0));
      formData.append("category", product.category || "");
      formData.append("isFeatured", String(nextFeatured));

      await updateProduct(product._id, formData);

      setProducts((prev) =>
        prev.map((item) =>
          item._id === product._id
            ? { ...item, isFeatured: nextFeatured }
            : item
        )
      );
    } catch (err) {
      console.error("Failed to update featured status:", err);
      alert(err?.message || "Unable to update featured status.");
    } finally {
      setUpdatingId("");
    }
  };
  // =========================================
  // DELETE
  // =========================================

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;

    try {
      await deleteProduct(id);
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert("Unable to delete product.");
    }
  };

  // =========================================
  // LOADING
  // =========================================

  if (loading) {
    return (
      <Box
        sx={{
          width: "100%",
          minHeight: "150px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress size={26} />
      </Box>
    );
  }

  // =========================================
  // PAGE
  // =========================================

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        margin: 0,
        padding: {
          xs: "12px 8px 20px",
          sm: "16px 14px 24px",
          md: "20px 0 30px",
        },
        boxSizing: "border-box",
        overflowX: "hidden",
      }}
    >
      {/* =====================================
          HEADER
      ===================================== */}

      <Box
        sx={{
          width: "100%",
          display: "flex",
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
          flexDirection: { xs: "column", sm: "row" },
          gap: { xs: "10px", sm: "12px" },
          marginBottom: { xs: "12px", sm: "16px", md: "20px" },
        }}
      >
        <Box>
          <Typography
            component="h1"
            sx={{
              margin: 0,
              fontSize: { xs: "21px", sm: "24px", md: "28px" },
              lineHeight: { xs: "26px", sm: "30px", md: "34px" },
              fontWeight: 700,
              color: "#292929",
            }}
          >
            Product Management
          </Typography>
          <Typography
            sx={{
              fontSize: "12px",
              color: "#666",
              mt: 0.25,
            }}
          >
            Click the ★ star icon to select Featured Products for the Home page ({featuredCount} selected)
          </Typography>
        </Box>

        <Box
          sx={{
            display: "flex",
            gap: 1,
            width: { xs: "100%", sm: "auto" },
          }}
        >
          <Button
            variant={featuredOnly ? "contained" : "outlined"}
            color="warning"
            startIcon={featuredOnly ? <StarIcon /> : <StarBorderIcon />}
            onClick={() => setFeaturedOnly((prev) => !prev)}
            sx={{
              flex: { xs: 1, sm: "initial" },
              minHeight: { xs: "38px", sm: "40px" },
              padding: { xs: "6px 12px", sm: "7px 14px" },
              fontSize: { xs: "12px", sm: "13px" },
              textTransform: "none",
              borderRadius: "7px",
              fontWeight: 600,
            }}
          >
            Featured ({featuredCount})
          </Button>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("/admin/products/add")}
            sx={{
              flex: { xs: 1, sm: "initial" },
              minHeight: { xs: "38px", sm: "40px" },
              padding: { xs: "6px 13px", sm: "7px 16px" },
              fontSize: { xs: "12px", sm: "13px" },
              textTransform: "none",
              borderRadius: "7px",
            }}
          >
            Add Product
          </Button>
        </Box>
      </Box>

      {/* =====================================
          SEARCH
      ===================================== */}

      <Box
        sx={{
          width: "100%",
          margin: 0,
          marginBottom: { xs: "10px", sm: "12px", md: "16px" },
        }}
      >
        <TextField
          fullWidth
          variant="outlined"
          placeholder="Search Product"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{
            width: "100%",
            "& .MuiOutlinedInput-root": {
              width: "100%",
              height: { xs: "48px", sm: "50px", md: "52px" },
              borderRadius: { xs: "10px", sm: "11px", md: "12px" },
              backgroundColor: "#FFFFFF",
              "& fieldset": { borderColor: "#CFCFCF" },
              "&:hover fieldset": { borderColor: "#B5B5B5" },
              "&.Mui-focused fieldset": { borderColor: "#2E7D32" },
            },
            "& .MuiInputBase-input": {
              fontSize: { xs: "13px", sm: "14px", md: "15px" },
              padding: { xs: "0 13px", sm: "0 14px", md: "0 15px" },
            },
          }}
        />
      </Box>

      {/* =====================================
          PRODUCT TABLE
      ===================================== */}

      <TableContainer
        component={Paper}
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: "100%",
          margin: 0,
          padding: 0,
          border: "1px solid #D0D0D0",
          borderRadius: { xs: "9px", sm: "10px", md: "12px" },
          backgroundColor: "#FFFFFF",
          boxShadow: "none",
          overflowX: "auto",
          overflowY: "hidden",
          WebkitOverflowScrolling: "touch",
          "&::-webkit-scrollbar": { height: "3px" },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "#BDBDBD",
            borderRadius: "10px",
          },
        }}
      >
        <Table
          sx={{
            minWidth: { xs: "740px", sm: "820px", md: "960px" },
            width: "max-content",
            tableLayout: "auto",
            borderCollapse: "collapse",
            "& .MuiTableCell-root": {
              border: "1px solid #D6D6D6",
              padding: { xs: "6px 10px", sm: "7px 12px", md: "9px 14px" },
              fontSize: { xs: "12px", sm: "13px", md: "14px" },
              lineHeight: { xs: "1.2", sm: "1.25", md: "1.3" },
              color: "#222222",
              verticalAlign: "middle",
            },
            "& .MuiTableHead-root .MuiTableCell-root": {
              backgroundColor: "#F8F8F8",
              fontWeight: 700,
              whiteSpace: "nowrap",
              height: { xs: "40px", sm: "43px", md: "47px" },
              padding: { xs: "5px 10px", sm: "6px 12px", md: "8px 14px" },
            },
            "& .MuiTableBody-root .MuiTableRow-root": {
              height: { xs: "54px", sm: "58px", md: "64px" },
            },
            "& .MuiTableBody-root .MuiTableRow-root:hover .MuiTableCell-root":
              {
                backgroundColor: "#FAFAFA",
              },
          }}
        >
          {/* TABLE HEADER */}
          <TableHead>
            <TableRow>
              <TableCell sx={{ minWidth: { xs: "75px", sm: "85px" }, whiteSpace: "nowrap" }}>
                Image
              </TableCell>
              <TableCell sx={{ minWidth: { xs: "135px", sm: "150px" }, whiteSpace: "nowrap" }}>
                Name
              </TableCell>
              <TableCell sx={{ minWidth: { xs: "120px", sm: "135px" }, whiteSpace: "nowrap" }}>
                Category
              </TableCell>
              <TableCell sx={{ minWidth: { xs: "80px", sm: "90px" }, whiteSpace: "nowrap" }}>
                Price
              </TableCell>
              <TableCell align="center" sx={{ minWidth: "85px", whiteSpace: "nowrap" }}>
                Featured
              </TableCell>
              <TableCell sx={{ minWidth: { xs: "90px", sm: "100px" }, whiteSpace: "nowrap" }}>
                Status
              </TableCell>
              <TableCell align="center" sx={{ minWidth: { xs: "80px", sm: "90px" }, whiteSpace: "nowrap" }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>

          {/* TABLE BODY */}
          <TableBody>
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <TableRow key={product._id}>
                  {/* IMAGE */}
                  <TableCell>
                    <Box
                      component="img"
                      src={
                        product.images?.length
                          ? getImageUrl(product.images[0])
                          : "/no-image.png"
                      }
                      alt={product.productName || "Product"}
                      sx={{
                        width: { xs: "38px", sm: "42px", md: "50px" },
                        height: { xs: "38px", sm: "42px", md: "50px" },
                        display: "block",
                        borderRadius: { xs: "5px", sm: "6px", md: "8px" },
                        objectFit: "cover",
                        border: "1px solid #E0E0E0",
                      }}
                    />
                  </TableCell>

                  {/* NAME */}
                  <TableCell
                    sx={{
                      minWidth: { xs: "135px", sm: "150px" },
                      maxWidth: { xs: "180px", sm: "220px" },
                      whiteSpace: "normal",
                      wordBreak: "break-word",
                    }}
                  >
                    {product.productName || "-"}
                  </TableCell>

                  {/* CATEGORY */}
                  <TableCell
                    sx={{
                      minWidth: { xs: "120px", sm: "135px" },
                      maxWidth: { xs: "150px", sm: "170px" },
                      whiteSpace: "normal",
                      wordBreak: "break-word",
                    }}
                  >
                    {product.category || "-"}
                  </TableCell>

                  {/* PRICE */}
                  <TableCell sx={{ minWidth: { xs: "80px", sm: "90px" }, whiteSpace: "nowrap" }}>
                    ₹ {product.price}
                  </TableCell>

                  {/* FEATURED STAR TOGGLE */}
                  <TableCell align="center">
                    <Tooltip
                      title={
                        product.isFeatured
                          ? "Featured Product (Click to remove)"
                          : "Click to set as Featured Product"
                      }
                    >
                      <span>
                        <IconButton
                          size="small"
                          disabled={updatingId === product._id}
                          onClick={() => handleToggleFeatured(product)}
                          sx={{
                            color: product.isFeatured ? "#D4A017" : "#9E9E9E",
                          }}
                        >
                          {product.isFeatured ? (
                            <StarIcon fontSize="small" />
                          ) : (
                            <StarBorderIcon fontSize="small" />
                          )}
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>

                  {/* STATUS */}
                  <TableCell sx={{ minWidth: { xs: "90px", sm: "100px" } }}>
                    <Chip
                      label={product.status || "Inactive"}
                      color={product.status === "Active" ? "success" : "error"}
                      size="small"
                      sx={{
                        height: { xs: "24px", sm: "26px", md: "28px" },
                        fontSize: { xs: "10px", sm: "11px", md: "12px" },
                        "& .MuiChip-label": {
                          padding: { xs: "0 8px", sm: "0 9px" },
                        },
                      }}
                    />
                  </TableCell>

                  {/* ACTIONS */}
                  <TableCell
                    align="center"
                    sx={{
                      minWidth: { xs: "80px", sm: "90px" },
                      padding: { xs: "3px 5px !important", sm: "4px 7px !important" },
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: { xs: "1px", sm: "2px" },
                      }}
                    >
                      <IconButton
                        color="primary"
                        onClick={() => navigate(`/admin/products/edit/${product._id}`)}
                        sx={{
                          width: { xs: "30px", sm: "34px", md: "38px" },
                          height: { xs: "30px", sm: "34px", md: "38px" },
                          padding: { xs: "4px", sm: "5px" },
                        }}
                      >
                        <EditIcon sx={{ fontSize: { xs: "18px", sm: "20px", md: "22px" } }} />
                      </IconButton>

                      <IconButton
                        color="error"
                        onClick={() => handleDelete(product._id)}
                        sx={{
                          width: { xs: "30px", sm: "34px", md: "38px" },
                          height: { xs: "30px", sm: "34px", md: "38px" },
                          padding: { xs: "4px", sm: "5px" },
                        }}
                      >
                        <DeleteIcon sx={{ fontSize: { xs: "18px", sm: "20px", md: "22px" } }} />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={7}
                  align="center"
                  sx={{ padding: "20px !important", fontSize: "12px !important" }}
                >
                  No Products Found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default ProductList;