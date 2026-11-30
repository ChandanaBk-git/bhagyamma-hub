import { useNavigate, NavLink } from "react-router-dom";

import {
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";

import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import GroupRoundedIcon from "@mui/icons-material/GroupRounded";
import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import GavelRoundedIcon from "@mui/icons-material/GavelRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

const getStoredAdmin = () => {
  try {
    const raw =
      localStorage.getItem("user") || sessionStorage.getItem("user");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const Sidebar = ({
  drawerWidth = 260,
  mobileOpen,
  handleDrawerToggle,
  collapsed,
}) => {
  const navigate = useNavigate();
  const adminUser = getStoredAdmin();

  const menuItems = [
    {
      text: "Dashboard",
      icon: <DashboardRoundedIcon />,
      path: "/admin/dashboard",
    },
    {
      text: "Products",
      icon: <Inventory2RoundedIcon />,
      path: "/admin/products",
    },
    {
      text: "Categories",
      icon: <CategoryRoundedIcon />,
      path: "/admin/categories",
    },
    {
      text: "Members",
      icon: <GroupRoundedIcon />,
      path: "/admin/members",
    },
    {
      text: "Orders",
      icon: <ReceiptLongRoundedIcon />,
      path: "/admin/orders",
    },
    {
      text: "Referral Tree",
      icon: <AccountTreeRoundedIcon />,
      path: "/admin/referral-tree",
    },
    {
      text: "Finance Audit Logs",
      icon: <ReceiptLongRoundedIcon />,
      path: "/admin/finance/audit-logs",
    },
    {
      text: "Policy Management",
      icon: <GavelRoundedIcon />,
      path: "/admin/policies",
    },
    {
      text: "Packaging Team",
      icon: <LocalShippingRoundedIcon />,
      path: "/admin/packaging-staff",
    },
  ];

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.dispatchEvent(new Event("auth-logout"));
    navigate("/login", { replace: true });
  };

  const renderDrawerContent = (isCompact = false) => (
    <Box
      sx={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* HEADER */}
      <Toolbar
        sx={{
          position: "relative",
          minHeight: { xs: 92, sm: 102, md: 110 },
          px: isCompact ? 1 : { xs: 0.8, sm: 1.25, md: 2 },
          pr: { xs: 3.5, md: isCompact ? 1 : 2 },
          py: 1.25,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          textAlign: "center",
          flexShrink: 0,
        }}
      >
        {mobileOpen && !isCompact && (
          <IconButton
            onClick={handleDrawerToggle}
            aria-label="Close sidebar"
            size="small"
            sx={{
              display: { xs: "inline-flex", md: "none" },
              position: "absolute",
              top: 6,
              right: 4,
              width: 28,
              height: 28,
              color: "#FFFFFF",
              bgcolor: "rgba(255,255,255,0.12)",
              "&:hover": { bgcolor: "rgba(255,255,255,0.22)" },
            }}
          >
            <CloseRoundedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        )}

        <Avatar
          sx={{
            bgcolor: "#fff",
            color: "#2E7D32",
            width: isCompact ? 42 : { xs: 36, sm: 44, md: 60 },
            height: isCompact ? 42 : { xs: 36, sm: 44, md: 60 },
            transition: "all 0.25s ease",
          }}
        >
          <AdminPanelSettingsRoundedIcon
            sx={{ fontSize: isCompact ? 24 : { xs: 20, sm: 24, md: 32 } }}
          />
        </Avatar>

        {!isCompact && (
          <>
            <Typography
              fontWeight="bold"
              sx={{
                mt: 0.6,
                width: "100%",
                fontSize: { xs: "12px", sm: "14px", md: "20px" },
                lineHeight: 1.2,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Bhagyamma Hub
            </Typography>

            <Typography
              variant="caption"
              sx={{
                opacity: 0.85,
                fontSize: { xs: "9px", sm: "10px", md: "12px" },
                whiteSpace: "nowrap",
              }}
            >
              Admin Panel
            </Typography>
          </>
        )}
      </Toolbar>

      <Divider sx={{ bgcolor: "rgba(255,255,255,0.16)", flexShrink: 0 }} />

      {/* SCROLLABLE MENU */}
      <List
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          py: { xs: 1, md: 1.75 },
          px: isCompact ? 1 : { xs: 0.6, sm: 1, md: 1.75 },
          "&::-webkit-scrollbar": { width: "3px" },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "rgba(255,255,255,0.25)",
            borderRadius: "8px",
          },
        }}
      >
        {menuItems.map((item) => {
          const button = (
            <ListItemButton
              key={item.text}
              component={NavLink}
              to={item.path}
              onClick={() => {
                if (mobileOpen) {
                  handleDrawerToggle();
                }
              }}
              sx={{
                minHeight: { xs: 38, sm: 42, md: 45 },
                mb: { xs: 0.4, md: 0.75 },
                px: isCompact ? 1 : { xs: 0.7, sm: 1, md: 1.75 },
                py: { xs: 0.5, md: 1.1 },
                borderRadius: 2,
                transition: "all 0.2s ease",
                justifyContent: isCompact ? "center" : "flex-start",
                overflow: "hidden",

                "& .MuiListItemIcon-root": {
                  color: "#fff",
                  minWidth: isCompact ? 0 : { xs: 24, sm: 28, md: 36 },
                  mr: isCompact ? 0 : { xs: 0.4, sm: 0.6, md: 1 },
                  justifyContent: "center",
                  "& svg": {
                    fontSize: { xs: 17, sm: 19, md: 22 },
                  },
                },

                "&.active": {
                  bgcolor: "#fff",
                  color: "#2E7D32",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.16)",
                  "& .MuiListItemIcon-root": {
                    color: "#2E7D32",
                  },
                },

                "&:hover": {
                  bgcolor: "rgba(255,255,255,0.15)",
                  transform: isCompact ? "none" : { md: "translateX(4px)" },
                },

                "&.active:hover": {
                  bgcolor: "#fff",
                },
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>

              {!isCompact && (
                <ListItemText
                  primary={item.text}
                  sx={{ minWidth: 0, m: 0 }}
                  primaryTypographyProps={{
                    fontWeight: 600,
                    fontSize: { xs: "11px", sm: "12px", md: "14.5px" },
                    lineHeight: 1.2,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                />
              )}
            </ListItemButton>
          );

          return isCompact ? (
            <Tooltip key={item.text} title={item.text} placement="right">
              {button}
            </Tooltip>
          ) : (
            button
          );
        })}
      </List>

      {/* BOTTOM SECTION */}
      <Box
        sx={{
          p: isCompact ? 1 : { xs: 0.6, sm: 1, md: 2 },
          flexShrink: 0,
        }}
      >
        <Divider sx={{ bgcolor: "rgba(255,255,255,0.16)", mb: { xs: 0.8, md: 1.5 } }} />

        {!isCompact && (
          <Box
            onClick={() => {
              navigate("/admin/profile");
              if (mobileOpen) handleDrawerToggle();
            }}
            sx={{
              display: "flex",
              alignItems: "center",
              mb: { xs: 0.8, md: 1.5 },
              p: { xs: 0.4, md: 0.75 },
              borderRadius: 2,
              cursor: "pointer",
              overflow: "hidden",
              "&:hover": { bgcolor: "rgba(255,255,255,0.1)" },
            }}
          >
            <Avatar
              sx={{
                bgcolor: "#fff",
                color: "#2E7D32",
                width: { xs: 28, sm: 32, md: 38 },
                height: { xs: 28, sm: 32, md: 38 },
                mr: { xs: 0.6, sm: 0.9, md: 1.25 },
                fontWeight: 800,
                fontSize: { xs: "12px", md: "15px" },
                flexShrink: 0,
              }}
            >
              {String(adminUser?.name || "A").charAt(0).toUpperCase()}
            </Avatar>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                fontWeight="bold"
                sx={{
                  fontSize: { xs: "11px", sm: "12px", md: "14px" },
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {adminUser?.name || "Super Admin"}
              </Typography>

              <Typography
                variant="caption"
                sx={{
                  color: "rgba(255,255,255,0.75)",
                  display: "block",
                  fontSize: { xs: "9px", md: "11px" },
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Bhagyamma Hub
              </Typography>
            </Box>
          </Box>
        )}

        <ListItemButton
          onClick={handleLogout}
          sx={{
            minHeight: { xs: 38, md: 44 },
            borderRadius: 2,
            py: { xs: 0.5, md: 1.15 },
            px: isCompact ? 1 : { xs: 0.7, sm: 1, md: 1.75 },
            justifyContent: isCompact ? "center" : "flex-start",
            bgcolor: "#d32f2f",
            transition: "all 0.2s ease",
            "&:hover": {
              bgcolor: "#b71c1c",
            },
          }}
        >
          <ListItemIcon
            sx={{
              color: "#fff",
              minWidth: isCompact ? 0 : { xs: 24, sm: 28, md: 36 },
              mr: isCompact ? 0 : { xs: 0.4, sm: 0.6, md: 1 },
              justifyContent: "center",
              "& svg": { fontSize: { xs: 17, md: 20 } },
            }}
          >
            <LogoutRoundedIcon />
          </ListItemIcon>

          {!isCompact && (
            <ListItemText
              primary="Logout"
              primaryTypographyProps={{
                fontWeight: 600,
                fontSize: { xs: "11px", sm: "12px", md: "14px" },
                noWrap: true,
              }}
            />
          )}
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <>
      {/* MOBILE / TABLET DRAWER = 40% OF PAGE WIDTH (< 900px) */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: "40vw",
            minWidth: "40vw",
            maxWidth: "40vw",
            background: "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)",
            color: "#fff",
            border: "none",
            boxSizing: "border-box",
            overflowX: "hidden",
          },
        }}
      >
        {renderDrawerContent(false)}
      </Drawer>

      {/* DESKTOP DRAWER (>= 900px) */}
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: "none", md: "block" },
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            transition: "width 0.3s ease",
            overflowX: "hidden",
            background: "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)",
            color: "#fff",
            border: "none",
            boxSizing: "border-box",
          },
        }}
      >
        {renderDrawerContent(Boolean(collapsed))}
      </Drawer>
    </>
  );
};

export default Sidebar;