
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Download,
  X,
  FileText,
  RotateCcw,
} from "lucide-react";

import { adminApi, downloadResume } from "./adminApi";
import "./crm.css";

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-IN") : "—";

const getUniqueValues = (items, field) => [
  ...new Set(
    items
      .map((item) => item[field])
      .filter((value) => value !== null && value !== undefined && String(value).trim() !== "")
      .map(String)
  ),
].sort((a, b) => a.localeCompare(b));

export default function CRM() {
  const [applicants, setApplicants] = useState([]);
  const [search, setSearch] = useState("");
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [jobTypeFilter, setJobTypeFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");

  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const loadApplicants = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await adminApi("/applications");
      setApplicants(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || "Unable to load CRM records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplicants();
  }, [loadApplicants]);

  // Build filter options from the actual applicant records.
  const experienceOptions = useMemo(
    () => getUniqueValues(applicants, "experience_level"),
    [applicants]
  );

  const jobTypeOptions = useMemo(
    () => getUniqueValues(applicants, "job_type"),
    [applicants]
  );

  const locationOptions = useMemo(
    () => getUniqueValues(applicants, "location"),
    [applicants]
  );

  const positionOptions = useMemo(
    () => getUniqueValues(applicants, "position"),
    [applicants]
  );

  // Apply all CRM filters.
  const filteredApplicants = useMemo(() => {
    return applicants.filter((item) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch = [
        item.name,
        item.email,
        item.phone,
        item.position,
        item.location,
        item.status,
      ].some((value) =>
        String(value || "").toLowerCase().includes(searchText)
      );

      const matchesExperience =
        experienceFilter === "all" ||
        String(item.experience_level || "") === experienceFilter;

      const matchesJobType =
        jobTypeFilter === "all" ||
        String(item.job_type || "") === jobTypeFilter;

      const matchesLocation =
        locationFilter === "all" ||
        String(item.location || "") === locationFilter;

      const matchesPosition =
        positionFilter === "all" ||
        String(item.position || "") === positionFilter;

      return (
        matchesSearch &&
        matchesExperience &&
        matchesJobType &&
        matchesLocation &&
        matchesPosition
      );
    });
  }, [
    applicants,
    search,
    experienceFilter,
    jobTypeFilter,
    locationFilter,
    positionFilter,
  ]);

 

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

  return (
    <div className="records-page">
      {/* PAGE HEADING */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">CANDIDATE DATABASE</span>
          <h1>CRM</h1>
          <p>
            Centralised records of everyone who submitted a resume.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={loadApplicants}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {/* SEARCH AND FILTERS */}
      <div className="career-filter-toolbar">
        <div className="search-box">
          <Search size={17} />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone or position..."
          />
        </div>

        <select
          value={experienceFilter}
          onChange={(e) => setExperienceFilter(e.target.value)}
        >
          <option value="all">All Experience</option>
          {experienceOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <select
          value={jobTypeFilter}
          onChange={(e) => setJobTypeFilter(e.target.value)}
        >
          <option value="all">All Job Types</option>
          {jobTypeOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
        >
          <option value="all">All Locations</option>
          {locationOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <select
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
        >
          <option value="all">All Positions</option>
          {positionOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

      
          
      </div>

      {/* RESULTS COUNT */}
      <div className="records-toolbar">
        <span>
          {filteredApplicants.length} candidates found
        </span>
      </div>

      {/* CANDIDATE TABLE */}
      <div className="dashboard-panel">
        {loading ? (
          <p className="empty-message">Loading CRM records...</p>
        ) : filteredApplicants.length === 0 ? (
          <p className="empty-message">No candidate records found.</p>
        ) : (
          <div className="table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Phone</th>
                  <th>Applied Position</th>
                  <th>Experience</th>
                  <th>Job Type</th>
                  <th>Location</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Resume</th>
                </tr>
              </thead>

              <tbody>
                {filteredApplicants.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <small>{item.email}</small>
                    </td>

                    <td>{item.phone || "—"}</td>
                    <td>{item.position || "—"}</td>
                    <td>{item.experience_level || "—"}</td>
                    <td>{item.job_type || "—"}</td>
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
                        title="View candidate details and download resume"
                        aria-label={`View ${item.name}`}
                        onClick={() => setSelected(item)}
                      >
                        <FileText size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CANDIDATE DETAILS MODAL */}
      {selected && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <div
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="page-eyebrow">CRM RECORD</span>
                <h2>{selected.name}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            {[
              ["Email", selected.email],
              ["Phone", selected.phone || "—"],
              ["Location", selected.location || "—"],
              ["Applied Position", selected.position || "—"],
              ["Experience", selected.experience_level || "—"],
              ["Job Type", selected.job_type || "—"],
              ["Applied On", formatDate(selected.created_at)],
              ["Status", selected.status || "NEW"],
            ].map(([label, value]) => (
              <div className="detail-row" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}

            <button
              type="button"
              className="primary-action"
              onClick={handleDownload}
              disabled={downloading}
            >
              <Download size={16} />
              {downloading ? "Downloading..." : "Download Resume"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
