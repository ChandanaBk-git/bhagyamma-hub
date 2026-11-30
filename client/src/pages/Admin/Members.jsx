import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Paper,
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
import EditIcon from "@mui/icons-material/Edit";
import { useNavigate } from "react-router-dom";
import { getAllMembers } from "../../services/admin.service";

const Members = () => {
  const navigate = useNavigate();

  const [members, setMembers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      const response = await getAllMembers();
      if (response.success) {
        setMembers(response.data || []);
        setFiltered(response.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch members:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    const value = e.target.value.toLowerCase().trim();

    const result = members.filter((member) => {
      return (
        member.name?.toLowerCase().includes(value) ||
        member.userId?.toLowerCase().includes(value) ||
        member.email?.toLowerCase().includes(value) ||
        member.mobile?.toLowerCase().includes(value) ||
        member.referralCode?.toLowerCase().includes(value)
      );
    });

    setFiltered(result);
  };

  if (loading) {
    return (
      <Box
        sx={{
          width: "100%",
          minHeight: "200px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress color="success" size={26} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", xl: "1440px" },
        minWidth: 0,
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
        px: { xs: 1.25, sm: 2, md: 2.5, lg: 1 },
        pt: { xs: 1.25, sm: 1.75, md: 1 },
        pb: { xs: 3, sm: 4 },
      }}
    >
      {/* TITLE */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: { xs: 1.25, sm: 1.75, md: 2 } }}
      >
        <Typography
          component="h1"
          sx={{
            m: 0,
            fontSize: { xs: "21px", sm: "24px", md: "28px" },
            lineHeight: 1.25,
            fontWeight: 700,
            color: "#292929",
          }}
        >
          Members ({filtered.length})
        </Typography>
      </Stack>

      {/* SEARCH BOX */}
      <Box sx={{ width: "100%", mb: { xs: 1.5, sm: 2 } }}>
        <TextField
          fullWidth
          variant="outlined"
          onChange={handleSearch}
          placeholder="Search by Name, User ID, Email, Mobile or Referral Code..."
          sx={{
            width: "100%",
            "& .MuiOutlinedInput-root": {
              height: { xs: "44px", sm: "48px", md: "50px" },
              borderRadius: { xs: "10px", md: "12px" },
              backgroundColor: "#FFFFFF",
              "& fieldset": { borderColor: "#CFCFCF" },
              "&:hover fieldset": { borderColor: "#B5B5B5" },
              "&.Mui-focused fieldset": { borderColor: "#2E7D32" },
            },
            "& .MuiInputBase-input": {
              fontSize: { xs: "12.5px", sm: "13.5px", md: "14px" },
              px: { xs: "12px", sm: "14px" },
            },
          }}
        />
      </Box>

      {/* =========================================
          MOBILE VIEW (< 600px): MEMBER CARDS
      ========================================= */}

      <Stack spacing={1.25} sx={{ display: { xs: "flex", sm: "none" } }}>
        {filtered.length > 0 ? (
          filtered.map((member) => (
            <Card
              key={member._id}
              elevation={0}
              sx={{
                borderRadius: 2,
                border: "1px solid #D8D8D8",
                bgcolor: "#FFFFFF",
              }}
            >
              <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  spacing={1}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      fontWeight={700}
                      sx={{ fontSize: "14px", color: "#1F2937", wordBreak: "break-word" }}
                    >
                      {member.name || "-"}
                    </Typography>
                    <Typography sx={{ fontSize: "11.5px", color: "text.secondary" }}>
                      ID: <b>{member.userId || "-"}</b> • {member.role || "-"}
                    </Typography>
                  </Box>

                  <Chip
                    size="small"
                    label={member.isActive ? "Active" : "Inactive"}
                    color={member.isActive ? "success" : "error"}
                    sx={{ height: 21, fontSize: "10px", flexShrink: 0 }}
                  />
                </Stack>

                <Box sx={{ mt: 1, fontSize: "12px", color: "#374151" }}>
                  <Typography sx={{ fontSize: "12px", wordBreak: "break-all" }}>
                    Email: {member.email || "-"}
                  </Typography>
                  <Typography sx={{ fontSize: "12px", mt: 0.25 }}>
                    Mobile: {member.mobile || "-"} • Ref: <b>{member.referralCode || "-"}</b>
                  </Typography>
                </Box>

                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                  <Chip
                    size="small"
                    label={`KYC: ${member.kycStatus || "Pending"}`}
                    color={
                      member.kycStatus === "Verified"
                        ? "success"
                        : member.kycStatus === "Rejected"
                          ? "error"
                          : "warning"
                    }
                    variant="outlined"
                    sx={{ height: 21, fontSize: "10px" }}
                  />
                  <Chip
                    size="small"
                    label={`Payment: ${member.paymentStatus || "Pending"}`}
                    color={member.paymentStatus === "Paid" ? "success" : "warning"}
                    variant="outlined"
                    sx={{ height: 21, fontSize: "10px" }}
                  />
                </Stack>

                <Divider sx={{ my: 1 }} />

                <Button
                  fullWidth
                  variant="contained"
                  color="success"
                  size="small"
                  startIcon={<EditIcon sx={{ fontSize: 15 }} />}
                  onClick={() => navigate(`/admin/members/${member._id}`)}
                  sx={{ textTransform: "none", fontSize: "12px", fontWeight: 600 }}
                >
                  Edit Member
                </Button>
              </CardContent>
            </Card>
          ))
        ) : (
          <Paper elevation={0} sx={{ p: 3, textAlign: "center", border: "1px solid #D8D8D8" }}>
            <Typography fontSize="13px" color="text.secondary">
              No Members Found
            </Typography>
          </Paper>
        )}
      </Stack>

      {/* =========================================
          TABLET & DESKTOP VIEW (>= 600px): TABLE
      ========================================= */}

      <TableContainer
        component={Paper}
        elevation={0}
        sx={{
          display: { xs: "none", sm: "block" },
          width: "100%",
          maxWidth: "100%",
          border: "1px solid #CFCFCF",
          borderRadius: { sm: "10px", md: "12px" },
          backgroundColor: "#FFFFFF",
          overflowX: "auto",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <Table
          sx={{
            minWidth: { sm: "980px", md: "1150px" },
            width: "100%",
            borderCollapse: "collapse",
            "& .MuiTableCell-root": {
              border: "1px solid #D6D6D6",
              padding: { sm: "6px 10px", md: "9px 14px" },
              fontSize: { sm: "12.5px", md: "13.5px" },
              verticalAlign: "middle",
              color: "#222222",
            },
            "& .MuiTableHead-root .MuiTableCell-root": {
              backgroundColor: "#F8F8F8",
              fontWeight: 700,
              whiteSpace: "nowrap",
            },
            "& .MuiTableBody-root .MuiTableRow-root:hover .MuiTableCell-root": {
              backgroundColor: "#FAFAFA",
            },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell sx={{ minWidth: 110 }}>User ID</TableCell>
              <TableCell sx={{ minWidth: 170 }}>Name</TableCell>
              <TableCell sx={{ minWidth: 220 }}>Email</TableCell>
              <TableCell sx={{ minWidth: 125 }}>Mobile</TableCell>
              <TableCell sx={{ minWidth: 135 }}>Referral Code</TableCell>
              <TableCell sx={{ minWidth: 100 }}>Role</TableCell>
              <TableCell sx={{ minWidth: 95 }}>Active</TableCell>
              <TableCell sx={{ minWidth: 105 }}>KYC</TableCell>
              <TableCell sx={{ minWidth: 110 }}>Payment</TableCell>
              <TableCell align="center" sx={{ minWidth: 85 }}>Action</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {filtered.length > 0 ? (
              filtered.map((member) => (
                <TableRow key={member._id}>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{member.userId || "-"}</TableCell>
                  <TableCell sx={{ wordBreak: "break-word" }}>{member.name || "-"}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{member.email || "-"}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{member.mobile || "-"}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{member.referralCode || "-"}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{member.role || "-"}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={member.isActive ? "Active" : "Inactive"}
                      color={member.isActive ? "success" : "error"}
                      sx={{ height: 22, fontSize: "10.5px" }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={member.kycStatus || "Pending"}
                      color={
                        member.kycStatus === "Verified"
                          ? "success"
                          : member.kycStatus === "Rejected"
                            ? "error"
                            : "warning"
                      }
                      sx={{ height: 22, fontSize: "10.5px" }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={member.paymentStatus || "Pending"}
                      color={member.paymentStatus === "Paid" ? "success" : "warning"}
                      sx={{ height: 22, fontSize: "10.5px" }}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      variant="contained"
                      color="success"
                      size="small"
                      onClick={() => navigate(`/admin/members/${member._id}`)}
                      sx={{
                        minWidth: 52,
                        height: 28,
                        fontSize: "11px",
                        textTransform: "none",
                        borderRadius: "5px",
                      }}
                    >
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 3 }}>
                  No Members Found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default Members;