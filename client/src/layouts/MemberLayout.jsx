import { useState } from "react";
import { Box } from "@mui/material";
import { Outlet } from "react-router-dom";

import MemberSidebar from "../components/members/layout/MemberSidebar";
import MemberTopbar from "../components/members/layout/MemberTopbar";
import BackButton from "../components/common/BackButton";

const DRAWER_WIDTH = 280;

const MemberLayout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  const handleDrawerClose = () => {
    setMobileOpen(false);
  };

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        width: "100%",
        maxWidth: "100%",
        overflowX: "hidden",
        bgcolor: "#F5F7FA",
      }}
    >
      <MemberSidebar
        mobileOpen={mobileOpen}
        onClose={handleDrawerClose}
      />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: {
            xs: "100%",
            md: `calc(100% - ${DRAWER_WIDTH}px)`,
          },
          maxWidth: "100%",
          overflowX: "hidden",
          borderRadius: 0,
        }}
      >
        <MemberTopbar onMenuClick={handleDrawerToggle} />

        <Box
          sx={{
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            overflowX: "hidden",
            px: { xs: 0, sm: 1, md: 2, lg: 3 },
            py: { xs: 0.5, sm: 1, md: 1.5 },
            borderRadius: 0,
          }}
        >
          <BackButton sx={{ px: { xs: 1.25, sm: 0 } }} />
          {children || <Outlet />}
        </Box>
      </Box>
    </Box>
  );
};

export default MemberLayout;