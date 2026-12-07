
import express from "express";

import {
  createApplication,
  getApplications,
  updateApplicationStatus,
  downloadResume,
  markApplicationViewed,
} from "../controllers/applicationController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Submit a new application
router.post("/", upload.single("resume"), createApplication);

// Get all applications
router.get("/", authMiddleware, getApplications);

// Update application status
router.patch("/:id/status", authMiddleware, updateApplicationStatus);

// Mark application as viewed
router.patch("/:id/viewed", authMiddleware, markApplicationViewed);

// Download applicant resume
router.get("/:id/resume", authMiddleware, downloadResume);

export default router;
