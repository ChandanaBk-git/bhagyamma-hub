import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Typography,
} from "@mui/material";

const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const storedUser =
        localStorage.getItem("user") || sessionStorage.getItem("user");

      if (!storedUser) {
        setError("Admin session not found.");
        return;
      }

      setUser(JSON.parse(storedUser));
    } catch (err) {
      console.error("Admin profile error:", err);
      setError("Unable to load admin profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: { xs: "50vh", md: "70vh" },
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress color="success" />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: { xs: 1.5, sm: 3 } }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  const infoItems = [
    { label: "Full Name", value: user?.name || "Admin" },
    { label: "User ID", value: user?.userId || "-" },
    { label: "Email", value: user?.email || "-" },
    { label: "Mobile Number", value: user?.mobile || "-" },
    { label: "Role", value: user?.role || "ADMIN" },
  ];

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", md: "920px" },
        minWidth: 0,
        mx: "auto",
        boxSizing: "border-box",
        px: { xs: 1.25, sm: 2.5, md: 3 },
        pt: { xs: 1.25, sm: 2, md: 2.5 },
        pb: { xs: 3, sm: 4 },
      }}
    >
      <Typography
        component="h1"
        sx={{
          fontSize: { xs: "21px", sm: "25px", md: "28px" },
          fontWeight: 700,
          lineHeight: 1.25,
          color: "#1F2937",
          mb: 0.5,
        }}
      >
        Admin Profile
      </Typography>

      <Typography
        color="text.secondary"
        sx={{
          fontSize: { xs: "12.5px", sm: "14px" },
          mb: { xs: 2, sm: 3 },
        }}
      >
        View your administrator account information.
      </Typography>

      <Card
        elevation={0}
        sx={{
          borderRadius: { xs: 2.5, md: 3 },
          border: "1px solid #DDE3EA",
          boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
          <Typography
            sx={{
              fontSize: { xs: "17px", sm: "20px" },
              fontWeight: 700,
              mb: 1.5,
            }}
          >
            Account Information
          </Typography>

          <Divider sx={{ mb: { xs: 2, sm: 3 } }} />

          <Grid container spacing={{ xs: 2, sm: 2.5, md: 3 }}>
            {infoItems.map((item) => (
              <Grid key={item.label} size={{ xs: 12, sm: 6 }}>
                <Typography
                  sx={{
                    fontSize: { xs: "11.5px", sm: "12.5px" },
                    color: "text.secondary",
                  }}
                >
                  {item.label}
                </Typography>

                <Typography
                  sx={{
                    fontSize: { xs: "14px", sm: "15.5px" },
                    fontWeight: 600,
                    mt: 0.4,
                    wordBreak: "break-word",
                  }}
                >
                  {item.value}
                </Typography>
              </Grid>
            ))}

            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography
                sx={{
                  fontSize: { xs: "11.5px", sm: "12.5px" },
                  color: "text.secondary",
                  mb: 0.5,
                }}
              >
                Status
              </Typography>

              <Chip
                size="small"
                label={user?.isActive === false ? "Inactive" : "Active"}
                color={user?.isActive === false ? "error" : "success"}
                sx={{ fontWeight: 600 }}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Profile;