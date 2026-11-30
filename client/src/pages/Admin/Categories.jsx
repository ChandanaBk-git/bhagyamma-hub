import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CloseIcon from "@mui/icons-material/Close";

import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../services/category.service";

const initialForm = {
  name: "",
  description: "",
  image: null,
  categoryType: "parent",
  parentCategory: "",
};

const getParentId = (category) => {
  if (!category?.parentCategory) return "";

  if (typeof category.parentCategory === "object") {
    return category.parentCategory._id || "";
  }

  return String(category.parentCategory);
};

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [open, setOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(initialForm);

  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showMessage = (message, severity = "success") => {
    setNotification({
      open: true,
      message,
      severity,
    });
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);

      const data = await getCategories();

      setCategories(Array.isArray(data) ? data : []);
    } catch (error) {
      showMessage(
        error.message || "Unable to load categories.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Only top-level categories appear in the parent dropdown.
  const parentCategories = categories.filter(
    (category) => !getParentId(category)
  );

  const handleOpenAdd = () => {
    setEditingCategory(null);

    setForm({
      ...initialForm,
    });

    setOpen(true);
  };

  const handleOpenEdit = (category) => {
    const parentId = getParentId(category);

    setEditingCategory(category);

    setForm({
      name: category.name || "",
      description: category.description || "",
      image: null,
      categoryType: parentId ? "child" : "parent",
      parentCategory: parentId,
    });

    setOpen(true);
  };

  const handleClose = () => {
    if (saving) return;

    setOpen(false);
    setEditingCategory(null);
    setForm(initialForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCategoryTypeChange = (event) => {
    const categoryType = event.target.value;

    setForm((previous) => ({
      ...previous,
      categoryType,
      parentCategory:
        categoryType === "parent"
          ? ""
          : previous.parentCategory,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] || null;

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("Please select a valid image.", "error");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage("Image must be smaller than 5 MB.", "error");
      event.target.value = "";
      return;
    }

    setForm((previous) => ({
      ...previous,
      image: file,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const name = form.name.trim();

    if (name.length < 3) {
      showMessage(
        "Category name must contain at least 3 characters.",
        "error"
      );
      return;
    }

    if (
      form.categoryType === "child" &&
      !form.parentCategory
    ) {
      showMessage(
        "Please select a parent category.",
        "error"
      );
      return;
    }

    if (
      form.categoryType === "child" &&
      form.parentCategory === editingCategory?._id
    ) {
      showMessage(
        "A category cannot be its own parent.",
        "error"
      );
      return;
    }

    const formData = new FormData();

    formData.append("name", name);
    formData.append(
      "description",
      form.description.trim()
    );

    // Empty string represents a top-level parent category.
    // Backend service must normalize "" to null.
    formData.append(
      "parentCategory",
      form.categoryType === "child"
        ? form.parentCategory
        : ""
    );

    if (form.image) {
      formData.append("image", form.image);
    }

    try {
      setSaving(true);

      if (editingCategory) {
        await updateCategory(
          editingCategory._id,
          formData
        );

        showMessage("Category updated successfully.");
      } else {
        await createCategory(formData);

        showMessage("Category created successfully.");
      }

      setOpen(false);
      setEditingCategory(null);
      setForm(initialForm);

      await fetchCategories();
    } catch (error) {
      showMessage(
        error.message || "Unable to save category.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${category.name}"?`
    );

    if (!confirmed) return;

    try {
      await deleteCategory(category._id);

      showMessage("Category deleted successfully.");

      await fetchCategories();
    } catch (error) {
      showMessage(
        error.message || "Unable to delete category.",
        "error"
      );
    }
  };

  const getParentName = (category) => {
    const parentId = getParentId(category);

    if (!parentId) return "—";

    const populatedName =
      typeof category.parentCategory === "object"
        ? category.parentCategory.name
        : "";

    if (populatedName) return populatedName;

    const parent = categories.find(
      (item) => item._id === parentId
    );

    return parent?.name || "Parent not found";
  };

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", lg: "1200px" },
        minWidth: 0,
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
        px: { xs: 1.25, sm: 2, md: 3, lg: 1 },
        pt: { xs: 1, sm: 1.5, md: 2 },
        pb: { xs: 3, sm: 4, md: 5 },
      }}
    >
      {/* =========================================
          HEADER
      ========================================= */}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={{ xs: 1.5, sm: 2 }}
        sx={{ mb: { xs: 2, sm: 2.5, md: 3 } }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: "20px", sm: "24px", md: "28px" },
              lineHeight: 1.25,
              fontWeight: 700,
              color: "#1F2937",
            }}
          >
            Category Management
          </Typography>

          <Typography
            color="text.secondary"
            sx={{
              mt: 0.35,
              fontSize: { xs: "12px", sm: "13px", md: "14px" },
            }}
          >
            Create and manage parent and child categories.
          </Typography>
        </Box>

        <Button
          variant="contained"
          color="success"
          startIcon={<AddIcon />}
          onClick={handleOpenAdd}
          sx={{
            width: { xs: "100%", sm: "auto" },
            minHeight: { xs: "40px", sm: "42px" },
            px: { xs: 2, sm: 2.5 },
            borderRadius: "8px",
            fontSize: { xs: "13px", sm: "14px" },
            fontWeight: 600,
            textTransform: "none",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          Add Category
        </Button>
      </Stack>

      {/* =========================================
          LOADING / EMPTY / DATA VIEWS
      ========================================= */}

      {loading ? (
        <Paper
          elevation={0}
          sx={{
            borderRadius: { xs: 2, md: 2.5 },
            border: "1px solid #E2E8F0",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            p: { xs: 4, sm: 6 },
          }}
        >
          <CircularProgress color="success" size={30} />
        </Paper>
      ) : categories.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            borderRadius: { xs: 2, md: 2.5 },
            border: "1px solid #E2E8F0",
            textAlign: "center",
            py: { xs: 5, sm: 7 },
            px: 2,
          }}
        >
          <Typography fontWeight={700} fontSize={{ xs: "15px", sm: "16px" }}>
            No categories found
          </Typography>

          <Typography
            color="text.secondary"
            sx={{ mt: 0.75, fontSize: { xs: "12.5px", sm: "14px" } }}
          >
            Add your first parent category to get started.
          </Typography>
        </Paper>
      ) : (
        <>
          {/* =====================================
              MOBILE VIEW (< 600px): COMPACT CARDS
          ===================================== */}

          <Stack
            spacing={1.25}
            sx={{ display: { xs: "flex", sm: "none" } }}
          >
            {categories.map((category) => {
              const isChild = Boolean(getParentId(category));

              return (
                <Card
                  key={category._id}
                  elevation={0}
                  sx={{
                    borderRadius: 2,
                    border: "1px solid #DDE3EA",
                    bgcolor: "#FFFFFF",
                  }}
                >
                  <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                    <Stack direction="row" spacing={1.25} alignItems="flex-start">
                      {category.image ? (
                        <Box
                          component="img"
                          src={category.image}
                          alt={category.name}
                          sx={{
                            width: 54,
                            height: 54,
                            objectFit: "cover",
                            borderRadius: 1.5,
                            border: "1px solid #E5E7EB",
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <Box
                          sx={{
                            width: 54,
                            height: 54,
                            borderRadius: 1.5,
                            backgroundColor: "#F3F4F6",
                            display: "grid",
                            placeItems: "center",
                            color: "text.secondary",
                            fontSize: 10,
                            textAlign: "center",
                            px: 0.5,
                            flexShrink: 0,
                          }}
                        >
                          No image
                        </Box>
                      )}

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          fontWeight={700}
                          sx={{
                            fontSize: "14px",
                            color: "#111827",
                            wordBreak: "break-word",
                          }}
                        >
                          {category.name}
                        </Typography>

                        <Stack
                          direction="row"
                          spacing={0.75}
                          flexWrap="wrap"
                          useFlexGap
                          sx={{ mt: 0.5 }}
                        >
                          <Chip
                            size="small"
                            label={isChild ? "Child Category" : "Parent Category"}
                            color={isChild ? "info" : "success"}
                            variant="outlined"
                            sx={{ height: 20, fontSize: "10.5px", fontWeight: 600 }}
                          />

                          {isChild && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ alignSelf: "center", fontSize: "11px" }}
                            >
                              Parent: <b>{getParentName(category)}</b>
                            </Typography>
                          )}
                        </Stack>

                        {category.description && (
                          <Typography
                            color="text.secondary"
                            sx={{
                              mt: 0.75,
                              fontSize: "12px",
                              lineHeight: 1.35,
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {category.description}
                          </Typography>
                        )}
                      </Box>
                    </Stack>

                    <Divider sx={{ my: 1 }} />

                    <Stack direction="row" justifyContent="flex-end" spacing={1}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<EditIcon sx={{ fontSize: 16 }} />}
                        onClick={() => handleOpenEdit(category)}
                        sx={{
                          textTransform: "none",
                          fontSize: "12px",
                          py: 0.35,
                          px: 1.25,
                        }}
                      >
                        Edit
                      </Button>

                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<DeleteIcon sx={{ fontSize: 16 }} />}
                        onClick={() => handleDelete(category)}
                        sx={{
                          textTransform: "none",
                          fontSize: "12px",
                          py: 0.35,
                          px: 1.25,
                        }}
                      >
                        Delete
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              );
            })}
          </Stack>

          {/* =====================================
              TABLET & DESKTOP VIEW (>= 600px): TABLE
          ===================================== */}

          <Paper
            elevation={0}
            sx={{
              display: { xs: "none", sm: "block" },
              borderRadius: { sm: 2, md: 2.5 },
              border: "1px solid #DDE3EA",
              overflow: "hidden",
            }}
          >
            <TableContainer
              sx={{
                width: "100%",
                overflowX: "auto",
                WebkitOverflowScrolling: "touch",
              }}
            >
              <Table sx={{ minWidth: { sm: 680, md: 820 } }}>
                <TableHead>
                  <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                    <TableCell sx={{ width: 80, py: 1.5, fontSize: { sm: "12.5px", md: "13.5px" } }}>
                      <b>Image</b>
                    </TableCell>

                    <TableCell sx={{ minWidth: 160, py: 1.5, fontSize: { sm: "12.5px", md: "13.5px" } }}>
                      <b>Category Name</b>
                    </TableCell>

                    <TableCell sx={{ minWidth: 140, py: 1.5, fontSize: { sm: "12.5px", md: "13.5px" } }}>
                      <b>Category Type</b>
                    </TableCell>

                    <TableCell sx={{ minWidth: 140, py: 1.5, fontSize: { sm: "12.5px", md: "13.5px" } }}>
                      <b>Parent Category</b>
                    </TableCell>

                    <TableCell sx={{ minWidth: 180, py: 1.5, fontSize: { sm: "12.5px", md: "13.5px" } }}>
                      <b>Description</b>
                    </TableCell>

                    <TableCell align="right" sx={{ width: 110, py: 1.5, fontSize: { sm: "12.5px", md: "13.5px" } }}>
                      <b>Actions</b>
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {categories.map((category) => {
                    const isChild = Boolean(getParentId(category));

                    return (
                      <TableRow key={category._id} hover>
                        <TableCell sx={{ py: { sm: 1.1, md: 1.4 } }}>
                          {category.image ? (
                            <Box
                              component="img"
                              src={category.image}
                              alt={category.name}
                              sx={{
                                width: { sm: 46, md: 54 },
                                height: { sm: 46, md: 54 },
                                objectFit: "cover",
                                borderRadius: 1.5,
                                border: "1px solid #E5E7EB",
                                display: "block",
                              }}
                            />
                          ) : (
                            <Box
                              sx={{
                                width: { sm: 46, md: 54 },
                                height: { sm: 46, md: 54 },
                                borderRadius: 1.5,
                                backgroundColor: "action.hover",
                                display: "grid",
                                placeItems: "center",
                                color: "text.secondary",
                                fontSize: 11,
                              }}
                            >
                              No image
                            </Box>
                          )}
                        </TableCell>

                        <TableCell sx={{ py: { sm: 1.1, md: 1.4 } }}>
                          <Typography
                            fontWeight={600}
                            sx={{ fontSize: { sm: "13px", md: "14px" } }}
                          >
                            {category.name}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ py: { sm: 1.1, md: 1.4 } }}>
                          <Chip
                            size="small"
                            label={isChild ? "Child Category" : "Parent Category"}
                            color={isChild ? "info" : "success"}
                            variant="outlined"
                            sx={{
                              height: 24,
                              fontSize: { sm: "11px", md: "12px" },
                              fontWeight: 600,
                            }}
                          />
                        </TableCell>

                        <TableCell
                          sx={{
                            py: { sm: 1.1, md: 1.4 },
                            fontSize: { sm: "13px", md: "14px" },
                          }}
                        >
                          {getParentName(category)}
                        </TableCell>

                        <TableCell
                          sx={{
                            py: { sm: 1.1, md: 1.4 },
                            maxWidth: { sm: 200, md: 280 },
                            fontSize: { sm: "12.5px", md: "13.5px" },
                            color: "text.secondary",
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: "inherit",
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {category.description || "—"}
                          </Typography>
                        </TableCell>

                        <TableCell
                          align="right"
                          sx={{
                            py: { sm: 1.1, md: 1.4 },
                            whiteSpace: "nowrap",
                          }}
                        >
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleOpenEdit(category)}
                            aria-label="Edit category"
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>

                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(category)}
                            aria-label="Delete category"
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}

      {/* =========================================
          ADD / EDIT CATEGORY DIALOG
      ========================================= */}

      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            m: { xs: 1.5, sm: 3 },
            width: { xs: "calc(100% - 24px)", sm: "100%" },
            borderRadius: { xs: 2, sm: 2.5 },
          },
        }}
      >
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle
            sx={{
              pr: 6,
              py: { xs: 1.5, sm: 2 },
              px: { xs: 2, sm: 3 },
              fontSize: { xs: "17px", sm: "20px" },
              fontWeight: 700,
            }}
          >
            {editingCategory ? "Edit Category" : "Create Category"}

            <IconButton
              onClick={handleClose}
              disabled={saving}
              sx={{
                position: "absolute",
                right: { xs: 6, sm: 10 },
                top: { xs: 8, sm: 12 },
              }}
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent
            dividers
            sx={{
              px: { xs: 2, sm: 3 },
              py: { xs: 2, sm: 2.5 },
            }}
          >
            <Stack spacing={{ xs: 2, sm: 2.5 }}>
              <FormControl fullWidth required size="small">
                <InputLabel id="category-type-label">
                  Category Type
                </InputLabel>

                <Select
                  labelId="category-type-label"
                  name="categoryType"
                  value={form.categoryType}
                  label="Category Type"
                  onChange={handleCategoryTypeChange}
                >
                  <MenuItem value="parent">
                    Parent Category
                  </MenuItem>

                  <MenuItem value="child">
                    Child Category
                  </MenuItem>
                </Select>
              </FormControl>

              {form.categoryType === "child" && (
                <FormControl fullWidth required size="small">
                  <InputLabel id="parent-category-label">
                    Select Parent Category
                  </InputLabel>

                  <Select
                    labelId="parent-category-label"
                    name="parentCategory"
                    value={form.parentCategory}
                    label="Select Parent Category"
                    onChange={handleChange}
                  >
                    {parentCategories
                      .filter(
                        (category) =>
                          category._id !== editingCategory?._id
                      )
                      .map((category) => (
                        <MenuItem
                          key={category._id}
                          value={category._id}
                        >
                          {category.name}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
              )}

              <TextField
                size="small"
                label={
                  form.categoryType === "parent"
                    ? "Parent Category Name"
                    : "Child Category Name"
                }
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                fullWidth
                inputProps={{ maxLength: 50 }}
              />

              <TextField
                size="small"
                label="Description"
                name="description"
                value={form.description}
                onChange={handleChange}
                multiline
                rows={3}
                fullWidth
                inputProps={{ maxLength: 500 }}
              />

              {editingCategory?.image && !form.image && (
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ mb: 1, fontWeight: 600 }}
                  >
                    Current Image
                  </Typography>

                  <Box
                    component="img"
                    src={editingCategory.image}
                    alt="Current category"
                    sx={{
                      width: { xs: 84, sm: 100 },
                      height: { xs: 84, sm: 100 },
                      objectFit: "cover",
                      borderRadius: 1.5,
                      border: "1px solid #E5E7EB",
                    }}
                  />
                </Box>
              )}

              <Box>
                <Button
                  variant="outlined"
                  color="success"
                  component="label"
                  fullWidth
                  sx={{
                    minHeight: 40,
                    textTransform: "none",
                    fontWeight: 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {form.image
                    ? form.image.name
                    : "Choose Category Image"}

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    hidden
                    onChange={handleImageChange}
                  />
                </Button>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mt: 0.5 }}
                >
                  Supported formats: JPG, PNG, WEBP, GIF. Maximum 5 MB.
                </Typography>
              </Box>
            </Stack>
          </DialogContent>

          <DialogActions
            sx={{
              px: { xs: 2, sm: 3 },
              py: { xs: 1.5, sm: 2 },
              flexDirection: { xs: "column-reverse", sm: "row" },
              gap: 1,
            }}
          >
            <Button
              onClick={handleClose}
              color="inherit"
              disabled={saving}
              sx={{
                width: { xs: "100%", sm: "auto" },
                m: "0 !important",
                textTransform: "none",
              }}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              color="success"
              disabled={saving}
              sx={{
                width: { xs: "100%", sm: "auto" },
                m: "0 !important",
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              {saving ? (
                <CircularProgress size={22} color="inherit" />
              ) : editingCategory ? (
                "Save Changes"
              ) : form.categoryType === "parent" ? (
                "Create Parent Category"
              ) : (
                "Create Child Category"
              )}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* =========================================
          SNACKBAR NOTIFICATIONS
      ========================================= */}

      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={() =>
          setNotification((previous) => ({
            ...previous,
            open: false,
          }))
        }
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          severity={notification.severity}
          variant="filled"
          onClose={() =>
            setNotification((previous) => ({
              ...previous,
              open: false,
            }))
          }
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Categories;