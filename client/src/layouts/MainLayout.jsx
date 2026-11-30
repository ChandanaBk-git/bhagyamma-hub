import { Box } from "@mui/material";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import BackButton from "../components/common/BackButton";
import ManagerLayout from "./ManagerLayout";
import useAuth from "../hooks/useAuth";

const MainLayout = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();

  const role = String(user?.role || "").toUpperCase();

  if (pathname === "/" && role === "MANAGER") {
    return <ManagerLayout />;
  }

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        width: "100%",
      }}
    >
      <Navbar />
      <Box component="main" sx={{ flexGrow: 1, width: "100%" }}>
        <BackButton />
        <Outlet />
      </Box>
      <Footer />
    </Box>
  );
};

export default MainLayout;