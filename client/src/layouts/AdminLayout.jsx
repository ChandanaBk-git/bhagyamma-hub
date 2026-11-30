import { useState } from "react";
import { Outlet } from "react-router-dom";

import {
  Box,
  CssBaseline,
  Toolbar,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import Sidebar from "../components/sidebar/Sidebar";
import TopNavbar from "../components/navbar/TopNavbar";
import BackButton from "../components/common/BackButton";

const drawerWidth = 260;
const collapsedDrawerWidth = 80;

const AdminLayout = () => {
  const theme = useTheme();

  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  const handleCollapse = () => {
    setCollapsed((prev) => !prev);
  };

  const currentDrawerWidth = collapsed ? collapsedDrawerWidth : drawerWidth;

  return (
    <>
      <CssBaseline />

      <Box
        sx={{
          display: "flex",
          width: "100%",
          maxWidth: "100%",
          minHeight: "100vh",
          bgcolor: "#F5F7FA",
          overflowX: "hidden",
          boxSizing: "border-box",
        }}
      >
        <Sidebar
          drawerWidth={currentDrawerWidth}
          mobileOpen={mobileOpen}
          handleDrawerToggle={handleDrawerToggle}
          collapsed={collapsed}
        />

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: {
              xs: "100%",
              md: `calc(100% - ${currentDrawerWidth}px)`,
            },
            maxWidth: {
              xs: "100%",
              md: `calc(100% - ${currentDrawerWidth}px)`,
            },
            minWidth: 0,
            ml: {
              xs: 0,
              md: `${currentDrawerWidth}px`,
            },
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            boxSizing: "border-box",
            overflowX: "hidden",
            transition: "margin-left 0.3s ease, width 0.3s ease",
          }}
        >
          <TopNavbar
            drawerWidth={currentDrawerWidth}
            collapsed={collapsed}
            handleCollapse={handleCollapse}
            handleDrawerToggle={handleDrawerToggle}
            isMobile={isMobile}
          />

          {/* CLEARANCE BELOW FIXED TOP NAVBAR ON ALL SCREENS */}
<Toolbar
  sx={{
    display: "block",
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
  }}
/>

          <Box
            sx={{
              flexGrow: 1,
              width: "100%",
              maxWidth: "100%",
              minWidth: 0,
              p: 0,
              m: 0,
              bgcolor: "#F5F7FA",
              overflowY: "auto",
              overflowX: "hidden",
              boxSizing: "border-box",
              pt: { xs: "8px", sm: "10px", md: "12px" },
            }}
          >
            <BackButton sx={{ px: { xs: 1.25, sm: 2, md: 3 } }} />
            <Outlet />
          </Box>
        </Box>
      </Box>
    </>
  );
};

export default AdminLayout;