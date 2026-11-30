import {
  AppBar,
  Badge,
  Box,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Menu,
  Notifications,
  ShoppingCart,
} from "@mui/icons-material";

import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

import logo from "../../../assets/images/logo.png";

import { useCart } from "../../../context/CartContext";
import axiosInstance from "../../../api/axios";

const MemberTopbar = ({ onMenuClick }) => {
  const navigate = useNavigate();

  const { cartCount } = useCart();

  const [unreadCount, setUnreadCount] = useState(0);

  const user = JSON.parse(
    localStorage.getItem("user") || sessionStorage.getItem("user") || "{}"
  );

  // =====================================================
  // CART
  // =====================================================

  const handleCartClick = () => {
    navigate("/member/cart");
  };

  // =====================================================
  // NOTIFICATIONS
  // =====================================================

  const handleNotificationClick = () => {
    navigate("/member/notifications");
  };

  // =====================================================
  // FETCH UNREAD NOTIFICATION COUNT
  // =====================================================

  useEffect(() => {
    let isMounted = true;

    const fetchUnreadCount = async () => {
      try {
        const response = await axiosInstance.get(
          "/notifications/unread-count"
        );

        if (isMounted && response.data?.success) {
          setUnreadCount(
            Number(response.data.unreadCount) || 0
          );
        }
      } catch (error) {
        if (isMounted) {
          console.error(
            "Failed to fetch notification count:",
            error.response?.data?.message || error.message
          );
        }
      }
    };

    fetchUnreadCount();

    const intervalId = setInterval(fetchUnreadCount, 30000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "#ffffff",
        color: "#333333",
        borderBottom: "1px solid #E5E7EB",
        borderRadius: 0,
        zIndex: (theme) => theme.zIndex.drawer + 1,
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
            sm: 2,
            md: 2.5,
          },
          gap: { xs: 0.75, sm: 1 },
          borderRadius: 0,
        }}
      >
        {/* ENLARGED 46x46 TAP-FRIENDLY MOBILE MENU BUTTON */}
        <IconButton
          edge="start"
          aria-label="Open menu"
          onClick={onMenuClick}
          sx={{
            display: {
              xs: "inline-flex",
              md: "none",
            },
            width: 46,
            height: 46,
            minWidth: 46,
            minHeight: 46,
            p: 1.25,
            ml: -0.75,
            mr: 0.25,
            color: "#2E7D32",
            borderRadius: "10px",
            flexShrink: 0,
            touchAction: "manipulation",
            "&:hover": {
              bgcolor: "rgba(46, 125, 50, 0.08)",
            },
            "&:active": {
              bgcolor: "rgba(46, 125, 50, 0.16)",
            },
          }}
        >
          <Menu sx={{ fontSize: 26 }} />
        </IconButton>

        {/* MEMBER LOGO */}
        <Box
          component="img"
          src={logo}
          alt="Bhagyamma Hub"
          onClick={() => navigate("/")}
          sx={{
            display: {
              xs: "block",
              md: "none",
            },
            width: 34,
            height: 34,
            objectFit: "contain",
            flexShrink: 0,
            cursor: "pointer",
            borderRadius: 0,
          }}
        />

        {/* WELCOME SECTION */}
        <Box
          sx={{
            flexGrow: 1,
            minWidth: 0,
          }}
        >
          <Typography
            variant="h6"
            fontWeight="bold"
            sx={{
              fontSize: {
                xs: "0.95rem",
                sm: "1.15rem",
                md: "1.25rem",
              },
              lineHeight: 1.25,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            Welcome Back, {user?.name || "Member"}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              display: {
                xs: "none",
                sm: "block",
              },
              fontSize: {
                sm: "0.8rem",
                md: "0.85rem",
              },
              mt: 0.2,
            }}
          >
            Member ID : {user?.userId || "-"}
          </Typography>
        </Box>

        {/* CART */}
        <Tooltip title="My Cart">
          <IconButton
            onClick={handleCartClick}
            aria-label="My Cart"
            sx={{
              color: "#2E7D32",
              width: { xs: 42, sm: 44 },
              height: { xs: 42, sm: 44 },
              borderRadius: "10px",
              flexShrink: 0,
              "&:hover": {
                bgcolor: "#E8F5E9",
              },
            }}
          >
            <Badge
              badgeContent={cartCount || 0}
              color="error"
              max={99}
              showZero={false}
            >
              <ShoppingCart sx={{ fontSize: { xs: 24, sm: 26 } }} />
            </Badge>
          </IconButton>
        </Tooltip>

        {/* NOTIFICATIONS */}
        <Tooltip title="Notifications">
          <IconButton
            onClick={handleNotificationClick}
            aria-label="Notifications"
            sx={{
              color: "#666",
              width: { xs: 42, sm: 44 },
              height: { xs: 42, sm: 44 },
              borderRadius: "10px",
              flexShrink: 0,
              "&:hover": {
                bgcolor: "#F5F5F5",
              },
            }}
          >
            <Badge
              badgeContent={unreadCount}
              color="error"
              max={99}
              showZero={false}
            >
              <Notifications sx={{ fontSize: { xs: 23, sm: 25 } }} />
            </Badge>
          </IconButton>
        </Tooltip>
      </Toolbar>
    </AppBar>
  );
};

export default MemberTopbar;