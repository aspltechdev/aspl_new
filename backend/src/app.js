
import express from "express";
import cors from "cors";

// Route imports
import applicationRoutes from "./routes/applicationRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import followUpRoutes from "./routes/followUpRoutes.js";
import heroBannerRoutes from "./routes/heroBannerRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import leadRoutes from "./routes/leadRoutes.js";
import socialLinkRoutes from "./routes/socialLinkRoutes.js";

// Email service
import {
  verifyEmailConnection,
  sendInterviewEmail,
} from "./services/emailService.js";

const app = express();

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/follow-ups", followUpRoutes);
app.use("/api/hero-banners", heroBannerRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/social-links", socialLinkRoutes);

// Gmail connection test
app.get("/api/test-email", async (req, res) => {
  try {
    await verifyEmailConnection();

    return res.status(200).json({
      success: true,
      message: "Gmail connection successful!",
    });
  } catch (error) {
    console.error("Gmail verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Gmail connection failed.",
    });
  }
});

// Actual test email
app.get("/api/send-test-email", async (req, res) => {
  try {
    const testEmail = process.env.EMAIL_TEST_TO;

    if (!testEmail) {
      return res.status(400).json({
        success: false,
        message: "EMAIL_TEST_TO is missing from .env",
      });
    }

    const result = await sendInterviewEmail({
      to: testEmail,
      candidateName: "Test Candidate",
      position: "Software Developer",
      interviewDate: "10 December 2026",
      interviewTime: "11:00 AM",
      interviewMode: "ONLINE",
      meetingLink: "https://meet.google.com/abc-defg-hij",
      venue: null,
    });

    return res.status(200).json({
      success: true,
      message: "Test email accepted by Gmail SMTP.",
      messageId: result.messageId,
    });
  } catch (error) {
    console.error("Test email error:", error);

    return res.status(500).json({
      success: false,
      message: "Test email could not be sent.",
      error: error.message,
    });
  }
});

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ASPL Tech Solutions API is running.",
  });
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error.",
  });
});

export default app;
