import { NavLink, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
} from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import StorefrontIcon from "@mui/icons-material/Storefront";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import HomeIcon from "@mui/icons-material/Home";
import StarsIcon from "@mui/icons-material/Stars";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";

const menuItems = [
  { title: "Dashboard", icon: <DashboardIcon />, path: "/manager/dashboard" },
  { title: "Home", icon: <HomeIcon />, path: "/" },
  { title: "Members", icon: <PeopleIcon />, path: "/manager/members" },
  { title: "Orders", icon: <ShoppingBagIcon />, path: "/manager/orders" },
  { title: "Wholesale", icon: <StorefrontIcon />, path: "/manager/wholesale" },
  { title: "Packaging Teams", icon: <LocalShippingIcon />, path: "/manager/packaging-teams" },
  { title: "Wallet", icon: <AccountBalanceWalletIcon />, path: "/manager/wallet" },
  { title: "Commission", icon: <AccountBalanceWalletIcon />, path: "/manager/commissions" },
  { title: "Selling Points", icon: <StarsIcon />, path: "/manager/selling-points" },
  { title: "Products", icon: <Inventory2Icon />, path: "/manager/products" },
  { title: "Referral Tree", icon: <AccountTreeIcon />, path: "/manager/referral-tree" },
  { title: "Profile", icon: <PersonIcon />, path: "/manager/profile" },
  { title: "Finance", icon: <AccountBalanceIcon />, path: "/manager/finance" },
];

const Sidebar = ({ onNavigate }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.dispatchEvent(new Event("auth-logout"));
    navigate("/login", { replace: true });
  };

  return (
    <Box
      sx={{
        width: { xs: "100%", md: 240 },
        maxWidth: "100%",
        height: "100dvh",
        maxHeight: "100dvh",
        bgcolor: "#0F172A",
        color: "#FFFFFF",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxSizing: "border-box",
        flexShrink: 0,
      }}
    >
      {/* BRAND HEADER */}
      <Box
        sx={{
          minHeight: { xs: 68, md: 78 },
          width: "100%",
          px: { xs: 1, md: 2 },
          pr: { xs: 4.5, md: 2 },
          py: { xs: 1.25, md: 1.75 },
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: { xs: "flex-start", md: "center" },
          textAlign: { xs: "left", md: "center" },
          boxSizing: "border-box",
          flexShrink: 0,
        }}
      >
        <Typography
          sx={{
            width: "100%",
            fontSize: { xs: "12.5px", sm: "14px", md: "17px" },
            lineHeight: 1.2,
            fontWeight: 800,
            color: "#FFFFFF",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          Bhagyamma Hub
        </Typography>

        <Typography
          sx={{
            mt: 0.25,
            fontSize: { xs: "9.5px", sm: "10.5px", md: "11.5px" },
            lineHeight: 1.2,
            color: "rgba(255,255,255,0.68)",
            whiteSpace: "nowrap",
          }}
        >
          Manager Panel
        </Typography>
      </Box>

      <Divider sx={{ borderColor: "#334155", flexShrink: 0 }} />

      {/* SCROLLABLE NAVIGATION */}
      <List
        disablePadding
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          px: { xs: 0.6, md: 1 },
          py: { xs: 0.75, md: 1 },
          "&::-webkit-scrollbar": { width: 3 },
          "&::-webkit-scrollbar-thumb": { bgcolor: "#334155", borderRadius: 3 },
          "&::-webkit-scrollbar-track": { bgcolor: "transparent" },
        }}
      >
        {menuItems.map((item) => (
          <ListItemButton
            key={item.path}
            component={NavLink}
            to={item.path}
            end={item.path === "/"}
            onClick={() => {
              if (onNavigate) onNavigate();
            }}
            sx={{
              width: "100%",
              minWidth: 0,
              minHeight: { xs: 35, md: 38 },
              mb: 0.35,
              px: { xs: 0.75, md: 1.25 },
              py: 0.35,
              borderRadius: 1.5,
              color: "#E2E8F0",
              boxSizing: "border-box",
              overflow: "hidden",
              transition: "background-color 0.2s ease",
              "&.active": {
                bgcolor: "#2563EB",
                color: "#FFFFFF",
              },
              "&:hover": {
                bgcolor: "rgba(37,99,235,0.65)",
                color: "#FFFFFF",
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: { xs: 24, md: 32 },
                width: { xs: 24, md: 32 },
                mr: { xs: 0.5, md: 0.75 },
                color: "inherit",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                "& svg": { fontSize: { xs: 16.5, md: 18.5 } },
              }}
            >
              {item.icon}
            </ListItemIcon>

            <ListItemText
              primary={item.title}
              sx={{ minWidth: 0, m: 0, overflow: "hidden" }}
              primaryTypographyProps={{
                fontSize: { xs: "10.5px", sm: "11.5px", md: "13px" },
                fontWeight: 500,
                lineHeight: 1.2,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            />
          </ListItemButton>
        ))}
      </List>

      {/* PINNED LOGOUT FOOTER */}
      <Box
        sx={{
          p: { xs: 0.75, md: 1 },
          borderTop: "1px solid #334155",
          bgcolor: "#0F172A",
          flexShrink: 0,
        }}
      >
        <ListItemButton
          onClick={handleLogout}
          sx={{
            width: "100%",
            minWidth: 0,
            minHeight: { xs: 36, md: 40 },
            px: { xs: 0.75, md: 1.25 },
            py: 0.4,
            borderRadius: 1.5,
            bgcolor: "#DC2626",
            color: "#FFFFFF",
            overflow: "hidden",
            boxSizing: "border-box",
            "&:hover": { bgcolor: "#B91C1C" },
          }}
        >
          <ListItemIcon
            sx={{
              minWidth: { xs: 24, md: 32 },
              width: { xs: 24, md: 32 },
              mr: { xs: 0.5, md: 0.75 },
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              "& svg": { fontSize: { xs: 16.5, md: 18.5 } },
            }}
          >
            <LogoutIcon />
          </ListItemIcon>

          <ListItemText
            primary="Logout"
            sx={{ minWidth: 0, m: 0, overflow: "hidden" }}
            primaryTypographyProps={{
              fontSize: { xs: "11px", sm: "11.5px", md: "13px" },
              fontWeight: 700,
              color: "#FFFFFF",
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          />
        </ListItemButton>
      </Box>
    </Box>
  );
};

export default Sidebar;