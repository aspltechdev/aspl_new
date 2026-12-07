
import express from "express";

import {
  sendInterviewInvitation,
  getInterviewHistory,
} from "../controllers/interviewController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Get interview history for a candidate
router.get(
  "/:applicationId/history",
  authMiddleware,
  getInterviewHistory
);

// Send interview invitation
router.post(
  "/send-invitation",
  authMiddleware,
  sendInterviewInvitation
);

export default router;