
import prisma from "../config/db.js";

// Create a new interview invitation.
// Multiple invitations are allowed for the same candidate.
export const createInterviewInvitation = async ({
  applicationId,
  interviewDate,
  interviewTime,
  interviewMode,
  meetingLink,
  venue,
}) => {
  return prisma.interview_invitations.create({
    data: {
      application_id: BigInt(applicationId),
      interview_date: new Date(`${interviewDate}T00:00:00`),
      interview_time: interviewTime,
      interview_mode: interviewMode,
      meeting_link: meetingLink || null,
      venue: venue || null,
      email_status: "PENDING",
    },
  });
};

// Update invitation email status
export const updateInterviewEmailStatus = async (
  invitationId,
  emailStatus
) => {
  return prisma.interview_invitations.update({
    where: {
      id: BigInt(invitationId),
    },
    data: {
      email_status: emailStatus,
      sent_at: emailStatus === "SENT" ? new Date() : null,
    },
  });
};

// Find application
export const getApplicationForInterview = async (applicationId) => {
  return prisma.applications.findUnique({
    where: {
      id: BigInt(applicationId),
    },
  });
};

// Get interview history for one candidate
export const getInterviewHistoryService = async (applicationId) => {
  return prisma.interview_invitations.findMany({
    where: {
      application_id: BigInt(applicationId),
    },
    orderBy: {
      created_at: "desc",
    },
    select: {
      id: true,
      application_id: true,
      interview_date: true,
      interview_time: true,
      interview_mode: true,
      meeting_link: true,
      venue: true,
      email_status: true,
      sent_at: true,
      created_at: true,
    },
  });
};
