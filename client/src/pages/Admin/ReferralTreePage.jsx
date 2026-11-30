import { Box, Paper, Typography } from "@mui/material";
import ReferralTree from "../../components/referral/ReferralTree";

const ReferralTreePage = () => {
  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", xl: "1440px" },
        minWidth: 0,
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
        px: { xs: 1.25, sm: 2, md: 2.5, lg: 1 },
        pt: { xs: 1.25, sm: 1.75, md: 2 },
        pb: { xs: 3, sm: 4 },
      }}
    >
      <Typography
        component="h1"
        sx={{
          m: 0,
          mb: { xs: 1.5, sm: 2 },
          fontSize: { xs: "20px", sm: "24px", md: "28px" },
          lineHeight: 1.25,
          fontWeight: 700,
          color: "#292929",
        }}
      >
        Referral Tree
      </Typography>

      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          p: { xs: 1.25, sm: 2, md: 2.5 },
          boxSizing: "border-box",
          backgroundColor: "#FFFFFF",
          border: "1px solid #D9D9D9",
          borderRadius: { xs: "10px", sm: "12px", md: "14px" },
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          overflowX: "auto",
          overflowY: "hidden",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <ReferralTree role="admin" />
      </Paper>
    </Box>
  );
};

export default ReferralTreePage;