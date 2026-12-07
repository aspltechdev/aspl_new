
import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Eye,
  X,
  Download,
  Plus,
  CalendarDays,
  Send,
} from "lucide-react";

import { adminApi, downloadResume } from "./adminApi";
import "./Applications.css";

const statuses = ["NEW", "REVIEWING", "SHORTLISTED", "REJECTED", "HIRED"];

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-IN") : "—";

const getTodayLocal = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const isUiUxPosition = (position = "") =>
  /ui\s*[-/]?\s*ux|user experience|user interface/i.test(position);

const isDigitalMarketingPosition = (position = "") =>
  /digital\s*marketing/i.test(position);

const getJobType = (item) =>
  item.job_type || item.employment_type || item.work_type || "";

const uniqueValues = (values) =>
  [
    ...new Set(
      values.map((value) => String(value || "").trim()).filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [interviewHistory, setInterviewHistory] = useState([]);
  const [loadingInterviewHistory, setLoadingInterviewHistory] =
    useState(false);

  const [search, setSearch] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("");
  const [viewingFilter, setViewingFilter] = useState("unviewed");
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [jobTypeFilter, setJobTypeFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");

  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Follow-up states
  const [note, setNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Resume download state
  const [downloading, setDownloading] = useState(false);

  // Interview invitation states
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const [interviewMode, setInterviewMode] = useState("ONLINE");
  const [meetingLink, setMeetingLink] = useState("");
  const [venue, setVenue] = useState("");
  const [sendingInvitation, setSendingInvitation] = useState(false);

  // Load interview history for the selected applicant
  const loadInterviewHistory = async (applicationId) => {
    setLoadingInterviewHistory(true);
    setInterviewHistory([]);

    try {
      const result = await adminApi(
        `/interviews/${applicationId}/history`
      );

      setInterviewHistory(
        Array.isArray(result.history) ? result.history : []
      );
    } catch (err) {
      setError(err.message || "Unable to load interview history.");
    } finally {
      setLoadingInterviewHistory(false);
    }
  };

  // Load applications
  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await adminApi("/applications");
      setApplications(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  // Reset filters
  const resetFilters = () => {
    setSearch("");
    setExperienceFilter("all");
    setJobTypeFilter("all");
    setLocationFilter("all");
  };

  // Select position
  const selectPosition = (position) => {
    setSelectedPosition(position);
    setViewingFilter("unviewed");
    resetFilters();
    setSelected(null);
    setMessage("");
    setError("");
  };

  // Mark an applicant as viewed in the database so the state survives refreshes.
  const openApplicantDetails = async (item) => {
    setError("");
    setMessage("");
    setInterviewHistory([]);

    try {
      const result = await adminApi(`/applications/${item.id}/viewed`, {
        method: "PATCH",
      });

      const updatedApplication = result.application || {
        ...item,
        viewed_at: new Date().toISOString(),
      };

      setApplications((prev) =>
        prev.map((application) =>
          application.id === item.id
            ? { ...application, ...updatedApplication, viewed_at: updatedApplication.viewed_at || new Date().toISOString() }
            : application
        )
      );

      setSelected({ ...item, ...updatedApplication });
    } catch (err) {
      setError(err.message || "Unable to save viewed status.");
      // Still allow the admin to inspect the applicant if the tracking request fails.
      setSelected(item);
    }

    loadInterviewHistory(item.id);
  };

  // Update application status and send the matching status email after confirmation.
  const updateStatus = async (id, status) => {
    const applicant = applications.find(
      (item) => String(item.id) === String(id)
    );

    if (!applicant) return;

    const emailMessages = {
      NEW: "No email will be sent.",
      REVIEWING: "An application-under-review email will be sent.",
      SHORTLISTED: "A shortlisted email will be sent.",
      REJECTED: "A rejection email will be sent.",
      HIRED: "A selection email will be sent.",
    };

    const confirmed = window.confirm(
      `Change ${applicant.name}'s status to ${status}?\\n\\n` +
      `${emailMessages[status]}\\n\\nRecipient: ${applicant.email}`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const result = await adminApi(`/applications/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      const updatedApplication = result.application;

      setApplications((prev) =>
        prev.map((item) =>
          String(item.id) === String(id)
            ? { ...item, ...updatedApplication }
            : item
        )
      );

      setSelected((prev) =>
        prev && String(prev.id) === String(id)
          ? { ...prev, ...updatedApplication }
          : prev
      );

      if (status === "NEW") {
        setMessage("Application status updated. No email was sent.");
      } else if (result.emailSent) {
        setMessage(`Status updated and email sent to ${applicant.email}.`);
      } else {
        setError(
          result.message ||
          "Status updated, but the email could not be sent. Check the backend terminal."
        );
      }
    } catch (err) {
      setError(err.message || "Unable to update application status.");
    }
  };

  // Download resume
  const handleDownload = async () => {
    if (!selected) return;

    setDownloading(true);
    setError("");

    try {
      await downloadResume(selected.id, selected.name);
    } catch (err) {
      setError(err.message || "Unable to download resume.");
    } finally {
      setDownloading(false);
    }
  };

  // Add follow-up note
  const addFollowUp = async (e) => {
    e.preventDefault();

    if (!selected || !note.trim()) return;

    setSavingNote(true);
    setError("");

    try {
      const result = await adminApi("/follow-ups", {
        method: "POST",
        body: JSON.stringify({
          application_id: selected.id,
          note,
          follow_up_date: followUpDate || null,
        }),
      });

      const newNote = result.followUp;

      setApplications((prev) =>
        prev.map((item) =>
          item.id === selected.id
            ? {
                ...item,
                follow_up_notes: [
                  ...(item.follow_up_notes || []),
                  newNote,
                ],
              }
            : item
        )
      );

      setSelected((prev) => ({
        ...prev,
        follow_up_notes: [
          ...(prev.follow_up_notes || []),
          newNote,
        ],
      }));

      setNote("");
      setFollowUpDate("");
      setMessage("Follow-up note added.");
    } catch (err) {
      setError(err.message || "Unable to add follow-up.");
    } finally {
      setSavingNote(false);
    }
  };


  
  // Send interview invitation
  const sendInterviewInvitation = async (e) => {
    e.preventDefault();

    if (!selected) return;

    setError("");
    setMessage("");

    if (!interviewDate || !interviewTime) {
      setError("Please select the interview date and time.");
      return;
    }

    if (interviewMode === "ONLINE" && !meetingLink.trim()) {
      setError("Please enter the meeting link.");
      return;
    }

    if (interviewMode === "IN_PERSON" && !venue.trim()) {
      setError("Please enter the interview venue.");
      return;
    }

    if (
      !window.confirm(
        `Send the interview invitation to ${selected.name} at ${selected.email}?`
      )
    ) {
      return;
    }

    setSendingInvitation(true);

    try {
      const result = await adminApi("/interviews/send-invitation", {
        method: "POST",
        body: JSON.stringify({
          applicationId: selected.id,
          interviewDate,
          interviewTime,
          interviewMode,
          meetingLink:
            interviewMode === "ONLINE" ? meetingLink.trim() : null,
          venue:
            interviewMode === "IN_PERSON" ? venue.trim() : null,
        }),
      });

      if (!result?.success) {
        throw new Error(
          result?.message || "Unable to send interview invitation."
        );
      }

      // Interview scheduling does not change the application status.
      // The admin controls status separately using the status dropdown.

      // Reload history so the new invitation appears immediately.
      await loadInterviewHistory(selected.id);

      setMessage(
        result.message ||
          `Interview invitation email accepted by the email service for ${selected.email}.`
      );

      // Clear interview form
      setInterviewDate("");
      setInterviewTime("");
      setInterviewMode("ONLINE");
      setMeetingLink("");
      setVenue("");
    } catch (err) {
      setError(
        err.message || "Unable to send interview invitation."
      );
    } finally {
      setSendingInvitation(false);
    }
  };

  // Filter applications by selected position
  const positionApplications = applications.filter((item) => {
    if (selectedPosition === "uiux") {
      return isUiUxPosition(item.position || "");
    }

    if (selectedPosition === "marketing") {
      return isDigitalMarketingPosition(item.position || "");
    }

    return false;
  });

  // Filter options
  const experienceOptions = uniqueValues(
    positionApplications.map((item) => item.experience_level)
  );

  const jobTypeOptions = uniqueValues(
    positionApplications.map(getJobType)
  );

  const locationOptions = uniqueValues(
    positionApplications.map((item) => item.location)
  );

  // Search and filter
  const filteredApplications = positionApplications.filter((item) => {
    const searchMatch = [
      item.name,
      item.email,
      item.phone,
      item.position,
      item.location,
      item.status,
    ].some((value) =>
      String(value || "").toLowerCase().includes(search.toLowerCase())
    );

    const experienceMatch =
      experienceFilter === "all" ||
      item.experience_level === experienceFilter;

    const jobTypeMatch =
      jobTypeFilter === "all" ||
      getJobType(item) === jobTypeFilter;

    const locationMatch =
      locationFilter === "all" ||
      item.location === locationFilter;

    const isViewed = Boolean(item.viewed_at);
    const viewedMatch =
      viewingFilter === "viewed" ? isViewed : !isViewed;

    return (
      searchMatch &&
      experienceMatch &&
      jobTypeMatch &&
      locationMatch &&
      viewedMatch
    );
  });


  // Clear modal
  const closeModal = () => {
    if (sendingInvitation || savingNote) return;

    setSelected(null);
    setNote("");
    setFollowUpDate("");

    setInterviewDate("");
    setInterviewTime("");
    setInterviewMode("ONLINE");
    setMeetingLink("");
    setVenue("");

    setError("");
    setMessage("");
  };

  return (
    <div className="records-page">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">
            RECRUITMENT MANAGEMENT
          </span>

          <h1>Career Applications</h1>

          <p>
            Review applicants and manage recruitment progress.
          </p>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={loadApplications}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}
      {message && <div className="admin-success">{message}</div>}

      {/* Position Selection */}
      <div className="career-applications-grid">
        <button
          type="button"
          className={`career-position-button ${
            selectedPosition === "uiux" ? "active" : ""
          }`}
          onClick={() => selectPosition("uiux")}
        >
          <span>UI/UX Designer</span>

          <small>
            {
              applications.filter((item) =>
                isUiUxPosition(item.position || "")
              ).length
            } applicants
          </small>
        </button>

        <button
          type="button"
          className={`career-position-button ${
            selectedPosition === "marketing" ? "active" : ""
          }`}
          onClick={() => selectPosition("marketing")}
        >
          <span>Digital Marketing</span>

          <small>
            {
              applications.filter((item) =>
                isDigitalMarketingPosition(item.position || "")
              ).length
            } applicants
          </small>
        </button>
      </div>

      {/* Selected Position Applications */}
      {selectedPosition && (
        <>
          <div className="career-applications-heading">
            <div>
              <h2>
                {selectedPosition === "uiux"
                  ? "UI/UX Designer"
                  : "Digital Marketing"}{" "}
                Applications
              </h2>

              <p>
                {filteredApplications.length} matching applicants
              </p>
            </div>

            <button
              type="button"
              className="career-reset-button"
              onClick={resetFilters}
            >
              Reset filters
            </button>
          </div>

          {/* Viewed / Not Viewed tabs */}
          <div className="application-view-tabs">
            <button
              type="button"
              className={viewingFilter === "unviewed" ? "active" : ""}
              onClick={() => setViewingFilter("unviewed")}
            >
              Not Viewed ({positionApplications.filter((item) => !item.viewed_at).length})
            </button>
            <button
              type="button"
              className={viewingFilter === "viewed" ? "active" : ""}
              onClick={() => setViewingFilter("viewed")}
            >
              Viewed ({positionApplications.filter((item) => Boolean(item.viewed_at)).length})
            </button>
          </div>

          {/* Filters */}
          <div className="career-filter-toolbar">
            <div className="search-box">
              <Search size={17} />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email or phone..."
              />
            </div>

            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              aria-label="Filter by experience"
            >
              <option value="all">All experience</option>

              {experienceOptions.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>

            <select
              value={jobTypeFilter}
              onChange={(e) => setJobTypeFilter(e.target.value)}
              aria-label="Filter by job type"
            >
              <option value="all">All job types</option>

              {jobTypeOptions.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              aria-label="Filter by location"
            >
              <option value="all">All locations</option>

              {locationOptions.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          {/* Applicant Results */}
          <div className="dashboard-panel career-applicant-results">
            {loading ? (
              <p className="empty-message">
                Loading applicants...
              </p>
            ) : filteredApplications.length === 0 ? (
              <p className="empty-message">
                No applicants match the selected filters.
              </p>
            ) : (
              <div className="table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Applicant</th>
                      <th>Phone</th>
                      <th>Experience</th>
                      <th>Job Type</th>
                      <th>Location</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Details</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredApplications.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.name}</strong>
                          <small>{item.email}</small>
                        </td>

                        <td>{item.phone || "—"}</td>
                        <td>{item.experience_level || "—"}</td>
                        <td>{getJobType(item) || "—"}</td>
                        <td>{item.location || "—"}</td>
                        <td>{formatDate(item.created_at)}</td>

                        <td>
                          <span className="status-badge">
                            {item.status || "NEW"}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={`View ${item.name}'s application`}
                            onClick={() => openApplicantDetails(item)}
                          >
                            <Eye size={17} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Applicant Details Modal */}
      {selected && (
        <div
          className="admin-modal-backdrop"
          onClick={closeModal}
        >
          <div
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Heading */}
            <div className="modal-heading">
              <div>
                <span className="page-eyebrow">
                  APPLICANT DETAILS
                </span>

                <h2>{selected.name}</h2>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close applicant details"
                disabled={sendingInvitation || savingNote}
              >
                <X size={19} />
              </button>
            </div>

            {/* Applicant Information */}
            {[
              ["Email", selected.email],
              ["Phone", selected.phone],
              ["Location", selected.location || "—"],
              ["Position", selected.position],
              ["Experience", selected.experience_level || "—"],
              ["Job Type", getJobType(selected) || "—"],
              ["Applied On", formatDate(selected.created_at)],
            ].map(([label, value]) => (
              <div className="detail-row" key={label}>
                <span>{label}</span>
                <strong>{value || "—"}</strong>
              </div>
            ))}

            {/* Resume Download */}
            <button
              type="button"
              className="primary-action"
              onClick={handleDownload}
              disabled={downloading}
            >
              <Download size={16} />
              {downloading ? "Downloading..." : "Download Resume"}
            </button>

            {/* Application Status */}
            <div className="modal-section">
              <h3>Update Application Status</h3>

              <select
                value={selected.status || "NEW"}
                onChange={(e) =>
                  updateStatus(selected.id, e.target.value)
                }
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {/* Interview Invitation */}
            <form
              className="modal-section interview-invitation-form"
              onSubmit={sendInterviewInvitation}
            >
              <h3>First-Round Interview Invitation</h3>

              <p className="interview-description">
                Schedule an interview and send an invitation to the
                candidate's registered email address.
              </p>

              <label className="date-label">
                <CalendarDays size={15} />
                Interview Date
              </label>

              <input
                type="date"
                value={interviewDate}
                min={getTodayLocal()}
                onChange={(e) => setInterviewDate(e.target.value)}
                required
              />

              <label className="date-label">
                Interview Time
              </label>

              <input
                type="time"
                value={interviewTime}
                onChange={(e) => setInterviewTime(e.target.value)}
                required
              />

              <label className="date-label">
                Interview Mode
              </label>

              <select
                value={interviewMode}
                onChange={(e) => {
                  setInterviewMode(e.target.value);
                  setMeetingLink("");
                  setVenue("");
                }}
              >
                <option value="ONLINE">Online</option>
                <option value="IN_PERSON">In Person</option>
              </select>

              {interviewMode === "ONLINE" ? (
                <>
                  <label className="date-label">
                    Meeting Link
                  </label>

                  <input
                    type="url"
                    value={meetingLink}
                    onChange={(e) => setMeetingLink(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    required
                  />
                </>
              ) : (
                <>
                  <label className="date-label">
                    Interview Venue
                  </label>

                  <input
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Enter interview venue"
                    required
                  />
                </>
              )}

              <div className="interview-recipient">
                <span>Invitation will be sent to</span>
                <strong>{selected.email}</strong>
              </div>

              <button
                type="submit"
                className="primary-action"
                disabled={sendingInvitation}
              >
                <Send size={16} />

                {sendingInvitation
                  ? "Sending Invitation..."
                  : "Send Interview Invitation"}
              </button>
            </form>

            {/* Interview History */}
            <div className="modal-section interview-history">
              <h3>Interview History</h3>

              {loadingInterviewHistory ? (
                <p className="empty-message">
                  Loading interview history...
                </p>
              ) : interviewHistory.length === 0 ? (
                <p className="empty-message">
                  No interview invitations have been created yet.
                </p>
              ) : (
                interviewHistory.map((item) => (
                  <div className="interview-history-card" key={item.id}>
                    <div className="interview-history-header">
                      <strong>{formatDate(item.interview_date)}</strong>

                      <span
                        className={`interview-status ${String(
                          item.email_status
                        ).toLowerCase()}`}
                      >
                        {item.email_status}
                      </span>
                    </div>

                    <p>
                      <strong>Time:</strong> {item.interview_time}
                    </p>

                    <p>
                      <strong>Mode:</strong>{" "}
                      {item.interview_mode === "IN_PERSON"
                        ? "In Person"
                        : "Online"}
                    </p>

                    {item.interview_mode === "ONLINE" &&
                      item.meeting_link && (
                        <p className="history-link">
                          <strong>Meeting:</strong>{" "}
                          <a
                            href={item.meeting_link}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Open meeting link
                          </a>
                        </p>
                      )}

                    {item.interview_mode === "IN_PERSON" &&
                      item.venue && (
                        <p>
                          <strong>Venue:</strong> {item.venue}
                        </p>
                      )}

                    <small>
                      {item.sent_at
                        ? `Email accepted: ${new Date(
                            item.sent_at
                          ).toLocaleString("en-IN")}`
                        : `Created: ${new Date(
                            item.created_at
                          ).toLocaleString("en-IN")}`}
                    </small>
                  </div>
                ))
              )}
            </div>

            {/* Follow-up History */}
            <div className="modal-section">
              <h3>Follow-up History</h3>

              {selected.follow_up_notes?.length ? (
                selected.follow_up_notes.map((item) => (
                  <div className="follow-note" key={item.id}>
                    <p>{item.note}</p>

                    <small>
                      {formatDate(item.follow_up_date)}
                    </small>
                  </div>
                ))
              ) : (
                <p className="empty-message">
                  No follow-ups yet.
                </p>
              )}
            </div>

            {/* Add Follow-up */}
            <form
              className="modal-section"
              onSubmit={addFollowUp}
            >
              <h3>Add Follow-up</h3>

              <textarea
                rows="3"
                placeholder="Enter interview or applicant follow-up notes..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                required
              />

              <label className="date-label">
                <CalendarDays size={15} />
                Follow-up date
              </label>

              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
              />

              <button
                type="submit"
                className="primary-action"
                disabled={savingNote}
              >
                <Plus size={16} />
                {savingNote ? "Saving..." : "Add Note"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
