
import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  Globe,
  ExternalLink,
  Share2,
  CheckCircle,
  AlertCircle
} from "lucide-react";

import {
  FaInstagram,
  FaFacebookF,
  FaLinkedinIn,
  FaYoutube
} from "react-icons/fa";

import { adminApi } from "./adminApi";
import "./sociallinks.css";

const emptyForm = {
  platform: "",
  url: "",
  is_active: true,
  sort_order: 0
};

const getPlatformIcon = (platform) => {
  const name = platform?.toLowerCase() || "";


  if (name.includes("instagram")) return FaInstagram;
  if (name.includes("facebook")) return FaFacebookF;
  if (name.includes("linkedin")) return FaLinkedinIn;
  if (name.includes("youtube")) return FaYoutube;
  return Globe;
};

export default function SocialLinks() {
  const [links, setLinks] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // FETCH SOCIAL LINKS
  const loadSocialLinks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await adminApi("/social-links/admin");

      const records = Array.isArray(result)
  ? result
  : result.data || result.socialLinks || result.links || [];

setLinks(records);
    } catch (err) {
      setError(err.message || "Unable to load social links.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSocialLinks();
  }, [loadSocialLinks]);

  // OPEN ADD FORM
  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
    setShowForm(true);
  };

  // OPEN EDIT FORM
  const openEditForm = (link) => {
    setEditingId(link.id);

    setForm({
      platform: link.platform || "",
      url: link.url || "",
      is_active: Boolean(link.is_active),
      sort_order: Number(link.sort_order) || 0
    });

    setError("");
    setMessage("");
    setShowForm(true);
  };

  // HANDLE FORM INPUT
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : name === "sort_order"
          ? Number(value)
          : value
    }));
  };

  // ADD OR UPDATE SOCIAL LINK
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    const platform = form.platform.trim();
    const url = form.url.trim();

    if (!platform || !url) {
      setError("Please enter the platform and URL.");
      return;
    }

    if (!/^https?:\/\//i.test(url)) {
      setError("Please enter a valid URL beginning with https:// or http://");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        platform,
        url,
        sort_order: Number(form.sort_order) || 0
      };

      if (editingId !== null) {
        await adminApi(`/social-links/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });

        setMessage("Social link updated successfully.");
      } else {
        await adminApi("/social-links", {
          method: "POST",
          body: JSON.stringify(payload)
        });

        setMessage("Social link added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadSocialLinks();
    } catch (err) {
      setError(err.message || "Unable to save social link.");
    } finally {
      setSaving(false);
    }
  };

  // TOGGLE ACTIVE STATUS
  const toggleStatus = async (link) => {
    setError("");
    setMessage("");

    try {
      await adminApi(`/social-links/${link.id}/toggle`, {
        method: "PATCH"
      });

      setMessage(
        `${link.platform} status updated successfully.`
      );

      await loadSocialLinks();
    } catch (err) {
      setError(err.message || "Unable to update status.");
    }
  };

  // DELETE SOCIAL LINK
  const deleteLink = async (id, platform) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the ${platform} link?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await adminApi(`/social-links/${id}`, {
        method: "DELETE"
      });

      setMessage("Social link deleted successfully.");

      await loadSocialLinks();
    } catch (err) {
      setError(err.message || "Unable to delete social link.");
    }
  };

  // SEARCH
  const filteredLinks = links.filter((link) =>
    [link.platform, link.url].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  const activeCount = links.filter(
    (link) => link.is_active
  ).length;

  return (
    <div className="social-page">

      {/* PAGE HEADING */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">
            CRM MANAGEMENT
          </span>

          <h1>Social Links</h1>

          <p>
            Manage your company's social media profiles.
          </p>
        </div>

        <button
          className="social-add-button"
          onClick={openAddForm}
        >
          <Plus size={17} />
          Add Social Link
        </button>
      </div>

      {/* NOTIFICATIONS */}
      {error && (
        <div className="social-alert error">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {message && (
        <div className="social-alert success">
          <CheckCircle size={17} />
          {message}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="social-summary-grid">

        <div className="social-summary-card">
          <div className="summary-icon blue">
            <Share2 size={21} />
          </div>

          <div>
            <h2>{loading ? "—" : links.length}</h2>
            <p>Total Social Links</p>
          </div>
        </div>

        <div className="social-summary-card">
          <div className="summary-icon green">
            <CheckCircle size={21} />
          </div>

          <div>
            <h2>{loading ? "—" : activeCount}</h2>
            <p>Active Links</p>
          </div>
        </div>

        <div className="social-summary-card">
          <div className="summary-icon orange">
            <Globe size={21} />
          </div>

          <div>
            <h2>
              {loading ? "—" : links.length - activeCount}
            </h2>
            <p>Inactive Links</p>
          </div>
        </div>

      </div>

      {/* SEARCH TOOLBAR */}
      <div className="social-toolbar">

        <div className="social-search-box">
          <Search size={17} />

          <input
            type="text"
            placeholder="Search platform or URL..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="social-toolbar-right">
          <span>
            {filteredLinks.length} links found
          </span>

          <button
            className="social-refresh-button"
            onClick={loadSocialLinks}
            disabled={loading}
          >
            <RefreshCw
              size={15}
              className={loading ? "spinning" : ""}
            />
            Refresh
          </button>
        </div>

      </div>

      {/* SOCIAL LINKS TABLE */}
      <div className="social-table-card">

        {loading ? (
          <div className="social-empty">
            <RefreshCw size={25} className="spinning" />
            <p>Loading social links...</p>
          </div>
        ) : filteredLinks.length === 0 ? (
          <div className="social-empty">
            <Share2 size={38} />

            <h3>No social links found</h3>

            <p>
              Add your company's Instagram, Facebook,
              LinkedIn or other social profiles.
            </p>

            {links.length === 0 && (
              <button
                className="social-add-button"
                onClick={openAddForm}
              >
                <Plus size={17} />
                Add First Social Link
              </button>
            )}
          </div>
        ) : (
          <div className="social-table-scroll">

            <table className="social-table">

              <thead>
                <tr>
                  <th>PLATFORM</th>
                  <th>PROFILE URL</th>
                  <th>ORDER</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredLinks.map((link) => {
                  const PlatformIcon = getPlatformIcon(
                    link.platform
                  );

                  return (
                    <tr key={link.id}>

                      <td>
                        <div className="social-platform-cell">
                          <div className="social-platform-icon">
                            <PlatformIcon size={19} />
                          </div>

                          <strong>{link.platform}</strong>
                        </div>
                      </td>

                      <td>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="social-profile-link"
                        >
                          <span>{link.url}</span>
                          <ExternalLink size={13} />
                        </a>
                      </td>

                      <td>
                        {link.sort_order ?? 0}
                      </td>

                      <td>
                        <button
                          type="button"
                          className={`social-status ${
                            link.is_active
                              ? "active"
                              : "inactive"
                          }`}
                          onClick={() => toggleStatus(link)}
                        >
                          <span />
                          {link.is_active
                            ? "ACTIVE"
                            : "INACTIVE"}
                        </button>
                      </td>

                      <td>
                        <div className="social-action-buttons">

                          <button
                            type="button"
                            className="social-edit-button"
                            title="Edit"
                            onClick={() => openEditForm(link)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="social-delete-button"
                            title="Delete"
                            onClick={() =>
                              deleteLink(link.id, link.platform)
                            }
                          >
                            <Trash2 size={16} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>
        )}

      </div>

      {/* ADD / EDIT MODAL */}
      {showForm && (
        <div
          className="social-modal-backdrop"
          onClick={() => setShowForm(false)}
        >
          <div
            className="social-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="social-modal-header">
              <div>
                <span className="page-eyebrow">
                  SOCIAL MEDIA MANAGEMENT
                </span>

                <h2>
                  {editingId !== null
                    ? "Edit Social Link"
                    : "Add Social Link"}
                </h2>

                <p>
                  Enter your company's social media details.
                </p>
              </div>

              <button
                type="button"
                className="social-modal-close"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="social-form"
              onSubmit={handleSubmit}
            >

              <div className="social-form-group">
                <label htmlFor="platform">
                  Platform Name
                </label>

                <input
                  id="platform"
                  name="platform"
                  type="text"
                  placeholder="e.g. Instagram"
                  value={form.platform}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="social-form-group">
                <label htmlFor="url">
                  Social Media Profile URL
                </label>

                <input
                  id="url"
                  name="url"
                  type="url"
                  placeholder="https://www.instagram.com/yourprofile"
                  value={form.url}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="social-form-group">
                <label htmlFor="sort_order">
                  Display Order
                </label>

                <input
                  id="sort_order"
                  name="sort_order"
                  type="number"
                  min="0"
                  value={form.sort_order}
                  onChange={handleChange}
                />

                <small>
                  Lower numbers appear first.
                </small>
              </div>

              <label className="social-active-option">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={form.is_active}
                  onChange={handleChange}
                />

                <span>
                  <strong>Active</strong>
                  <small>
                    Display this social link on the public website.
                  </small>
                </span>
              </label>

              <div className="social-form-actions">

                <button
                  type="button"
                  className="social-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="social-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                    ? "Update Social Link"
                    : "Save Social Link"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
