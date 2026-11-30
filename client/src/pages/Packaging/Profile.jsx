import { useMemo } from "react";

import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import StoreRoundedIcon from "@mui/icons-material/StoreRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import FingerprintRoundedIcon from "@mui/icons-material/FingerprintRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";

import { useNavigate } from "react-router-dom";

/* -------------------------------------------------------------------------- */
/*                              HELPERS                                       */
/* -------------------------------------------------------------------------- */

const getUser = () => {
  try {
    const stored =
      localStorage.getItem("packagingUser") ||
      sessionStorage.getItem("packagingUser") ||
      localStorage.getItem("user") ||
      sessionStorage.getItem("user");

    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error("PACKAGING PROFILE PARSE ERROR:", error);
    return {};
  }
};

const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "P";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

/* -------------------------------------------------------------------------- */
/*                                COMPONENT                                   */
/* -------------------------------------------------------------------------- */

const Profile = () => {
  const navigate = useNavigate();

  const user = useMemo(() => getUser(), []);
  const initials = getInitials(user?.name);
  const isActive = user?.isActive !== false;

  return (
    <Stack
      spacing={1.75}
      sx={{
        width: "100%",
        maxWidth: 960,
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
      }}
    >
      {/* TOP ACTION */}
      <Box>
        <Button
          size="small"
          startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 16 }} />}
          onClick={() => navigate("/packaging/dashboard")}
          sx={{
            minHeight: "28px !important",
            textTransform: "none",
            fontWeight: 700,
            fontSize: "12px",
            borderRadius: 2,
            px: 1,
            color: "#334155",
          }}
        >
          Back to Dashboard
        </Button>
      </Box>

      {/* PROFILE HEADER */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 2.5,
          border: "1px solid #E2E8F0",
          bgcolor: "#FFFFFF",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            height: { xs: 68, sm: 92 },
            background: "linear-gradient(135deg, #6A1B9A 0%, #8E24AA 100%)",
          }}
        />

        <CardContent
          sx={{
            pt: 0,
            px: { xs: 1.5, sm: 2.5 },
            pb: { xs: 1.75, sm: 2.25 },
            "&:last-child": { pb: { xs: 1.75, sm: 2.25 } },
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              alignItems: { xs: "center", sm: "flex-end" },
              justifyContent: "space-between",
              gap: 1.5,
              mt: { xs: -4, sm: -4.5 },
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "center", sm: "flex-end" },
                gap: { xs: 1, sm: 1.5 },
                minWidth: 0,
              }}
            >
              <Avatar
                sx={{
                  width: { xs: 64, sm: 76 },
                  height: { xs: 64, sm: 76 },
                  border: "4px solid #FFFFFF",
                  bgcolor: "#6A1B9A",
                  fontSize: { xs: "21px", sm: "25px" },
                  fontWeight: 800,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                }}
              >
                {initials}
              </Avatar>

              <Box
                sx={{
                  textAlign: { xs: "center", sm: "left" },
                  minWidth: 0,
                }}
              >
                <Typography
                  sx={{
                    fontSize: { xs: "17px", sm: "21px" },
                    fontWeight: 800,
                    color: "#0F172A",
                    lineHeight: 1.2,
                    wordBreak: "break-word",
                  }}
                >
                  {user?.name || "Packaging Staff"}
                </Typography>

                <Typography
                  sx={{
                    mt: 0.25,
                    fontSize: { xs: "11.5px", sm: "12.5px" },
                    color: "#64748B",
                    fontWeight: 600,
                    wordBreak: "break-word",
                  }}
                >
                  {user?.loginId || "Login ID not available"}
                </Typography>
              </Box>
            </Box>

            <Chip
              size="small"
              icon={<CheckCircleRoundedIcon sx={{ fontSize: "14px !important" }} />}
              label={isActive ? "Active Account" : "Inactive Account"}
              color={isActive ? "success" : "error"}
              sx={{
                height: 24,
                fontWeight: 700,
                fontSize: "11px",
                alignSelf: { xs: "center", sm: "flex-end" },
              }}
            />
          </Box>
        </CardContent>
      </Card>

      {/* ACCOUNT DETAILS */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 2.5,
          border: "1px solid #E2E8F0",
          bgcolor: "#FFFFFF",
        }}
      >
        <CardContent
          sx={{
            p: { xs: 1.5, sm: 2 },
            "&:last-child": { pb: { xs: 1.5, sm: 2 } },
          }}
        >
          <Typography
            sx={{
              fontSize: "13.5px",
              fontWeight: 800,
              color: "#0F172A",
              mb: 1.25,
            }}
          >
            Account Details
          </Typography>

          <Grid container spacing={{ xs: 1, sm: 1.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailCard
                icon={<PersonRoundedIcon sx={{ fontSize: 17 }} />}
                label="Full Name"
                value={user?.name || "Not available"}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailCard
                icon={<BadgeRoundedIcon sx={{ fontSize: 17 }} />}
                label="Login ID"
                value={user?.loginId || "Not available"}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailCard
                icon={<AdminPanelSettingsRoundedIcon sx={{ fontSize: 17 }} />}
                label="Role"
                value={user?.role || "PACKAGING"}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailCard
                icon={<FingerprintRoundedIcon sx={{ fontSize: 17 }} />}
                label="Staff ID"
                value={
                  user?.id ||
                  user?._id ||
                  user?.packagingStaffId ||
                  "Not available"
                }
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailCard
                icon={<StoreRoundedIcon sx={{ fontSize: 17 }} />}
                label="Branch Name"
                value={user?.branchName || "Not assigned"}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailCard
                icon={<StoreRoundedIcon sx={{ fontSize: 17 }} />}
                label="Branch ID"
                value={user?.branchId || "Not assigned"}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailCard
                icon={<GroupsRoundedIcon sx={{ fontSize: 17 }} />}
                label="Branch Member Number"
                value={user?.branchMemberNumber || "Not assigned"}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailCard
                icon={<CheckCircleRoundedIcon sx={{ fontSize: 17 }} />}
                label="Account Status"
                value={isActive ? "Active" : "Inactive"}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* ACCOUNT ACTIVITY */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 2.5,
          border: "1px solid #E2E8F0",
          bgcolor: "#FFFFFF",
        }}
      >
        <CardContent
          sx={{
            p: { xs: 1.5, sm: 2 },
            "&:last-child": { pb: { xs: 1.5, sm: 2 } },
          }}
        >
          <Typography
            sx={{
              fontSize: "13.5px",
              fontWeight: 800,
              color: "#0F172A",
              mb: 1.25,
            }}
          >
            Account Activity
          </Typography>

          <Stack spacing={1.25}>
            <ActivityRow
              icon={<CalendarMonthRoundedIcon sx={{ fontSize: 17 }} />}
              title="Account Created"
              value={formatDate(user?.createdAt)}
            />

            <Divider />

            <ActivityRow
              icon={<LoginRoundedIcon sx={{ fontSize: 17 }} />}
              title="Last Login"
              value={formatDateTime(user?.lastLoginAt)}
            />
          </Stack>
        </CardContent>
      </Card>

      {/* PACKAGING RESPONSIBILITIES */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 2.5,
          border: "1px solid #E2E8F0",
          background: "linear-gradient(135deg, #ffffff, #faf5ff)",
        }}
      >
        <CardContent
          sx={{
            p: { xs: 1.5, sm: 2 },
            "&:last-child": { pb: { xs: 1.5, sm: 2 } },
          }}
        >
          <Typography
            sx={{
              fontSize: "13.5px",
              fontWeight: 800,
              color: "#0F172A",
            }}
          >
            Packaging Team Responsibilities
          </Typography>

          <Typography
            sx={{
              mt: 0.5,
              fontSize: "11.5px",
              color: "#64748B",
              lineHeight: 1.5,
            }}
          >
            Your Packaging Team account is used to process orders assigned by
            Admin or Manager and move them through the packaging workflow.
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
              gap: 0.85,
              mt: 1.25,
            }}
          >
            {[
              "View assigned orders",
              "Start packing assigned orders",
              "Mark orders as packed",
              "Mark orders ready for dispatch",
            ].map((item) => (
              <Box
                key={item}
                sx={{
                  px: 1.25,
                  py: 0.85,
                  borderRadius: 1.75,
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E9D5FF",
                }}
              >
                <Typography
                  sx={{
                    fontSize: "11.5px",
                    fontWeight: 700,
                    color: "#334155",
                  }}
                >
                  ✓ {item}
                </Typography>
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>

      {/* BOTTOM ACTION */}
      <Box sx={{ display: "flex", justifyContent: "center", pb: 1.5 }}>
        <Button
          size="small"
          variant="contained"
          color="secondary"
          startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 16 }} />}
          onClick={() => navigate("/packaging/dashboard")}
          sx={{
            minHeight: "32px !important",
            textTransform: "none",
            fontWeight: 700,
            fontSize: "12px",
            borderRadius: "999px",
            px: 2.5,
            boxShadow: "none",
            "&:hover": { boxShadow: "none" },
          }}
        >
          Back to Dashboard
        </Button>
      </Box>
    </Stack>
  );
};

/* -------------------------------------------------------------------------- */
/*                              DETAIL CARD                                   */
/* -------------------------------------------------------------------------- */

const DetailCard = ({ icon, label, value }) => {
  return (
    <Box
      sx={{
        height: "100%",
        p: 1.15,
        border: "1px solid #F1F5F9",
        borderRadius: 2,
        backgroundColor: "#F8FAFC",
        display: "flex",
        alignItems: "center",
        gap: 1.1,
        minWidth: 0,
      }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          flexShrink: 0,
          borderRadius: 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F3E8FF",
          color: "#6A1B9A",
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            display: "block",
            fontSize: "10px",
            color: "#64748B",
            lineHeight: 1.2,
          }}
        >
          {label}
        </Typography>

        <Typography
          sx={{
            mt: 0.2,
            fontSize: "12px",
            fontWeight: 700,
            color: "#0F172A",
            wordBreak: "break-word",
            overflowWrap: "anywhere",
          }}
        >
          {value}
        </Typography>
      </Box>
    </Box>
  );
};

/* -------------------------------------------------------------------------- */
/*                            ACTIVITY ROW                                    */
/* -------------------------------------------------------------------------- */

const ActivityRow = ({ icon, title, value }) => {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.1 }}>
      <Box
        sx={{
          width: 32,
          height: 32,
          flexShrink: 0,
          borderRadius: 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F3E8FF",
          color: "#6A1B9A",
        }}
      >
        {icon}
      </Box>

      <Box>
        <Typography sx={{ fontSize: "10px", color: "#64748B", lineHeight: 1.2 }}>
          {title}
        </Typography>

        <Typography sx={{ fontSize: "12px", fontWeight: 700, color: "#0F172A", mt: 0.2 }}>
          {value}
        </Typography>
      </Box>
    </Box>
  );
};

export default Profile;