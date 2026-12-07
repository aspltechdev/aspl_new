
import nodemailer from "nodemailer";

const emailUser = process.env.EMAIL_USER;
const emailPassword = process.env.EMAIL_PASS;

if (!emailUser || !emailPassword) {
  throw new Error("EMAIL_USER or EMAIL_PASS is missing in backend .env");
}

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: emailUser,
    pass: emailPassword,
  },
});

// Prevent HTML injection in email content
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
  const safeName = escapeHtml(candidateName);
  const safePosition = escapeHtml(position);
  const safeDate = escapeHtml(interviewDate);
  const safeTime = escapeHtml(interviewTime);

  let locationDetails = "";

  if (interviewMode === "Online") {
    const parsedLink = new URL(meetingLink);

    if (parsedLink.protocol !== "https:") {
      throw new Error("Meeting link must use HTTPS.");
    }

    const safeLink = escapeHtml(parsedLink.href);

    locationDetails = `
      <p><strong>Meeting Link:</strong>
      <a href="${safeLink}">${safeLink}</a></p>
    `;
  } else {
    locationDetails = `
      <p><strong>Venue:</strong> ${escapeHtml(venue)}</p>
    `;
  }

  const mailOptions = {
    from:
      process.env.EMAIL_FROM ||
      `ASPL Tech Solutions HR <${emailUser}>`,

    to,

    subject: `First-Round Interview Invitation - ${position}`,

    text: `
Dear ${candidateName},

Congratulations! Your application has been shortlisted for the first round of interviews at ASPL Tech Solutions.

Position: ${position}
Interview Date: ${interviewDate}
Interview Time: ${interviewTime}
Interview Mode: ${interviewMode}

${interviewMode === "Online"
  ? `Meeting Link: ${meetingLink}`
  : `Venue: ${venue}`}

Kindly confirm your availability by replying to this email.

Best regards,
HR Team
ASPL Tech Solutions
`,

    html: `
      <div style="
        max-width: 650px;
        margin: auto;
        padding: 30px;
        font-family: Arial, sans-serif;
        line-height: 1.7;
        color: #333;
        border: 1px solid #e5eaf0;
        border-radius: 10px;
      ">
        <h2 style="color: #12365c;">
          Interview Invitation
        </h2>

        <p>Dear ${safeName},</p>

        <p>
          Congratulations! Your application has been shortlisted
          for the first round of interviews at
          <strong>ASPL Tech Solutions</strong>.
        </p>

        <h3 style="color: #12365c;">Interview Details</h3>

        <p><strong>Position:</strong> ${safePosition}</p>
        <p><strong>Date:</strong> ${safeDate}</p>
        <p><strong>Time:</strong> ${safeTime}</p>
        <p><strong>Mode:</strong> ${escapeHtml(interviewMode)}</p>

        ${locationDetails}

        <p>
          Kindly confirm your availability by replying to this email.
        </p>

        <p>
          Best regards,<br />
          <strong>HR Team</strong><br />
          ASPL Tech Solutions
        </p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
};

// Useful for testing Gmail SMTP connectivity
export const verifyEmailConnection = async () => {
  return transporter.verify();
};
