import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem("user") || sessionStorage.getItem("user");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const ManagerNavbar = ({ onMenuClick }) => {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const user = getStoredUser();

  const name = user?.name || user?.fullName || "Manager";
  const initial = name.charAt(0).toUpperCase();
  const menuOpen = Boolean(anchorEl);

  const handleOpenProfileMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseProfileMenu = () => {
    setAnchorEl(null);
  };

  const handleGoToProfile = () => {
    handleCloseProfileMenu();
    navigate("/manager/profile");
  };

  const handleLogout = () => {
    handleCloseProfileMenu();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.dispatchEvent(new Event("auth-logout"));
    navigate("/login", { replace: true });
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "#FFFFFF",
        color: "#0F172A",
        borderBottom: "1px solid #E2E8F0",
      }}
    >
      <Toolbar
        sx={{
          minHeight: { xs: "54px !important", md: "60px !important" },
          px: { xs: 1.25, sm: 2.5 },
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        {/* LEFT: MOBILE MENU TRIGGER + TITLE */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <IconButton
            onClick={onMenuClick}
            aria-label="Open menu"
            sx={{
              display: { xs: "inline-flex", md: "none" },
              width: 42,
              height: 42,
              color: "#0F172A",
            }}
          >
            <MenuRoundedIcon />
          </IconButton>

          <Box>
            <Typography
              sx={{
                fontSize: { xs: "15px", md: "17px" },
                fontWeight: 800,
                lineHeight: 1.2,
              }}
            >
              Bhagyamma Hub
            </Typography>
            <Typography
              sx={{
                fontSize: "11px",
                color: "text.secondary",
                lineHeight: 1.1,
              }}
            >
              Manager Panel
            </Typography>
          </Box>
        </Box>

        {/* RIGHT: NOTIFICATIONS + PROFILE DROPDOWN */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Tooltip title="Notifications">
            <IconButton
              onClick={() => navigate("/manager/notifications")}
              sx={{
                bgcolor: "#F1F5F9",
                width: 36,
                height: 36,
                color: "#334155",
              }}
            >
              <NotificationsNoneRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Box
            onClick={handleOpenProfileMenu}
            role="button"
            tabIndex={0}
            aria-controls={menuOpen ? "manager-profile-menu" : undefined}
            aria-haspopup="true"
            aria-expanded={menuOpen ? "true" : undefined}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              cursor: "pointer",
              px: 1,
              py: 0.5,
              borderRadius: 2,
              border: "1px solid #E2E8F0",
              "&:hover": { bgcolor: "#F8FAFC" },
            }}
          >
            <Avatar
              sx={{
                width: 30,
                height: 30,
                bgcolor: "#1B5E20",
                color: "#FFFFFF",
                fontSize: "13px",
                fontWeight: 700,
              }}
            >
              {initial}
            </Avatar>

            <Box sx={{ display: { xs: "none", sm: "block" } }}>
              <Typography sx={{ fontSize: "12.5px", fontWeight: 700, lineHeight: 1.15 }}>
                {name}
              </Typography>
              <Typography sx={{ fontSize: "10px", color: "text.secondary", lineHeight: 1.1 }}>
                MANAGER
              </Typography>
            </Box>
          </Box>

          <Menu
            id="manager-profile-menu"
            anchorEl={anchorEl}
            open={menuOpen}
            onClose={handleCloseProfileMenu}
            transformOrigin={{ horizontal: "right", vertical: "top" }}
            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            slotProps={{
              paper: {
                sx: {
                  mt: 1,
                  minWidth: 185,
                  borderRadius: 2,
                  border: "1px solid #E2E8F0",
                  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
                },
              },
            }}
          >
            <Box sx={{ px: 2, py: 1 }}>
              <Typography sx={{ fontSize: "13px", fontWeight: 700 }} noWrap>
                {name}
              </Typography>
              <Typography sx={{ fontSize: "11px", color: "text.secondary" }} noWrap>
                {user?.email || "Manager Account"}
              </Typography>
            </Box>

            <Divider />

            <MenuItem onClick={handleGoToProfile} sx={{ fontSize: "13px", py: 1 }}>
              <ListItemIcon>
                <PersonOutlineRoundedIcon fontSize="small" />
              </ListItemIcon>
              My Profile
            </MenuItem>

            <MenuItem
              onClick={handleLogout}
              sx={{ fontSize: "13px", py: 1, color: "#DC2626", fontWeight: 600 }}
            >
              <ListItemIcon sx={{ color: "#DC2626" }}>
                <LogoutRoundedIcon fontSize="small" />
              </ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default ManagerNavbar;