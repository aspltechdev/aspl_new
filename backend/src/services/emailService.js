
import nodemailer from "nodemailer";

const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASS;

if (!emailUser || !emailPass) {
  throw new Error("EMAIL_USER or EMAIL_PASS is missing in .env");
}

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: emailUser,
    pass: emailPass,
  },
});

// Escape HTML content
const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

// Common branded email template
const createEmailTemplate = (heading, message) => `
  <div style="background:#f4f7fb;padding:35px 15px;font-family:Arial,sans-serif;">
    <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:12px;overflow:hidden;">
      <div style="background:#183b60;padding:28px;text-align:center;">
        <h2 style="color:#ffffff;margin:0;">ASPL Tech Solutions</h2>
        <p style="color:#dce8f5;margin:8px 0 0;">Recruitment Team</p>
      </div>

      <div style="padding:35px 30px;color:#344054;line-height:1.7;">
        <h2 style="color:#183b60;margin-top:0;">${heading}</h2>
        ${message}

        <p style="margin-top:30px;">
          Best regards,<br/>
          <strong>HR Team</strong><br/>
          ASPL Tech Solutions
        </p>
      </div>

      <div style="background:#f4f7fb;padding:16px;text-align:center;color:#8492a6;font-size:12px;">
        © ${new Date().getFullYear()} ASPL Tech Solutions. All rights reserved.
      </div>
    </div>
  </div>
`;

// Send status-based application email
export const sendApplicationStatusEmail = async ({
  to,
  candidateName,
  position,
  status,
}) => {
  const safeName = escapeHtml(candidateName);
  const safePosition = escapeHtml(position);

  const messages = {
    REVIEWING: {
      subject: "Your Application Is Under Review - ASPL Tech Solutions",
      heading: "Your Application Is Under Review",
      text: `Your application for the ${position} position is currently under review. We appreciate your patience and will keep you updated.`,
      html: `
        <p>Dear ${safeName},</p>
        <p>
          Thank you for your interest in joining ASPL Tech Solutions.
          We would like to inform you that your application for the
          <strong>${safePosition}</strong> position is currently under review.
        </p>
        <p>We appreciate your patience and will keep you updated on the next steps.</p>
      `,
    },

    SHORTLISTED: {
      subject: "Congratulations! You Have Been Shortlisted - ASPL Tech Solutions",
      heading: "Congratulations! You Have Been Shortlisted",
      text: `Congratulations! You have been shortlisted for the ${position} position at ASPL Tech Solutions. Our team will contact you regarding the next stage.`,
      html: `
        <p>Dear ${safeName},</p>
        <p>
          Congratulations! We are pleased to inform you that you have
          been shortlisted for the <strong>${safePosition}</strong>
          position at ASPL Tech Solutions.
        </p>
        <p>
          We appreciate your interest and look forward to proceeding
          with the next stage of the recruitment process.
        </p>
      `,
    },

    REJECTED: {
      subject: "Application Status Update - ASPL Tech Solutions",
      heading: "Application Status Update",
      text: `Thank you for applying for the ${position} position. After careful consideration, we regret that we will not be proceeding with your application at this time.`,
      html: `
        <p>Dear ${safeName},</p>
        <p>
          Thank you for taking the time to apply for the
          <strong>${safePosition}</strong> position at ASPL Tech Solutions.
        </p>
        <p>
          After careful consideration, we regret to inform you that
          we will not be proceeding with your application at this time.
        </p>
        <p>
          We appreciate your interest and wish you success in your
          future endeavours.
        </p>
      `,
    },

    HIRED: {
      subject: "Congratulations! You Have Been Selected - ASPL Tech Solutions",
      heading: "Congratulations! You Have Been Selected",
      text: `Congratulations! You have been selected for the ${position} position at ASPL Tech Solutions. Our team will contact you regarding the next steps and joining formalities.`,
      html: `
        <p>Dear ${safeName},</p>
        <p>
          We are delighted to inform you that you have been selected
          for the <strong>${safePosition}</strong> position at ASPL Tech Solutions.
        </p>
        <p>
          Congratulations on this achievement! Our team will get in touch
          with you regarding the next steps and joining formalities.
        </p>
      `,
    },
  };

  const content = messages[status];

  if (!content) {
    throw new Error(`No application email template exists for status: ${status}`);
  }

  return await transporter.sendMail({
    from: `"ASPL Tech Solutions HR" <${emailUser}>`,
    to,
    subject: content.subject,
    text: `Dear ${candidateName},\n\n${content.text}\n\nRegards,\nHR Team\nASPL Tech Solutions`,
    html: createEmailTemplate(content.heading, content.html),
  });
};

// Send interview invitation
export const sendInterviewEmail = async ({
  to,
  candidateName,
  position,
  interviewDate,
  interviewTime,
  interviewMode,
  meetingLink,
  venue,
}) => {
  const isOnline = interviewMode.toUpperCase() === "ONLINE";

  const safeName = escapeHtml(candidateName);
  const safePosition = escapeHtml(position);
  const safeDate = escapeHtml(interviewDate);
  const safeTime = escapeHtml(interviewTime);
  const safeMode = escapeHtml(interviewMode);
  const safeVenue = escapeHtml(venue);

  const locationDetails = isOnline
    ? `<p><strong>Meeting link:</strong> <a href="${escapeHtml(meetingLink)}">${escapeHtml(meetingLink)}</a></p>`
    : `<p><strong>Venue:</strong> ${safeVenue}</p>`;

  const mailOptions = {
    from: `"ASPL Tech Solutions HR" <${emailUser}>`,
    to,
    subject: `First-Round Interview Invitation - ${String(position).replace(/[\r\n]/g, " ")}`,
    text: `
Dear ${candidateName},

You are invited to attend the first-round interview for the ${position} position at ASPL Tech Solutions.

Interview Details:
Date: ${interviewDate}
Time: ${interviewTime}
Mode: ${interviewMode}
${isOnline ? `Meeting Link: ${meetingLink}` : `Venue: ${venue}`}

Please be available at the scheduled time.

Regards,
HR Team
ASPL Tech Solutions
    `,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#333;">
        <h2>First-Round Interview Invitation</h2>
        <p>Dear ${safeName},</p>
        <p>
          You are invited to attend the first-round interview for the
          <strong>${safePosition}</strong> position at ASPL Tech Solutions.
        </p>
        <h3>Interview Details</h3>
        <p><strong>Date:</strong> ${safeDate}</p>
        <p><strong>Time:</strong> ${safeTime}</p>
        <p><strong>Mode:</strong> ${safeMode}</p>
        ${locationDetails}
        <p>Please be available at the scheduled time.</p>
        <p>
          Regards,<br/>
          <strong>HR Team</strong><br/>
          ASPL Tech Solutions
        </p>
      </div>
    `,
  };

  return await transporter.sendMail(mailOptions);
};

// Verify Gmail SMTP connection
export const verifyEmailConnection = async () => {
  return await transporter.verify();
};
