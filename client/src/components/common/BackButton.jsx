import { Box, Button } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { useLocation, useNavigate } from "react-router-dom";

const BackButton = ({ fallbackPath, sx = {} }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Hide on Home page and main dashboard landing pages
  const hiddenPaths = [
    "/",
    "/admin",
    "/admin/dashboard",
    "/manager",
    "/manager/dashboard",
    "/member",
    "/member/dashboard",
    "/packaging",
    "/packaging/dashboard",
    "/wholesaler/dashboard",
  ];

  if (hiddenPaths.includes(location.pathname)) {
    return null;
  }

  const getDefaultFallback = () => {
    if (fallbackPath) return fallbackPath;
    if (location.pathname.startsWith("/admin")) return "/admin/dashboard";
    if (location.pathname.startsWith("/manager")) return "/manager/dashboard";
    if (location.pathname.startsWith("/member")) return "/member/dashboard";
    if (location.pathname.startsWith("/packaging")) return "/packaging/dashboard";
    if (location.pathname.startsWith("/wholesaler")) return "/wholesaler/dashboard";
    if (location.pathname.startsWith("/products/")) return "/products";
    if (location.pathname.startsWith("/orders/")) return "/orders";
    if (location.pathname.startsWith("/policies/")) return "/policies";
    return "/";
  };

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(getDefaultFallback());
    }
  };

  return (
    <Box
      sx={{
        width: "100%",
        px: { xs: 1.5, sm: 2.5, md: 3 },
        pt: { xs: 1, sm: 1.25 },
        pb: 0.5,
        boxSizing: "border-box",
        ...sx,
      }}
    >
      <Button
        type="button"
        variant="text"
        color="success"
        size="small"
        startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
        onClick={handleBack}
        sx={{
          minHeight: "30px",
          px: 1.1,
          py: 0.35,
          borderRadius: "6px",
          textTransform: "none",
          fontWeight: 700,
          fontSize: { xs: "0.76rem", sm: "0.82rem" },
          color: "#1B5E20",
          bgcolor: "rgba(27, 94, 32, 0.07)",
          "&:hover": {
            bgcolor: "rgba(27, 94, 32, 0.15)",
          },
        }}
      >
        Back
      </Button>
    </Box>
  );
};

export default BackButton;