import { useState } from "react";
import {
  Box,
  Container,
  Grid,
  Typography,
  Link,
  Divider,
} from "@mui/material";
import {
  EmailOutlined,
  PhoneOutlined,
  LocationOnOutlined,
  Facebook,
  Instagram,
  WhatsApp,
  KeyboardArrowDown,
  KeyboardArrowUp,
} from "@mui/icons-material";
import { Link as RouterLink } from "react-router-dom";

const Footer = () => {
  const [policiesOpen, setPoliciesOpen] = useState(false);

  const quickLinks = [
    { label: "Home", path: "/" },
    { label: "Products", path: "/products" },
    { label: "About Us", path: "/about" },
    { label: "Contact Us", path: "/contact" },
  ];

  const policyLinks = [
    { label: "All Policies", path: "/policies" },
    { label: "Terms & Conditions", path: "/policies/terms-and-conditions" },
    { label: "Privacy Policy", path: "/policies/privacy-policy" },
    { label: "Shipping & Delivery", path: "/policies/shipping-delivery" },
    { label: "Returns & Refunds", path: "/policies/cancellation-returns-refunds" },
    { label: "Account & Conduct", path: "/policies/account-conduct-supervisor" },
    { label: "Customer Support", path: "/policies/grievance-customer-support" },
    { label: "Product Info & Pricing", path: "/policies/product-information-pricing" },
    { label: "Direct Selling Disclosure", path: "/policies/direct-selling-disclosures" },
  ];

  const whatsappUrl =
    "https://wa.me/917975117387?text=Hello%20Bhagyamma%20Hub%2C%20I%20would%20like%20to%20know%20more.";

  const headingStyle = {
    color: "#E6CF8E",
    fontSize: "0.66rem",
    fontWeight: 700,
    letterSpacing: "1px",
    textTransform: "uppercase",
    mb: 0.45,
  };

  const linkStyle = {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: "0.68rem",
    lineHeight: 1.45,
    textDecoration: "none",
    overflowWrap: "anywhere",
    transition: "color 0.2s ease",
    "&:hover": {
      color: "#E6CF8E",
    },
  };

  return (
    <Box
      component="footer"
      sx={{
        width: "100%",
        bgcolor: "#113818",
        borderTop: "2px solid #C59B3B",
        color: "#FFFFFF",
        m: 0,
        pt: { xs: 1.5, sm: 1.75 },
        pb: { xs: 1, sm: 1.25 },
        boxSizing: "border-box",
      }}
    >
      <Container
        maxWidth="xl"
        sx={{
          px: { xs: 1.75, sm: 2.5, md: 3.5 },
        }}
      >
        <Grid
          container
          columnSpacing={{ xs: 1.5, sm: 2.5, md: 3 }}
          rowSpacing={{ xs: 1.25, sm: 1.5 }}
          alignItems="flex-start"
        >
          {/* 1. BRAND & PROPRIETORS */}
          <Grid size={{ xs: 12, sm: 6, md: 3.2 }}>
            <Typography
              sx={{
                fontSize: "0.95rem",
                fontWeight: 800,
                letterSpacing: "0.3px",
                color: "#FFFFFF",
                lineHeight: 1.15,
              }}
            >
              Bhagyamma{" "}
              <Box component="span" sx={{ color: "#E6CF8E" }}>
                Hub
              </Box>
            </Typography>

            <Typography
              sx={{
                mt: 0.3,
                fontSize: "0.68rem",
                fontWeight: 600,
                color: "#E6CF8E",
                lineHeight: 1.3,
              }}
            >
              Prop: Hucharaddi &nbsp;•&nbsp; Prop: Bhagya S
            </Typography>

            <Typography
              sx={{
                mt: 0.45,
                fontSize: "0.68rem",
                lineHeight: 1.4,
                color: "rgba(255, 255, 255, 0.74)",
              }}
            >
              Authentic Ayurvedic, herbal &amp; wellness essentials backed by
              transparent direct-selling opportunities.
            </Typography>
          </Grid>

          {/* 2. QUICK LINKS */}
          <Grid size={{ xs: 4.5, sm: 6, md: 1.6 }}>
            <Typography sx={headingStyle}>Quick Links</Typography>

            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
              }}
            >
              {quickLinks.map((item) => (
                <Link
                  key={item.path}
                  component={RouterLink}
                  to={item.path}
                  sx={linkStyle}
                >
                  {item.label}
                </Link>
              ))}
            </Box>
          </Grid>

          {/* 3. POLICIES */}
          <Grid size={{ xs: 7.5, sm: 6, md: 3.8 }}>
            <Box
              onClick={() => setPoliciesOpen((prev) => !prev)}
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: { xs: "pointer", md: "default" },
                mb: 0.45,
              }}
            >
              <Typography sx={{ ...headingStyle, mb: 0 }}>Policies</Typography>

              <Box
                sx={{
                  display: { xs: "flex", md: "none" },
                  color: "#E6CF8E",
                }}
              >
                {policiesOpen ? (
                  <KeyboardArrowUp sx={{ fontSize: 16 }} />
                ) : (
                  <KeyboardArrowDown sx={{ fontSize: 16 }} />
                )}
              </Box>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  md: "repeat(2, minmax(0, 1fr))",
                },
                columnGap: 1.25,
              }}
            >
              {(policiesOpen ? policyLinks : policyLinks.slice(0, 4)).map(
                (item) => (
                  <Link
                    key={item.path}
                    component={RouterLink}
                    to={item.path}
                    sx={{
                      ...linkStyle,
                      display: { xs: "block", md: "none" },
                    }}
                  >
                    {item.label}
                  </Link>
                )
              )}

              {policyLinks.map((item) => (
                <Link
                  key={`desktop-${item.path}`}
                  component={RouterLink}
                  to={item.path}
                  sx={{
                    ...linkStyle,
                    display: { xs: "none", md: "block" },
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </Box>
          </Grid>

          {/* 4. CONTACT US */}
          <Grid size={{ xs: 12, sm: 6, md: 3.4 }}>
            <Typography sx={headingStyle}>Contact Us</Typography>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 0.45 }}>
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  columnGap: 1.35,
                  rowGap: 0.35,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.55 }}>
                  <EmailOutlined sx={{ fontSize: 13, color: "#E6CF8E" }} />
                  <Typography
                    sx={{
                      fontSize: "0.68rem",
                      color: "rgba(255, 255, 255, 0.85)",
                      overflowWrap: "anywhere",
                    }}
                  >
                    bhagyammahub@gmail.com
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", gap: 0.55 }}>
                  <PhoneOutlined sx={{ fontSize: 13, color: "#E6CF8E" }} />
                  <Typography
                    sx={{
                      fontSize: "0.68rem",
                      color: "rgba(255, 255, 255, 0.85)",
                    }}
                  >
                    +91 90191 74672
                  </Typography>
                </Box>

                <Link
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.55,
                    textDecoration: "none",
                    color: "#9AE6B4",
                    "&:hover": { color: "#E6CF8E" },
                  }}
                >
                  <WhatsApp sx={{ fontSize: 13 }} />
                  <Typography sx={{ fontSize: "0.68rem", fontWeight: 600 }}>
                    +91 79751 17387
                  </Typography>
                </Link>
              </Box>

              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 0.55 }}>
                <LocationOnOutlined
                  sx={{
                    fontSize: 14,
                    color: "#E6CF8E",
                    mt: "1px",
                    flexShrink: 0,
                  }}
                />
                <Typography
                  sx={{
                    fontSize: "0.67rem",
                    lineHeight: 1.38,
                    color: "rgba(255, 255, 255, 0.8)",
                  }}
                >
                  Ward No. 22, Near Veeranjaneya Temple, Gadag Betageri, Gadag
                  Dist., Karnataka - 582101, India.
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>

        <Divider
          sx={{
            my: { xs: 1, sm: 1.15 },
            borderColor: "rgba(255, 255, 255, 0.14)",
          }}
        />

        {/* COMPACT BOTTOM BAR */}
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: "center",
            justifyContent: "space-between",
            gap: 0.5,
          }}
        >
          <Typography
            sx={{
              fontSize: "0.65rem",
              color: "rgba(255, 255, 255, 0.68)",
              textAlign: { xs: "center", sm: "left" },
            }}
          >
            © {new Date().getFullYear()} Bhagyamma Hub. All Rights Reserved.
          </Typography>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Link
              href="https://www.facebook.com/profile.php?id=61595564934229"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              sx={{
                display: "flex",
                color: "rgba(255, 255, 255, 0.78)",
                "&:hover": { color: "#E6CF8E" },
              }}
            >
              <Facebook sx={{ fontSize: 15 }} />
            </Link>

            <Link
              href="https://www.instagram.com/bhagyammahub/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              sx={{
                display: "flex",
                color: "rgba(255, 255, 255, 0.78)",
                "&:hover": { color: "#E6CF8E" },
              }}
            >
              <Instagram sx={{ fontSize: 15 }} />
            </Link>

            <Link
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              sx={{
                display: "flex",
                color: "rgba(255, 255, 255, 0.78)",
                "&:hover": { color: "#25D366" },
              }}
            >
              <WhatsApp sx={{ fontSize: 15 }} />
            </Link>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;