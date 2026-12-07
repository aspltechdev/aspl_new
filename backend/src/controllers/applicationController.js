
import path from "path";
import fs from "fs";

import {
  createApplicationService,
  getApplicationsService,
  updateApplicationStatusService,
  getApplicationByIdService,
  markApplicationViewedService,
} from "../services/applicationService.js";

import {
  sendApplicationStatusEmail,
} from "../services/emailService.js";

// Helper: convert BigInt IDs to strings
const formatApplication = (application) => ({
  ...application,
  id: application.id.toString(),
  follow_up_notes: application.follow_up_notes?.map((note) => ({
    ...note,
    id: note.id.toString(),
    lead_id: note.lead_id?.toString() ?? null,
    application_id: note.application_id?.toString() ?? null,
  })),
});

// Mark application as viewed
export const markApplicationViewed = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    const application = await markApplicationViewedService(id);

    return res.status(200).json({
      success: true,
      message: "Application marked as viewed.",
      application: {
        ...application,
        id: String(application.id),
      },
    });
  } catch (error) {
    console.error("Mark application viewed error:", error);

    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update viewed status.",
    });
  }
};

// Create application
export const createApplication = async (req, res) => {
  try {
    const formData = Object.fromEntries(
      Object.entries(req.body).map(([key, value]) => [
        key.trim(),
        value,
      ])
    );

    const {
      name,
      email,
      phone,
      location,
      position,
      experienceLevel,
    } = formData;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !position?.trim() ||
      !req.file ||
      req.file.size === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required details and a valid resume.",
      });
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // Validate uploaded file signature
    const fileBuffer = fs.readFileSync(req.file.path);
    const ext = path.extname(req.file.originalname).toLowerCase();

    const isPdf =
      ext === ".pdf" &&
      fileBuffer.subarray(0, 5).toString() === "%PDF-";

    const isDoc =
      ext === ".doc" &&
      fileBuffer.subarray(0, 8).equals(
        Buffer.from([
          0xD0, 0xCF, 0x11, 0xE0,
          0xA1, 0xB1, 0x1A, 0xE1,
        ])
      );

    const isDocx =
      ext === ".docx" &&
      fileBuffer.subarray(0, 2).toString() === "PK";

    if (!isPdf && !isDoc && !isDocx) {
      return res.status(400).json({
        success: false,
        message:
          "Uploaded file does not match a supported PDF, DOC or DOCX format.",
      });
    }

    const application = await createApplicationService({
      name,
      email,
      phone,
      location,
      position,
      experienceLevel,
      resumeFilename: req.file.filename,
    });

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully.",
      application: {
        ...application,
        id: application.id.toString(),
      },
    });
  } catch (error) {
    console.error("Create application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit application.",
    });
  }
};

// Get all applications
export const getApplications = async (req, res) => {
  try {
    const applications = await getApplicationsService();

    return res.status(200).json(
      applications.map(formatApplication)
    );
  } catch (error) {
    console.error("Get applications error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch applications.",
    });
  }
};

// Update application status and send corresponding email
export const updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate application ID
    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    // Allowed statuses
    const allowedStatuses = [
      "NEW",
      "REVIEWING",
      "SHORTLISTED",
      "REJECTED",
      "HIRED",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status.",
      });
    }

    // Update database first
    const application = await updateApplicationStatusService(
      id,
      status
    );

    const formattedApplication = {
      ...application,
      id: application.id.toString(),
    };

    // NEW does not send an email
    if (status === "NEW") {
      return res.status(200).json({
        success: true,
        emailSent: false,
        message: "Application status updated. No email was sent.",
        application: formattedApplication,
      });
    }

    // Send the email corresponding to the selected status
    try {
      const emailResult = await sendApplicationStatusEmail({
        to: application.email,
        candidateName: application.name,
        position: application.position,
        status,
      });

      console.log(
        `Application status email sent to ${application.email}. Message ID: ${emailResult.messageId}`
      );

      return res.status(200).json({
        success: true,
        emailSent: true,
        message: `${status} email sent successfully to ${application.email}.`,
        application: formattedApplication,
      });
    } catch (emailError) {
      console.error(
        `Failed to send ${status} email to ${application.email}:`,
        emailError
      );

      return res.status(200).json({
        success: true,
        emailSent: false,
        message:
          "Application status was updated, but the email could not be sent. Please check the email configuration.",
        application: formattedApplication,
      });
    }
  } catch (error) {
    console.error("Update application error:", error);

    return res.status(
      error.code === "P2025" ? 404 : 500
    ).json({
      success: false,
      message:
        error.code === "P2025"
          ? "Application not found."
          : "Unable to update application status.",
    });
  }
};

// Download resume
export const downloadResume = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    const application = await getApplicationByIdService(id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const filePath = path.join(
      process.cwd(),
      "uploads",
      "resumes",
      path.basename(application.resume_url)
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "Resume file not found.",
      });
    }

    return res.download(filePath);
  } catch (error) {
    console.error("Resume download error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to download resume.",
    });
  }
};
