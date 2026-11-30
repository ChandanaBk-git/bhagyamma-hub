import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  ArrowBack,
  Description,
  Inventory,
  Payment,
  Person,
  RestartAlt,
  Save,
} from "@mui/icons-material";

import { useNavigate, useParams } from "react-router-dom";

import {
  getMemberById,
  updateUser,
} from "../../services/admin.service";

const EditMember = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openSnack, setOpenSnack] = useState(false);

  const [member, setMember] = useState({
    name: "",
    userId: "",
    referralCode: "",

    mobile: "",
    email: "",
    address: "",

    managerId: "",
    packageName: "",

    paymentStatus: "Pending",
    paymentDate: "",

    aadhaarReceived: false,
    panReceived: false,
    bankPassbookReceived: false,

    welcomeKitStatus: "Pending",
    welcomeKitReceived: false,

    adminNotes: "",
  });

  useEffect(() => {
    loadMember();
  }, [id]);

  const loadMember = async () => {
    try {
      setLoading(true);
      const response = await getMemberById(id);

      if (response?.success && response?.data) {
        setMember((prev) => ({
          ...prev,
          ...response.data,
        }));
      }
    } catch (error) {
      console.error("Load member error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setMember((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleCheck = (e) => {
    setMember((prev) => ({
      ...prev,
      [e.target.name]: e.target.checked,
    }));
  };

  const handleSubmit = async () => {
    try {
      setSaving(true);
      const response = await updateUser(id, member);

      if (response?.success) {
        setOpenSnack(true);
      }
    } catch (error) {
      console.error("Update member error:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          width: "100%",
          minHeight: { xs: "50vh", md: "70vh" },
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CircularProgress color="success" />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", lg: "1060px" },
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
          HEADER BAR
      ========================================= */}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={{ xs: 1.5, sm: 2 }}
        sx={{ mb: { xs: 2, sm: 3, md: 3.5 } }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: "20px", sm: "24px", md: "28px" },
              fontWeight: 700,
              lineHeight: 1.25,
              color: "#1F2937",
            }}
          >
            Edit Member
          </Typography>

          <Typography
            color="text.secondary"
            sx={{
              mt: 0.25,
              fontSize: { xs: "12px", sm: "13px", md: "14px" },
            }}
          >
            Update member profile, package, payment status, and documents.
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={1.25}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate("/admin/members")}
            sx={{
              flex: { xs: 1, sm: "initial" },
              minHeight: { xs: "38px", sm: "40px" },
              textTransform: "none",
              fontWeight: 600,
              fontSize: { xs: "12.5px", sm: "13.5px" },
            }}
          >
            Members
          </Button>

          <Button
            variant="contained"
            color="success"
            startIcon={
              saving ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <Save />
              )
            }
            disabled={saving}
            onClick={handleSubmit}
            sx={{
              flex: { xs: 1, sm: "initial" },
              minHeight: { xs: "38px", sm: "40px" },
              px: { xs: 2, sm: 2.5 },
              textTransform: "none",
              fontWeight: 600,
              fontSize: { xs: "12.5px", sm: "13.5px" },
            }}
          >
            {saving ? "Saving..." : "Save"}
          </Button>
        </Stack>
      </Stack>

      {/* =========================================
          1. MEMBER INFORMATION
      ========================================= */}

      <Card
        elevation={0}
        sx={{
          mb: { xs: 2, sm: 2.5, md: 3 },
          borderRadius: { xs: 2, sm: 2.5, md: 3 },
          border: "1px solid #DDE3EA",
        }}
      >
        <CardContent sx={{ p: { xs: 1.75, sm: 2.5, md: 3 } }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ mb: { xs: 1.5, sm: 2 } }}
          >
            <Person color="success" fontSize="small" />
            <Typography
              sx={{
                fontSize: { xs: "16px", sm: "18px", md: "19px" },
                fontWeight: 700,
              }}
            >
              Member Information
            </Typography>
          </Stack>

          <Divider sx={{ mb: { xs: 2, sm: 2.5 } }} />

          <Grid container spacing={{ xs: 1.75, sm: 2.25, md: 2.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Full Name"
                name="name"
                value={member.name || ""}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="User ID"
                value={member.userId || ""}
                InputProps={{ readOnly: true }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Referral Code"
                value={member.referralCode || ""}
                InputProps={{ readOnly: true }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Mobile Number"
                name="mobile"
                value={member.mobile || ""}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Email"
                name="email"
                value={member.email || ""}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Package"
                name="packageName"
                value={member.packageName || ""}
                onChange={handleChange}
              >
                <MenuItem value="">Select Package</MenuItem>
                <MenuItem value="Silver">Silver</MenuItem>
                <MenuItem value="Gold">Gold</MenuItem>
                <MenuItem value="Diamond">Diamond</MenuItem>
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                size="small"
                multiline
                rows={3}
                label="Address"
                name="address"
                value={member.address || ""}
                onChange={handleChange}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* =========================================
          2. PAYMENT & MANAGER
      ========================================= */}

      <Card
        elevation={0}
        sx={{
          mb: { xs: 2, sm: 2.5, md: 3 },
          borderRadius: { xs: 2, sm: 2.5, md: 3 },
          border: "1px solid #DDE3EA",
        }}
      >
        <CardContent sx={{ p: { xs: 1.75, sm: 2.5, md: 3 } }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ mb: { xs: 1.5, sm: 2 } }}
          >
            <Payment color="success" fontSize="small" />
            <Typography
              sx={{
                fontSize: { xs: "16px", sm: "18px", md: "19px" },
                fontWeight: 700,
              }}
            >
              Payment & Manager
            </Typography>
          </Stack>

          <Divider sx={{ mb: { xs: 2, sm: 2.5 } }} />

          <Grid container spacing={{ xs: 1.75, sm: 2.25, md: 2.5 }}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Manager"
                name="managerId"
                value={member.managerId || ""}
                onChange={handleChange}
                placeholder="Manager ID"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Payment Status"
                name="paymentStatus"
                value={member.paymentStatus || "Pending"}
                onChange={handleChange}
              >
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Paid">Paid</MenuItem>
                <MenuItem value="Rejected">Rejected</MenuItem>
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Payment Date"
                name="paymentDate"
                value={
                  member.paymentDate
                    ? String(member.paymentDate).slice(0, 10)
                    : ""
                }
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* =========================================
          3. DOCUMENTS RECEIVED
      ========================================= */}

      <Card
        elevation={0}
        sx={{
          mb: { xs: 2, sm: 2.5, md: 3 },
          borderRadius: { xs: 2, sm: 2.5, md: 3 },
          border: "1px solid #DDE3EA",
        }}
      >
        <CardContent sx={{ p: { xs: 1.75, sm: 2.5, md: 3 } }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ mb: { xs: 1.5, sm: 2 } }}
          >
            <Description color="success" fontSize="small" />
            <Typography
              sx={{
                fontSize: { xs: "16px", sm: "18px", md: "19px" },
                fontWeight: 700,
              }}
            >
              Documents Received
            </Typography>
          </Stack>

          <Divider sx={{ mb: { xs: 1.5, sm: 2 } }} />

          <Grid container spacing={{ xs: 0.5, sm: 2 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    color="success"
                    name="aadhaarReceived"
                    checked={Boolean(member.aadhaarReceived)}
                    onChange={handleCheck}
                  />
                }
                label={
                  <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                    Aadhaar Card Received
                  </Typography>
                }
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    color="success"
                    name="panReceived"
                    checked={Boolean(member.panReceived)}
                    onChange={handleCheck}
                  />
                }
                label={
                  <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                    PAN Card Received
                  </Typography>
                }
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    color="success"
                    name="bankPassbookReceived"
                    checked={Boolean(member.bankPassbookReceived)}
                    onChange={handleCheck}
                  />
                }
                label={
                  <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                    Bank Passbook Received
                  </Typography>
                }
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* =========================================
          4. WELCOME KIT
      ========================================= */}

      <Card
        elevation={0}
        sx={{
          mb: { xs: 2, sm: 2.5, md: 3 },
          borderRadius: { xs: 2, sm: 2.5, md: 3 },
          border: "1px solid #DDE3EA",
        }}
      >
        <CardContent sx={{ p: { xs: 1.75, sm: 2.5, md: 3 } }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ mb: { xs: 1.5, sm: 2 } }}
          >
            <Inventory color="success" fontSize="small" />
            <Typography
              sx={{
                fontSize: { xs: "16px", sm: "18px", md: "19px" },
                fontWeight: 700,
              }}
            >
              Welcome Kit
            </Typography>
          </Stack>

          <Divider sx={{ mb: { xs: 2, sm: 2.5 } }} />

          <Grid
            container
            spacing={{ xs: 1.5, sm: 2.25 }}
            alignItems="center"
          >
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Welcome Kit Status"
                name="welcomeKitStatus"
                value={member.welcomeKitStatus || "Pending"}
                onChange={handleChange}
              >
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Packed">Packed</MenuItem>
                <MenuItem value="Dispatched">Dispatched</MenuItem>
                <MenuItem value="Delivered">Delivered</MenuItem>
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    color="success"
                    name="welcomeKitReceived"
                    checked={Boolean(member.welcomeKitReceived)}
                    onChange={handleCheck}
                  />
                }
                label={
                  <Typography sx={{ fontSize: { xs: "13px", sm: "14px" } }}>
                    Welcome Kit Received
                  </Typography>
                }
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* =========================================
          5. ADMIN NOTES
      ========================================= */}

      <Card
        elevation={0}
        sx={{
          mb: { xs: 2.5, sm: 3 },
          borderRadius: { xs: 2, sm: 2.5, md: 3 },
          border: "1px solid #DDE3EA",
        }}
      >
        <CardContent sx={{ p: { xs: 1.75, sm: 2.5, md: 3 } }}>
          <Typography
            sx={{
              fontSize: { xs: "16px", sm: "18px", md: "19px" },
              fontWeight: 700,
              mb: { xs: 1.5, sm: 2 },
            }}
          >
            Admin Notes
          </Typography>

          <Divider sx={{ mb: { xs: 2, sm: 2.5 } }} />

          <TextField
            fullWidth
            size="small"
            multiline
            rows={4}
            label="Admin Notes"
            name="adminNotes"
            value={member.adminNotes || ""}
            onChange={handleChange}
          />
        </CardContent>
      </Card>

      {/* =========================================
          BOTTOM ACTION BUTTONS
      ========================================= */}

      <Stack
        direction={{ xs: "column-reverse", sm: "row" }}
        spacing={{ xs: 1.25, sm: 1.75 }}
        justifyContent="flex-end"
        sx={{ mt: 2, mb: 2 }}
      >
        <Button
          variant="outlined"
          startIcon={<ArrowBack />}
          onClick={() => navigate("/admin/members")}
          sx={{
            width: { xs: "100%", sm: "auto" },
            minHeight: "40px",
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Cancel
        </Button>

        <Button
          variant="outlined"
          color="warning"
          startIcon={<RestartAlt />}
          onClick={loadMember}
          disabled={saving}
          sx={{
            width: { xs: "100%", sm: "auto" },
            minHeight: "40px",
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Reset
        </Button>

        <Button
          variant="contained"
          color="success"
          startIcon={
            saving ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <Save />
            )
          }
          disabled={saving}
          onClick={handleSubmit}
          sx={{
            width: { xs: "100%", sm: "auto" },
            minHeight: "40px",
            px: 3,
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </Stack>

      <Snackbar
        open={openSnack}
        autoHideDuration={3000}
        onClose={() => setOpenSnack(false)}
        anchorOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setOpenSnack(false)}
        >
          Member updated successfully.
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default EditMember;