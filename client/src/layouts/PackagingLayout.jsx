import React from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
} from "@mui/material";

import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import AccountCircleRoundedIcon from "@mui/icons-material/AccountCircleRounded";

import { Outlet, useLocation, useNavigate } from "react-router-dom";
import BackButton from "../components/common/BackButton";

const DRAWER_WIDTH = 240;

const getStoredPackagingUser = () => {
  try {
    const raw =
      localStorage.getItem("packagingUser") ||
      sessionStorage.getItem("packagingUser") ||
      localStorage.getItem("user") ||
      sessionStorage.getItem("user");

    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const PackagingLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [user] = React.useState(() => getStoredPackagingUser());

  const menuItems = [
    {
      label: "Dashboard",
      path: "/packaging/dashboard",
      icon: <DashboardRoundedIcon sx={{ fontSize: 20 }} />,
    },
    {
      label: "Orders",
      path: "/packaging/orders",
      icon: <Inventory2RoundedIcon sx={{ fontSize: 20 }} />,
    },
    {
      label: "Profile",
      path: "/packaging/profile",
      icon: <PersonRoundedIcon sx={{ fontSize: 20 }} />,
    },
  ];

  const handleDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  const handleNavigation = (path) => {
    navigate(path);
    setMobileOpen(false);
  };

  const handleProfileMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleOpenProfile = () => {
    setAnchorEl(null);
    navigate("/packaging/profile");
  };

  const handleLogout = () => {
    localStorage.removeItem("packagingToken");
    localStorage.removeItem("packagingUser");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("packagingToken");
    sessionStorage.removeItem("packagingUser");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.dispatchEvent(new Event("auth-logout"));
    setAnchorEl(null);

    navigate("/login", { replace: true });
  };

  const isActive = (path) => {
    if (path === "/packaging/dashboard") {
      return (
        location.pathname === "/packaging" ||
        location.pathname === "/packaging/dashboard"
      );
    }

    return location.pathname.startsWith(path);
  };

  const drawerContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#FFFFFF",
      }}
    >
      <Box
        sx={{
          height: 64,
          display: "flex",
          alignItems: "center",
          px: 2,
          borderBottom: "1px solid #E2E8F0",
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1.75,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, #6A1B9A, #8E24AA)",
            color: "#FFFFFF",
            fontWeight: 800,
            fontSize: 15,
            flexShrink: 0,
          }}
        >
          BH
        </Box>

        <Box sx={{ ml: 1.25, minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: "14px",
              fontWeight: 800,
              lineHeight: 1.15,
              color: "#0F172A",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            Bhagyamma Hub
          </Typography>

          <Typography
            sx={{
              display: "block",
              fontSize: "11px",
              color: "#64748B",
              fontWeight: 600,
            }}
          >
            Packaging Team
          </Typography>
        </Box>
      </Box>

      <Box sx={{ px: 1.25, pt: 1.75 }}>
        <Typography
          sx={{
            px: 1.25,
            fontSize: "10px",
            color: "#94A3B8",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: 0.7,
          }}
        >
          Menu
        </Typography>

        <List sx={{ mt: 0.75 }} disablePadding>
          {menuItems.map((item) => {
            const active = isActive(item.path);

            return (
              <ListItemButton
                key={item.path}
                onClick={() => handleNavigation(item.path)}
                sx={{
                  minHeight: 42,
                  mb: 0.5,
                  px: 1.25,
                  borderRadius: 2,
                  color: active ? "#6A1B9A" : "#475569",
                  backgroundColor: active
                    ? "rgba(106, 27, 154, 0.09)"
                    : "transparent",
                  "&:hover": {
                    backgroundColor: "rgba(106, 27, 154, 0.06)",
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 34,
                    color: active ? "#6A1B9A" : "#64748B",
                  }}
                >
                  {item.icon}
                </ListItemIcon>

                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: "13px",
                    fontWeight: active ? 700 : 600,
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      <Box sx={{ flexGrow: 1 }} />

      <Divider sx={{ borderColor: "#E2E8F0" }} />

      <Box
        onClick={() => handleNavigation("/packaging/profile")}
        sx={{
          p: 1.5,
          display: "flex",
          alignItems: "center",
          cursor: "pointer",
          "&:hover": { bgcolor: "#F8FAFC" },
        }}
      >
        <Avatar
          sx={{
            width: 34,
            height: 34,
            backgroundColor: "#6A1B9A",
            fontSize: "13px",
            fontWeight: 700,
          }}
        >
          {String(user?.name || "P").charAt(0).toUpperCase()}
        </Avatar>

        <Box sx={{ ml: 1.1, minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: "12.5px",
              fontWeight: 700,
              color: "#0F172A",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {user?.name || "Packaging Staff"}
          </Typography>

          <Typography
            sx={{
              display: "block",
              fontSize: "10.5px",
              color: "#64748B",
            }}
          >
            {user?.loginId || "PACKAGING"}
          </Typography>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        width: "100%",
        maxWidth: "100%",
        overflowX: "hidden",
        backgroundColor: "#F8FAFC",
      }}
    >
      <Box
        component="nav"
        sx={{
          width: { xs: 0, md: DRAWER_WIDTH },
          flexShrink: 0,
        }}
      >
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              boxSizing: "border-box",
              borderRight: "1px solid #E2E8F0",
            },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            boxSizing: "border-box",
          },
        }}
      >
        {drawerContent}
      </Drawer>

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: "100%",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            backgroundColor: "#FFFFFF",
            color: "#0F172A",
            borderBottom: "1px solid #E2E8F0",
          }}
        >
          <Toolbar
            sx={{
              minHeight: { xs: "58px !important", sm: "64px !important" },
              px: { xs: 1.25, sm: 2.5 },
            }}
          >
            <IconButton
              onClick={handleDrawerToggle}
              sx={{
                display: { xs: "inline-flex", md: "none" },
                mr: 0.75,
                p: 0.75,
              }}
            >
              <MenuRoundedIcon sx={{ fontSize: 22 }} />
            </IconButton>

            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: { xs: "15px", sm: "18px" },
                  fontWeight: 800,
                  color: "#0F172A",
                  lineHeight: 1.15,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Packaging Team
              </Typography>

              <Typography
                sx={{
                  display: "block",
                  fontSize: { xs: "10.5px", sm: "12px" },
                  color: "#64748B",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Manage and prepare customer orders
              </Typography>
            </Box>

            <IconButton onClick={handleProfileMenu} sx={{ ml: 0.5, p: 0.5 }}>
              <Avatar
                sx={{
                  width: { xs: 34, sm: 38 },
                  height: { xs: 34, sm: 38 },
                  backgroundColor: "#6A1B9A",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                {String(user?.name || "P").charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleProfileMenuClose}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              <MenuItem onClick={handleOpenProfile} sx={{ fontSize: "13px" }}>
                <AccountCircleRoundedIcon sx={{ mr: 1, fontSize: 18 }} />
                {user?.name || "Profile"}
              </MenuItem>

              <Divider />

              <MenuItem onClick={handleLogout} sx={{ fontSize: "13px", color: "#DC2626" }}>
                <LogoutRoundedIcon sx={{ mr: 1, fontSize: 18 }} />
                Logout
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            px: { xs: 1.25, sm: 2.5, md: 3 },
            py: { xs: 1.5, sm: 2.5 },
          }}
        >
          <BackButton sx={{ px: 0, pt: 0, mb: 1 }} />
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};

export default PackagingLayout;