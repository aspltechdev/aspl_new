
import {
  createInterviewInvitation,
  updateInterviewEmailStatus,
  getApplicationForInterview,
  getInterviewHistoryService,
} from "../services/interviewService.js";

import { sendInterviewEmail } from "../services/emailService.js";
import { updateApplicationStatusService } from "../services/applicationService.js";

// Validate YYYY-MM-DD without timezone-related date errors
const isValidInterviewDate = (dateString) => {
  if (
    typeof dateString !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
  ) {
    return false;
  }

  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

// Check whether the selected date is today or in the future
const isPastInterviewDate = (dateString) => {
  const [year, month, day] = dateString.split("-").map(Number);

  const interviewDate = new Date(year, month - 1, day);
  interviewDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return interviewDate < today;
};

// Send interview invitation
export const sendInterviewInvitation = async (req, res) => {
  let invitation = null;
  let emailAccepted = false;

  try {
    const {
      applicationId,
      interviewDate,
      interviewTime,
      interviewMode,
      meetingLink,
      venue,
    } = req.body;

    // 1. Validate application ID
    if (
      applicationId === undefined ||
      applicationId === null ||
      !/^[1-9]\d*$/.test(String(applicationId))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid application ID.",
      });
    }

    // 2. Validate interview date
    if (!isValidInterviewDate(interviewDate)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid interview date.",
      });
    }

    if (isPastInterviewDate(interviewDate)) {
      return res.status(400).json({
        success: false,
        message: "Interview date cannot be in the past.",
      });
    }

    // 3. Validate interview time
    if (
      typeof interviewTime !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(interviewTime)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid interview time.",
      });
    }

    // 4. Validate interview mode
    if (!["ONLINE", "IN_PERSON"].includes(interviewMode)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid interview mode.",
      });
    }

    // 5. Validate meeting link or venue
    if (interviewMode === "ONLINE") {
      if (!meetingLink || typeof meetingLink !== "string") {
        return res.status(400).json({
          success: false,
          message: "Please provide the online meeting link.",
        });
      }

      try {
        const parsedUrl = new URL(meetingLink);

        if (parsedUrl.protocol !== "https:") {
          throw new Error("Invalid protocol");
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid HTTPS meeting link.",
        });
      }
    }

    if (interviewMode === "IN_PERSON") {
      if (!venue || typeof venue !== "string" || !venue.trim()) {
        return res.status(400).json({
          success: false,
          message: "Please provide the interview venue.",
        });
      }
    }

    // 6. Find candidate application
    const application = await getApplicationForInterview(applicationId);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Applicant not found.",
      });
    }

    if (!application.email) {
      return res.status(400).json({
        success: false,
        message: "The applicant does not have a registered email address.",
      });
    }

    // 7. Create invitation record
    try {
      invitation = await createInterviewInvitation({
        applicationId,
        interviewDate,
        interviewTime,
        interviewMode,
        meetingLink:
          interviewMode === "ONLINE" ? meetingLink.trim() : null,
        venue:
          interviewMode === "IN_PERSON" ? venue.trim() : null,
      });
    } catch (error) {
      if (error.code === "ACTIVE_INVITATION_EXISTS") {
        return res.status(409).json({
          success: false,
          duplicate: true,
          message:
            "An active interview invitation already exists for this candidate.",
        });
      }

      if (error.code === "P2034") {
        return res.status(409).json({
          success: false,
          duplicate: true,
          message:
            "Another interview invitation is being processed. Please try again.",
        });
      }

      throw error;
    }

    // 8. Send interview email
    try {
      await sendInterviewEmail({
        to: application.email,
        candidateName: application.name,
        position: application.position,
        interviewDate,
        interviewTime,
        interviewMode,
        meetingLink:
          interviewMode === "ONLINE" ? meetingLink.trim() : null,
        venue:
          interviewMode === "IN_PERSON" ? venue.trim() : null,
      });

      // Email service accepted the email
      emailAccepted = true;
    } catch (emailError) {
      console.error("Interview email sending failed:", emailError);

      try {
        await updateInterviewEmailStatus(invitation.id, "FAILED");
      } catch (statusError) {
        console.error(
          "Unable to update invitation status:",
          statusError
        );
      }

      return res.status(500).json({
        success: false,
        emailSent: false,
        message:
          "The interview invitation could not be sent. Please check the email configuration and try again.",
      });
    }

    // 9. Update email status to SENT
    try {
      await updateInterviewEmailStatus(invitation.id, "SENT");
    } catch (statusError) {
      console.error(
        "Email was accepted but invitation status update failed:",
        statusError
      );

      return res.status(200).json({
        success: true,
        emailSent: true,
        emailStatus: "PENDING",
        applicationStatusUpdated: false,
        invitationId: String(invitation.id),
        message:
          "The email service accepted the invitation, but its database status could not be updated. Do not resend automatically.",
      });
    }

    // 10. Update applicant status to SHORTLISTED
    try {
      await updateApplicationStatusService(
        applicationId,
        "SHORTLISTED"
      );
    } catch (statusError) {
      console.error(
        "Email sent, but applicant status update failed:",
        statusError
      );

      return res.status(200).json({
        success: true,
        emailSent: true,
        emailStatus: "SENT",
        applicationStatusUpdated: false,
        invitationId: String(invitation.id),
        message:
          "Interview invitation sent successfully, but the applicant status could not be updated.",
      });
    }

    // 11. Successful response
    return res.status(200).json({
      success: true,
      emailSent: true,
      emailStatus: "SENT",
      applicationStatusUpdated: true,
      invitationId: String(invitation.id),
      message: `Interview invitation sent successfully to ${application.email}.`,
    });
  } catch (error) {
    console.error("Send interview invitation error:", error);

    // Do not mark an accepted email as FAILED
    if (invitation && !emailAccepted) {
      try {
        await updateInterviewEmailStatus(invitation.id, "FAILED");
      } catch (statusError) {
        console.error(
          "Unable to update failed invitation status:",
          statusError
        );
      }
    }

    if (emailAccepted) {
      return res.status(200).json({
        success: true,
        emailSent: true,
        emailStatus: "SENT",
        applicationStatusUpdated: false,
        invitationId: String(invitation.id),
        message:
          "The email service accepted the invitation, but a subsequent database operation failed. Do not resend automatically.",
      });
    }

    return res.status(500).json({
      success: false,
      emailSent: false,
      message:
        "Something went wrong while processing the interview invitation.",
    });
  }
};

// Get interview history for an applicant
export const getInterviewHistory = async (req, res) => {
  try {
    const { applicationId } = req.params;

    if (!/^[1-9]\d*$/.test(String(applicationId || ""))) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid application ID.",
      });
    }

    const application =
      await getApplicationForInterview(applicationId);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Applicant not found.",
      });
    }

    const history =
      await getInterviewHistoryService(applicationId);

    const serializedHistory = history.map((item) => ({
      ...item,
      id: String(item.id),
      application_id: String(item.application_id),
    }));

    return res.status(200).json({
      success: true,
      history: serializedHistory,
    });
  } catch (error) {
    console.error("Get interview history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve interview history.",
    });
  }
};
