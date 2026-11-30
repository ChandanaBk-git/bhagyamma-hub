import {
  AppBar,
  Avatar,
  Box,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";

import {
  AccountCircleRounded,
  MenuOpenRounded,
  MenuRounded,
  NotificationsNoneRounded,
} from "@mui/icons-material";

import { useNavigate } from "react-router-dom";

const TopNavbar = ({
  drawerWidth,
  collapsed,
  handleCollapse,
  handleDrawerToggle,
  isMobile,
}) => {
  const theme = useTheme();
  const navigate = useNavigate();

  /* =====================================================
     GET LOGGED-IN USER
  ===================================================== */

  let user = {};

  try {
    user = JSON.parse(
      localStorage.getItem("user") || sessionStorage.getItem("user") || "{}"
    );
  } catch (error) {
    console.error("Unable to read user:", error);
    user = {};
  }

  /* =====================================================
     USER DETAILS
  ===================================================== */

  const name =
    user?.name ||
    user?.fullName ||
    user?.username ||
    "User";

  const role = String(user?.role || "MEMBER").toUpperCase();
  const initial = name.charAt(0).toUpperCase();

  /* =====================================================
     PROFILE & NAVIGATION ROUTES
  ===================================================== */

  const getProfilePath = () => {
    if (role === "MANAGER") return "/manager/profile";
    if (role === "ADMIN" || role === "SUPER_ADMIN") return "/admin/profile";
    return "/member/profile";
  };

  const handleProfile = () => {
    navigate(getProfilePath());
  };

  const handleHome = () => {
    navigate("/");
  };

  const getRoleLabel = () => {
    if (role === "SUPER_ADMIN") return "SUPER ADMIN";
    if (role === "ADMIN") return "ADMIN";
    if (role === "MANAGER") return "MANAGER";
    return "MEMBER";
  };

  const getTitle = () => {
    if (role === "MANAGER") return "Manager Panel";
    if (role === "ADMIN" || role === "SUPER_ADMIN") return "Admin Panel";
    return "Bhagyamma Hub";
  };

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        bgcolor: "#FFFFFF",
        color: "#0F172A",
        borderBottom: "1px solid #E5E7EB",
        width: {
          xs: "100%",
          md: `calc(100% - ${drawerWidth}px)`,
        },
        ml: {
          xs: 0,
          md: `${drawerWidth}px`,
        },
        transition: "all 0.3s ease",
        boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
        zIndex: 1100,
      }}
    >
      <Toolbar
        sx={{
          minHeight: {
            xs: "58px !important",
            sm: "62px !important",
            md: "66px !important",
          },
          height: {
            xs: "58px",
            sm: "62px",
            md: "66px",
          },
          px: {
            xs: 1.25,
            sm: 2.5,
            md: 3,
          },
          display: "flex",
          justifyContent: "space-between",
          gap: 1,
        }}
      >
        {/* =================================================
            LEFT SECTION
        ================================================= */}

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            minWidth: 0,
          }}
        >
          {/* ENLARGED 46x46 TAP-FRIENDLY MENU BUTTON */}
          <Tooltip
            title={
              isMobile
                ? "Open menu"
                : collapsed
                  ? "Expand menu"
                  : "Collapse menu"
            }
          >
            <IconButton
              color="inherit"
              edge="start"
              aria-label={isMobile ? "Open menu" : "Toggle menu"}
              onClick={() => {
                if (isMobile) {
                  handleDrawerToggle();
                } else {
                  handleCollapse();
                }
              }}
              sx={{
                width: 46,
                height: 46,
                minWidth: 46,
                minHeight: 46,
                p: 1.25,
                ml: -0.75,
                mr: { xs: 0.5, sm: 1 },
                borderRadius: "10px",
                flexShrink: 0,
                touchAction: "manipulation",
                color: "#1B5E20",
                "&:hover": {
                  bgcolor: "rgba(27, 94, 32, 0.08)",
                },
                "&:active": {
                  bgcolor: "rgba(27, 94, 32, 0.16)",
                },
              }}
            >
              {isMobile || collapsed ? (
                <MenuRounded sx={{ fontSize: 26 }} />
              ) : (
                <MenuOpenRounded sx={{ fontSize: 26 }} />
              )}
            </IconButton>
          </Tooltip>

          {/* BRAND / TITLE */}
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: {
                  xs: "15.5px",
                  sm: "18px",
                  md: "20px",
                },
                fontWeight: 800,
                lineHeight: 1.15,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Bhagyamma Hub
            </Typography>

            <Typography
              sx={{
                fontSize: {
                  xs: "10.5px",
                  sm: "11.5px",
                  md: "12px",
                },
                color: "text.secondary",
                lineHeight: 1.2,
                whiteSpace: "nowrap",
              }}
            >
              {getTitle()}
            </Typography>
          </Box>
        </Box>

        {/* =================================================
            RIGHT SECTION
        ================================================= */}

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: {
              xs: 0.75,
              sm: 1.25,
              md: 1.5,
            },
            flexShrink: 0,
          }}
        >
          {/* HOME */}
          <Tooltip title="Main Home">
            <IconButton
              onClick={handleHome}
              sx={{
                color: "#475569",
                borderRadius: "8px",
                px: 1.25,
                display: {
                  xs: "none",
                  sm: "inline-flex",
                },
                "&:hover": {
                  bgcolor: "#F1F5F9",
                },
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 600 }}>Home</span>
            </IconButton>
          </Tooltip>

          {/* NOTIFICATIONS */}
          <Tooltip title="Notifications">
            <IconButton
              sx={{
                bgcolor: "#F5F7FA",
                color: "#475569",
                width: { xs: 38, sm: 40 },
                height: { xs: 38, sm: 40 },
                "&:hover": {
                  bgcolor: "#E8F5E9",
                },
              }}
            >
              <NotificationsNoneRounded fontSize="small" />
            </IconButton>
          </Tooltip>

          {/* USER PROFILE */}
          <Box
            onClick={handleProfile}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: { xs: 0.5, sm: 1 },
              cursor: "pointer",
              borderRadius: 2,
              px: { xs: 0.5, sm: 1 },
              py: 0.5,
              transition: "background-color 0.2s ease",
              "&:hover": {
                bgcolor: "#F1F5F9",
              },
            }}
          >
            <Avatar
              sx={{
                width: { xs: 35, sm: 38, md: 40 },
                height: { xs: 35, sm: 38, md: 40 },
                bgcolor:
                  role === "MANAGER" ? "#E8F5E9" : theme.palette.primary.main,
                color: role === "MANAGER" ? "#2E7D32" : "#FFFFFF",
                fontWeight: 800,
                fontSize: { xs: 14, sm: 15 },
              }}
            >
              {initial}
            </Avatar>

            <Box
              sx={{
                display: { xs: "none", sm: "flex" },
                flexDirection: "column",
                alignItems: "flex-start",
                minWidth: 0,
                maxWidth: { sm: 130, md: 180 },
              }}
            >
              <Typography
                fontWeight={700}
                fontSize={{ sm: 13, md: 14 }}
                noWrap
                sx={{ maxWidth: "100%", lineHeight: 1.2 }}
              >
                {name}
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontSize: { sm: 10, md: 11 }, lineHeight: 1.15 }}
              >
                {getRoleLabel()}
              </Typography>
            </Box>

            <AccountCircleRounded
              sx={{
                display: { xs: "none", md: "block" },
                color: "#64748B",
                fontSize: 20,
              }}
            />
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default TopNavbar;