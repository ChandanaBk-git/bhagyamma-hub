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

const Sidebar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.dispatchEvent(new Event("auth-logout"));
    navigate("/login");
  };

  return (
    <Box
      sx={{
        width: { xs: "100%", md: 260 },
        minHeight: "100vh",
        bgcolor: "#1B5E20",
        color: "#FFFFFF",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <Box>
        <Box sx={{ p: 2.5 }}>
          <Typography variant="h6" fontWeight={800}>
            Bhagyamma Hub
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>
            Manager Panel
          </Typography>
        </Box>

        <Divider sx={{ borderColor: "rgba(255,255,255,0.15)" }} />

        <List sx={{ px: 1, py: 1.5 }}>
          {menuItems.map((item) => (
            <ListItemButton
              key={item.path}
              component={NavLink}
              to={item.path}
              sx={{
                borderRadius: 1.5,
                mb: 0.5,
                color: "#FFFFFF",
                "&.active": {
                  bgcolor: "rgba(255,255,255,0.18)",
                  fontWeight: 700,
                },
                "&:hover": {
                  bgcolor: "rgba(255,255,255,0.12)",
                },
              }}
            >
              <ListItemIcon sx={{ color: "#FFFFFF", minWidth: 38 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.title} />
            </ListItemButton>
          ))}
        </List>
      </Box>

      <Box sx={{ p: 1.5 }}>
        <Divider sx={{ borderColor: "rgba(255,255,255,0.15)", mb: 1 }} />
        <ListItemButton
          onClick={handleLogout}
          sx={{
            borderRadius: 1.5,
            color: "#FFCDD2",
            "&:hover": { bgcolor: "rgba(255,255,255,0.1)" },
          }}
        >
          <ListItemIcon sx={{ color: "#FFCDD2", minWidth: 38 }}>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText primary="Logout" />
        </ListItemButton>
      </Box>
    </Box>
  );
};

export default Sidebar;