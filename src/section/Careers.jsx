
import React, { useEffect, useState } from "react";
import {
  MapPin,
  BriefcaseBusiness,
  Clock3,
  ArrowRight,
  X,
  Upload,
  Search,
  ChevronDown,
} from "lucide-react";
import "./Careers.css";
const jobs = [
  {
    id: "uiux",
    title: "UI/UX DESIGNER",
    location: "Bengaluru",
    type: "Full time",
    experience: "0-1 years",
    skills: "UI/UX Design, Figma, Wireframing, Prototyping",
    description:
      "Design intuitive and visually appealing websites, mobile applications, and software interfaces. Create wireframes, prototypes, and responsive UI designs while collaborating with developers to deliver seamless user experiences.",
    requiredSkills:
      "Figma, User Research, Prototyping, Responsive Design, Design Systems.",
    education: "Bachelor's Degree or relevant qualification.",
    experienceDetails:
      "1-3 years. Freshers with a strong portfolio may also apply.",
  },
  {
    id: "digital-marketing",
    title: "DIGITAL MARKETING",
    location: "Bengaluru",
    type: "Full time",
    experience: "0-1 years",
    skills:
      "SEO, SEM, Social Media Marketing, Google Ads, Content Marketing",
    description:
      "Plan and execute digital marketing campaigns to improve brand awareness, website traffic, and lead generation. Manage social media platforms, optimize website performance, and analyze campaign results to achieve business goals.",
    requiredSkills:
      "SEO, Google Analytics, Social Media Management, Email Marketing, and Digital Advertising.",
    education:
      "Bachelor's Degree in Marketing, Business, or a related field.",
    experienceDetails:
      "1-3 years. Freshers with relevant skills may also apply.",
  },
];

const Careers = () => {
  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
  const [careerBackgrounds, setCareerBackgrounds] = useState([]);
  const [activeCareerBackground, setActiveCareerBackground] = useState(0);

  useEffect(() => {
    const fetchCareerBanners = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/hero-banners?page=careers`);
        if (!response.ok) throw new Error("Failed to fetch Careers banners");
        const result = await response.json();
        const banners = Array.isArray(result)
          ? result
          : result.banners || result.data || [];

        const images = banners.map((banner) => {
          const imagePath = banner.image || banner.imageUrl || banner.url;
          if (!imagePath) return null;
          return imagePath.startsWith("http")
            ? imagePath
            : `${API_BASE}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
        }).filter(Boolean);

        setCareerBackgrounds(images);
        setActiveCareerBackground(0);
      } catch (error) {
        console.error("Careers banner fetch error:", error);
        setCareerBackgrounds([]);
      }
    };

    fetchCareerBanners();
  }, [API_BASE]);

  useEffect(() => {
    if (careerBackgrounds.length <= 1) return;
    const slideTimer = window.setInterval(() => {
      setActiveCareerBackground((current) => (current + 1) % careerBackgrounds.length);
    }, 3000);
    return () => window.clearInterval(slideTimer);
  }, [careerBackgrounds.length]);

  const [expandedJob, setExpandedJob] = useState(null);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [jobCategory, setJobCategory] = useState("all");
  const [jobType, setJobType] = useState("all");
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");

  const filteredJobs = jobs.filter((job) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      [job.title, job.location, job.type, job.experience, job.skills, job.description]
        .some((value) => value.toLowerCase().includes(query));
    const matchesCategory = jobCategory === "all" || job.id === jobCategory;
    const matchesType = jobType === "all" || job.type.toLowerCase() === jobType;
    const matchesExperience =
      experienceFilter === "all" || job.experience.toLowerCase() === experienceFilter;
    const matchesLocation =
      locationFilter === "all" || job.location.toLowerCase() === locationFilter;

    return matchesSearch && matchesCategory && matchesType && matchesExperience && matchesLocation;
  });

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    location: "",
    position: "",
    experienceLevel: "0-1 Years",
    resume: null,
  });

  // Expand or collapse only the clicked job.
  const toggleJob = (jobId) => {
    setExpandedJob((current) =>
      current === jobId ? null : jobId
    );
  };

  // Open the form for the selected job.
  const openApplicationForm = (job) => {
    setFormData((previous) => ({
      ...previous,
      position: job.title,
      experienceLevel: "0-1 Years",
      resume: null,
    }));

    setShowApplicationForm(true);
  };

  const closeApplicationForm = () => {
    setShowApplicationForm(false);
  };

  const handleChange = (event) => {
    const { name, value, files } = event.target;

    if (name === "resume") {
      setFormData((previous) => ({
        ...previous,
        resume: files?.[0] || null,
      }));
      return;
    }

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

 
const handleSubmit = async (event) => {
  event.preventDefault();

  if (submitting) return;

  if (!formData.resume) {
    alert("Please upload your resume.");
    return;
  }

  const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  if (!allowedTypes.includes(formData.resume.type)) {
    alert("Please upload a PDF, DOC, or DOCX file.");
    return;
  }

  if (formData.resume.size > 5 * 1024 * 1024) {
    alert("Your resume must be 5 MB or smaller.");
    return;
  }

  const data = new FormData();
  data.append("name", formData.name);
  data.append("phone", formData.phone);
  data.append("email", formData.email);
  data.append("location", formData.location);
  data.append("position", formData.position);
  data.append("experienceLevel", formData.experienceLevel);
  data.append("resume", formData.resume);

  try {
    setSubmitting(true);

    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/applications`,
      {
        method: "POST",
        body: data,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Application submission failed.");
    }

    alert("Your application has been submitted successfully!");

    setFormData({
      name: "",
      phone: "",
      email: "",
      location: "",
      position: "",
      experienceLevel: "0-1 Years",
      resume: null,
    });

    setShowApplicationForm(false);

  } catch (error) {
    console.error("Application submission error:", error);
    alert(error.message || "Unable to submit your application. Please try again.");
  } finally {
    setSubmitting(false);
  }
};

  return (
    <main className="careers-page">
      {/* Careers hero */}
      <section className="careers-hero">
        <div className="careers-hero-backgrounds" aria-hidden="true">
          {careerBackgrounds.map((background, index) => (
            <div
              key={background}
              className={`careers-hero-background ${
                activeCareerBackground === index ? "active" : ""
              }`}
              style={{ backgroundImage: `url(${background})` }}
            />
          ))}
        </div>

        <div className="careers-hero-content">
          <span className="careers-eyebrow">
            GROW YOUR CAREER
          </span>

          <h1>
            Find Your Next Opportunity
            <br />
            With a <span>Growing Tech Team</span>
          </h1>

          <p>
            Explore roles where your ideas, skills, and ambition can
            turn into meaningful work, stronger experience, and
            long-term career growth.
          </p>

          <div className="careers-hero-buttons">
            <button
              type="button"
              className="careers-primary-button"
              onClick={() =>
                document
                  .getElementById("open-roles")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              View Open Roles <ArrowRight size={19} />
            </button>

          
          </div>
        </div>

      

        <div className="careers-hero-dots" aria-label="Career background slides">
          {careerBackgrounds.map((_, index) => (
            <button
              key={index}
              type="button"
              className={`careers-hero-dot ${
                activeCareerBackground === index ? "active" : ""
              }`}
              onClick={() => setActiveCareerBackground(index)}
              aria-label={`Show career background ${index + 1}`}
              aria-pressed={activeCareerBackground === index}
            />
          ))}
        </div>
      </section>

      {/* Job search and filters */}
      <section className="career-filter-section" aria-label="Search and filter jobs">
        <div className="career-filter-bar">
          <label className="career-search-box">
            <Search size={21} aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Find your next opportunity"
              aria-label="Search job opportunities"
            />
          </label>

          <label className="career-filter-select">
            <span className="sr-only">Job</span>
            <select value={jobCategory} onChange={(event) => setJobCategory(event.target.value)}>
              <option value="all">All Jobs</option>
              {jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </label>

          <label className="career-filter-select">
            <span className="sr-only">Job type</span>
            <select value={jobType} onChange={(event) => setJobType(event.target.value)}>
              <option value="all">Job-Type</option>
              {[...new Set(jobs.map((job) => job.type.toLowerCase()))].map((type) => (
                <option key={type} value={type}>{type.replace(/\b\w/g, (letter) => letter.toUpperCase())}</option>
              ))}
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </label>

          <label className="career-filter-select">
            <span className="sr-only">Experience</span>
            <select value={experienceFilter} onChange={(event) => setExperienceFilter(event.target.value)}>
              <option value="all">Experience</option>
              {[...new Set(jobs.map((job) => job.experience.toLowerCase()))].map((experience) => (
                <option key={experience} value={experience}>{experience}</option>
              ))}
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </label>

          <label className="career-filter-select">
            <span className="sr-only">Location</span>
            <select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value.toLowerCase())}>
              <option value="all">Location</option>
              {[...new Set(jobs.map((job) => job.location))].map((location) => (
                <option key={location} value={location.toLowerCase()}>{location}</option>
              ))}
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </label>
        </div>
      </section>

      {/* Open positions */}
      <section
        className="career-jobs-section"
        id="open-roles"
      >
        <div className="career-jobs-heading">
  <span>AVAILABLE JOBS</span>
  <h2>
    Our <span className="career-heading-highlight">Current Openings</span>
  </h2>
</div>

        <div className="career-jobs-grid">
          {filteredJobs.length > 0 ? filteredJobs.map((job) => {
            const isExpanded = expandedJob === job.id;

            return (
              <article
                className={`career-job-card ${
                  isExpanded ? "expanded" : ""
                }`}
                key={job.id}
              >
                <div className="career-job-header">
                  <div className="career-job-heading-content">
                    <h3>{job.title}</h3>

                    <div className="career-job-meta">
                      <span>
                        <MapPin size={15} />
                        {job.location}
                      </span>

                      <span className="career-meta-dot">•</span>

                      <span>
                        <BriefcaseBusiness size={15} />
                        {job.type}
                      </span>

                      <span className="career-meta-dot">•</span>

                      <span>
                        <Clock3 size={15} />
                        Experience: {job.experience}
                      </span>
                    </div>

                    <p className="career-job-skills">
                      <strong>Required Skills:</strong>{" "}
                      {job.skills}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="career-job-toggle"
                    onClick={() => toggleJob(job.id)}
                    aria-expanded={isExpanded}
                    aria-label={
                      isExpanded
                        ? `Collapse ${job.title}`
                        : `Expand ${job.title}`
                    }
                  >
                    {isExpanded ? "−" : "+"}
                  </button>
                </div>

                {isExpanded && (
                  <div className="career-job-details">
                    <div className="career-job-divider" />

                    <h4>Job Description</h4>
                    <p>{job.description}</p>

                    <p>
                      <strong>Required Skills:</strong>{" "}
                      {job.requiredSkills}
                    </p>

                    <p>
                      <strong>Education:</strong>{" "}
                      {job.education}
                    </p>

                    <p>
                      <strong>Experience:</strong>{" "}
                      {job.experienceDetails}
                    </p>

                    <button
                      type="button"
                      className="career-apply-button"
                      onClick={() => openApplicationForm(job)}
                    >
                      Apply Now <ArrowRight size={18} />
                    </button>
                  </div>
                )}
              </article>
            );
          }) : (
            <p className="career-no-results">No jobs match your search. Try changing your filters.</p>
          )}
        </div>
      </section>

      {/* Application form popup */}
      {showApplicationForm && (
        <div
          className="career-modal-overlay"
          onClick={closeApplicationForm}
        >
          <section
            className="career-application-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="career-application-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="career-modal-close"
              onClick={closeApplicationForm}
              aria-label="Close application form"
            >
              <X size={20} />
            </button>

            <p className="career-modal-intro">
              Share your details and upload your resume to apply for
              a career opportunity at ASPL Tech Solution.
            </p>

            <h2 id="career-application-title">
              APPLY NOW!
            </h2>

            <form
              className="career-application-form"
              onSubmit={handleSubmit}
            >
              <div className="career-form-grid">
                <input
                  type="text"
                  name="name"
                  placeholder="Name"
                  aria-label="Name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />

                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone"
                  aria-label="Phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />

                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  aria-label="Email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />

                <input
                  type="text"
                  name="location"
                  placeholder="Location"
                  aria-label="Location"
                  value={formData.location}
                  onChange={handleChange}
                  required
                />

                <label className="career-form-field">
                  <span>Position Applied for</span>
                  <input
                    type="text"
                    name="position"
                    value={formData.position}
                    readOnly
                  />
                </label>

                <label className="career-form-field">
                  <span>
                    Experience Level <b>*</b>
                  </span>

                  <select
                    name="experienceLevel"
                    value={formData.experienceLevel}
                    onChange={handleChange}
                    required
                  >
                    <option value="0-1 Years">0-1 Years</option>
                    <option value="1-3 Years">1-3 Years</option>
                    <option value="3-5 Years">3-5 Years</option>
                    <option value="5+ Years">5+ Years</option>
                  </select>
                </label>
              </div>

              <label className="career-resume-label">
                Upload Resume (PDF/DOC/DOCX) <b>*</b>
              </label>

              <label className="career-resume-upload">
                <Upload size={22} />

                <span>
                  {formData.resume
                    ? formData.resume.name
                    : "Choose your resume file"}
                </span>

                <small>
                  PDF, DOC or DOCX · Maximum 5 MB
                </small>

                <small>
                  File upload must be connected to a website backend.
                </small>

                <input
                  type="file"
                  name="resume"
                  accept=".pdf,.doc,.docx"
                  onChange={handleChange}
                  required
                />
              </label>

              <button
                type="submit"
                className="career-submit-button"
                disabled={submitting}
              >
                {submitting
                  ? "Submitting..."
                  : "Submit Application"}
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
};

export default Careers;
