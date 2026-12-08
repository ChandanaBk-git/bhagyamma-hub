import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Grid,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  EmailOutlined,
  LocationOnOutlined,
  PhoneOutlined,
  SendRounded,
} from "@mui/icons-material";
import api from "../../api/axios";

const Contact = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    subject: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setStatus({
        type: "error",
        text: "Please enter your name, email address, and message.",
      });
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/contact", form);

      setStatus({
        type: "success",
        text:
          res.data?.message ||
          "Thank you! Your message has been sent directly to our email.",
      });
      setForm({ name: "", email: "", mobile: "", subject: "", message: "" });
    } catch (err) {
      setStatus({
        type: "error",
        text:
          err?.response?.data?.message ||
          "Unable to send message right now. Please try again shortly.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ bgcolor: "#FFFFFF", py: { xs: 3, md: 5 } }}>
      <Container maxWidth="lg">
        <Typography
          variant="h4"
          fontWeight={800}
          sx={{ color: "#14421C", mb: 0.75 }}
        >
          Contact Us
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Have a question about our Ayurvedic products, orders, or membership?
          Send us a message directly via email.
        </Typography>

        <Grid container spacing={3}>
          {/* LEFT: CONTACT DETAILS */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Card
              variant="outlined"
              sx={{
                borderRadius: 2.5,
                height: "100%",
                bgcolor: "#F4F7F4",
                borderColor: "#DCE5DC",
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: "#14421C", mb: 2 }}
                >
                  Get in Touch
                </Typography>

                <Stack spacing={2.25}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <EmailOutlined sx={{ color: "#9C7A32" }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Email Support
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        bhagyammahub@gmail.com
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <PhoneOutlined sx={{ color: "#9C7A32" }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Phone
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        +91 90191 74672
                      </Typography>
                    </Box>
                  </Box>

                  <Box
                    sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}
                  >
                    <LocationOnOutlined sx={{ color: "#9C7A32", mt: 0.3 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Office Address
                      </Typography>
                      <Typography variant="body2" fontWeight={500}>
                        Ward No. 22, Near Veeranjaneya Temple, Gadag Betageri,
                        Gadag Dist., Karnataka - 582101, India.
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* RIGHT: DIRECT EMAIL FORM */}
          <Grid size={{ xs: 12, md: 7 }}>
            <Card
              variant="outlined"
              sx={{ borderRadius: 2.5, borderColor: "#DCE5DC" }}
            >
              <CardContent sx={{ p: 3 }}>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: "#14421C", mb: 2 }}
                >
                  Send a Message
                </Typography>

                {status.text && (
                  <Alert severity={status.type || "info"} sx={{ mb: 2 }}>
                    {status.text}
                  </Alert>
                )}

                <Stack component="form" spacing={2} onSubmit={handleSubmit}>
                  <TextField
                    size="small"
                    label="Your Name"
                    name="name"
                    required
                    value={form.name}
                    onChange={handleChange}
                  />

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                      size="small"
                      type="email"
                      label="Your Email Address"
                      name="email"
                      required
                      fullWidth
                      value={form.email}
                      onChange={handleChange}
                    />
                    <TextField
                      size="small"
                      label="Mobile Number (Optional)"
                      name="mobile"
                      fullWidth
                      inputProps={{ maxLength: 10 }}
                      value={form.mobile}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                        }))
                      }
                    />
                  </Stack>

                  <TextField
                    size="small"
                    label="Subject"
                    name="subject"
                    value={form.subject}
                    onChange={handleChange}
                  />

                  <TextField
                    label="Your Message"
                    name="message"
                    multiline
                    rows={4}
                    required
                    value={form.message}
                    onChange={handleChange}
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                    endIcon={<SendRounded />}
                    sx={{
                      bgcolor: "#14421C",
                      py: 1.2,
                      fontWeight: 700,
                      textTransform: "none",
                      "&:hover": { bgcolor: "#0E3014" },
                    }}
                  >
                    {loading ? "Sending..." : "Send Message"}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default Contact;