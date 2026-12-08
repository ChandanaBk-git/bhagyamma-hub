const express = require("express");
const nodemailer = require("nodemailer");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { name, email, mobile, subject, message } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof message !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in your name, email, and message.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const cleanSubject =
      typeof subject === "string" && subject.trim()
        ? subject.trim()
        : "Website Contact Inquiry";

    const cleanMobile =
      typeof mobile === "string" && mobile.trim() ? mobile.trim() : "Not provided";

    if (
      name.length > 100 ||
      email.length > 254 ||
      cleanSubject.length > 200 ||
      message.length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more fields are too long.",
      });
    }

    const smtpUser = process.env.EMAIL_USER || process.env.GMAIL_USER;
    const smtpPass = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD;

    if (!smtpUser || !smtpPass) {
      return res.status(500).json({
        success: false,
        message: "Email service is not configured.",
      });
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: smtpUser,
        pass: smtpPass.replace(/\s/g, ""),
      },
    });

    const receiverEmail =
      process.env.CONTACT_RECEIVER ||
      process.env.CONTACT_RECEIVER_EMAIL ||
      "bhagyammahub@gmail.com";

    await transporter.sendMail({
      from: `"Bhagyamma Hub Website" <${smtpUser}>`,
      to: receiverEmail,
      replyTo: email.trim(),
      subject: `Contact Form: ${cleanSubject}`,
      text: [
        `Name: ${name.trim()}`,
        `Email: ${email.trim()}`,
        `Mobile: ${cleanMobile}`,
        `Subject: ${cleanSubject}`,
        "",
        "Message:",
        message.trim(),
      ].join("\n"),
    });

    return res.status(200).json({
      success: true,
      message: "Your message has been sent successfully.",
    });
  } catch (error) {
    console.error("Contact email error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send your message right now. Please try again.",
    });
  }
});

module.exports = router;const express = require("express");
const axios = require("axios");
const nodemailer = require("nodemailer");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { name, email, mobile, subject, message } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof message !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in your name, email, and message.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const cleanSubject =
      typeof subject === "string" && subject.trim()
        ? subject.trim()
        : "Website Contact Inquiry";

    const cleanMobile =
      typeof mobile === "string" && mobile.trim() ? mobile.trim() : "Not provided";

    if (
      name.length > 100 ||
      email.length > 254 ||
      cleanSubject.length > 200 ||
      message.length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more fields are too long.",
      });
    }

    const receiverEmail =
      process.env.CONTACT_RECEIVER ||
      process.env.CONTACT_RECEIVER_EMAIL ||
      "bhagyammahub@gmail.com";

    const senderEmail =
      process.env.EMAIL_USER ||
      process.env.GMAIL_USER ||
      "bhagyammahub@gmail.com";

    const textContent = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      `Mobile: ${cleanMobile}`,
      `Subject: ${cleanSubject}`,
      "",
      "Message:",
      message.trim(),
    ].join("\n");

    // 1. Brevo HTTPS API (Works on Render without SMTP port blocks)
    if (process.env.BREVO_API_KEY) {
      await axios.post(
        "https://api.brevo.com/v3/smtp/email",
        {
          sender: { name: "Bhagyamma Hub Website", email: senderEmail },
          to: [{ email: receiverEmail }],
          replyTo: { email: email.trim(), name: name.trim() },
          subject: `Contact Form: ${cleanSubject}`,
          textContent,
        },
        {
          headers: {
            "api-key": process.env.BREVO_API_KEY,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );

      return res.status(200).json({
        success: true,
        message: "Your message has been sent successfully.",
      });
    }

    // 2. Local SMTP Fallback (with 10s socket timeout so it never hangs)
    const smtpUser = process.env.EMAIL_USER || process.env.GMAIL_USER;
    const smtpPass = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD;

    if (!smtpUser || !smtpPass) {
      return res.status(500).json({
        success: false,
        message: "Email service is not configured.",
      });
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
      auth: {
        user: smtpUser,
        pass: smtpPass.replace(/\s/g, ""),
      },
    });

    await transporter.sendMail({
      from: `"Bhagyamma Hub Website" <${smtpUser}>`,
      to: receiverEmail,
      replyTo: email.trim(),
      subject: `Contact Form: ${cleanSubject}`,
      text: textContent,
    });

    return res.status(200).json({
      success: true,
      message: "Your message has been sent successfully.",
    });
  } catch (error) {
    console.error("Contact email error:", error?.response?.data || error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to send your message right now. Please try again.",
    });
  }
});

module.exports = router;