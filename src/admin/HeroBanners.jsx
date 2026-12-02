import React, { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  Save,
  ImagePlus,
} from "lucide-react";

import "./HeroBanners.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const PAGE_SLOTS = { home: 3, about: 3, services: 3, careers: 2, contact: 1 };
const PAGE_LABELS = { home: "Home", about: "About", services: "Services", careers: "Careers", contact: "Contact" };
const emptyForm = {
  page: "home", title: "", subtitle: "", image: "", imageFile: null,
  button_text: "", button_link: "", sort_order: 1, is_active: true,
};

/* =====================================================
   EMPTY FORM
===================================================== */

/* =====================================================
   COMPONENT
===================================================== */

export default function HeroBanners() {
  const [banners, setBanners] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const [previewBanner, setPreviewBanner] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  /* =====================================================
     LOAD BANNERS FROM BACKEND
  ===================================================== */
  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}`,
  });

  const getImageUrl = (image) => {
    if (!image) return "";
    if (/^https?:\/\//i.test(image)) return image;
    return `${API_BASE}${image.startsWith("/") ? image : `/${image}`}`;
  };

  const loadBanners = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/hero-banners/admin`, {
        headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error("Failed to load banners");
      const result = await response.json();
      const list = Array.isArray(result) ? result : (result.banners || result.data || []);
      setBanners(list.map((item) => ({
        ...item,
        image: getImageUrl(item.image),
        page: item.page || "home",
        subtitle: item.subtitle || "",
        button_text: item.button_text || "",
        button_link: item.button_link || "",
        sort_order: Number(item.sort_order) || 1,
        is_active: item.is_active !== false,
      })));
    } catch (error) {
      console.error("Error loading hero banners:", error);
      alert("Unable to load banners from the backend. Check your server and admin login.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadBanners(); }, []);

  /* =====================================================
     SORT BANNERS
  ===================================================== */

  const sortedBanners = [...banners].sort((a, b) => {
    const pageCompare = String(a.page || "").localeCompare(String(b.page || ""));
    return pageCompare || Number(a.sort_order) - Number(b.sort_order);
  });

  /* =====================================================
     STATISTICS
  ===================================================== */

  const activeCount = banners.filter(
    (banner) => banner.is_active
  ).length;

  /* =====================================================
     ADD BANNER
  ===================================================== */

  const openAddForm = () => {
    setEditingId(null);

    setForm({ ...emptyForm, page: "home", sort_order: 1 });
    setSelectedCategory("All");
    setShowForm(true);
  };

  /* =====================================================
     EDIT BANNER
  ===================================================== */

  const handleEdit = (banner) => {
    setEditingId(banner.id);

    setForm({
      page: banner.page || "home",
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      image: banner.image || "",
      imageFile: null,
      button_text: banner.button_text || "",
      button_link: banner.button_link || "",
      sort_order: banner.sort_order ?? 1,
      is_active: banner.is_active ?? true,
    });

    setSelectedCategory("All");
    setShowForm(true);
  };

  /* =====================================================
     CLOSE FORM
  ===================================================== */

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  /* =====================================================
     SAVE / UPLOAD BANNER TO BACKEND
  ===================================================== */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return alert("Please enter a banner title.");
    if (editingId === null && !form.imageFile) return alert("Please upload an image.");
    setSaving(true);
    try {
      const payload = new FormData();
      payload.append("page", form.page);
      payload.append("title", form.title.trim());
      payload.append("sort_order", String(Number(form.sort_order) || 1));
      payload.append("is_active", String(Boolean(form.is_active)));
      payload.append("subtitle", form.subtitle.trim());
      payload.append("button_text", form.button_text.trim());
      payload.append("button_link", form.button_link.trim());
      if (form.imageFile) payload.append("image", form.imageFile);

      const isEdit = editingId !== null;
      const url = isEdit ? `${API_BASE}/api/hero-banners/${editingId}` : `${API_BASE}/api/hero-banners`;
      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: getAuthHeaders(),
        body: payload,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || result.error || "Could not save banner");
      await loadBanners();
      closeForm();
    } catch (error) {
      console.error(error);
      alert(error.message || "Error saving banner.");
    } finally {
      setSaving(false);
    }
  };

  /* =====================================================
     DELETE BANNER
  ===================================================== */
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this banner?")) return;
    try {
      const response = await fetch(`${API_BASE}/api/hero-banners/${id}`, {
        method: "DELETE", headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error("Delete failed");
      await loadBanners();
      if (editingId === id) closeForm();
    } catch (error) {
      alert(error.message || "Unable to delete banner.");
    }
  };

  /* =====================================================
     ENABLE / DISABLE BANNER
  ===================================================== */
  const handleToggle = async (banner) => {
    try {
      const response = await fetch(`${API_BASE}/api/hero-banners/${banner.id}/toggle`, {
        method: "PATCH", headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error("Could not change banner status");
      await loadBanners();
      setForm((prev) => editingId === banner.id ? { ...prev, is_active: !banner.is_active } : prev);
    } catch (error) {
      alert(error.message);
    }
  };

  /* =====================================================
     CHANGE BANNER ORDER
  ===================================================== */
  const handleMove = async (banner, direction) => {
    const ordered = banners.filter((b) => b.page === banner.page).sort((a,b) => Number(a.sort_order)-Number(b.sort_order));
    const index = ordered.findIndex((item) => item.id === banner.id);
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    const updated = ordered.map((item, i) => ({ id: item.id, sort_order: i + 1 }));
    try {
      const response = await fetch(`${API_BASE}/api/hero-banners/reorder`, {
        method: "PATCH", headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ banners: updated }),
      });
      if (!response.ok) throw new Error("Could not reorder banners");
      await loadBanners();
    } catch (error) { alert(error.message); }
  };

  /* =====================================================
     UI
  ===================================================== */

  return (
    <div className="hero-banners-page">

      {/* PAGE HEADER */}
      <div className="hero-page-header">
        <div>
          <span className="hero-page-eyebrow">
            WEBSITE MANAGEMENT
          </span>

          <h1>Hero Banners</h1>

          <p>
            Manage hero banners for each website page.
          </p>
        </div>

        <button
          className="hero-add-button"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Banner
        </button>
      </div>

      {/* STATISTICS */}
      <div className="hero-stats">

        <div className="hero-stat-card">
          <span>Total Banners</span>
          <strong>{banners.length}</strong>
        </div>

        <div className="hero-stat-card">
          <span>Active Banners</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="hero-stat-card">
          <span>Inactive Banners</span>
          <strong>
            {banners.length - activeCount}
          </strong>
        </div>

      </div>

      {/* BANNER LIST */}
      <div className="hero-banner-list">

        {loading ? (
          <div className="hero-empty-state"><h3>Loading banners...</h3></div>
        ) : sortedBanners.length === 0 ? (
          <div className="hero-empty-state">

            <ImagePlus size={45} />

            <h3>No banners available</h3>

            <p>
              Add your first hero banner to get started.
            </p>

            <button
              className="hero-add-button"
              onClick={openAddForm}
            >
              <Plus size={18} />
              Add Banner
            </button>

          </div>
        ) : (
          sortedBanners.map((banner, index) => (
            <div
              className="hero-banner-card"
              key={banner.id}
            >

              {/* IMAGE */}
              <div className="hero-banner-thumbnail">

                <img
                  src={banner.image}
                  alt={banner.title}
                />

                <span
                  className={`hero-status-badge ${
                    banner.is_active
                      ? "active"
                      : "inactive"
                  }`}
                >
                  {banner.is_active
                    ? "Active"
                    : "Inactive"}
                </span>

              </div>

              {/* CONTENT */}
              <div className="hero-banner-content">

                <div className="hero-banner-heading">
                  <div>

                    <span className="hero-banner-order">
                      {PAGE_LABELS[banner.page] || banner.page} · Banner {banner.sort_order}
                    </span>

                    <h3>{banner.title}</h3>

                  </div>
                </div>

                <p className="hero-banner-subtitle">
                  {banner.subtitle}
                </p>

                <div className="hero-banner-meta">

                  <span>
                    Page: {PAGE_LABELS[banner.page] || banner.page}
                  </span>
                  <span>Position: {banner.sort_order}</span>

                  {banner.button_text && (
                    <span>
                      Button: {banner.button_text}
                    </span>
                  )}

                </div>

                {/* ONLY EDIT BUTTON */}
                <div className="hero-banner-actions">

                  <button
                    className="hero-edit-button"
                    onClick={() => handleEdit(banner)}
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                </div>

              </div>

            </div>
          ))
        )}

      </div>

      {/* =================================================
          ADD / EDIT MODAL
      ================================================= */}

      {showForm && (
        <div
          className="hero-modal-overlay"
          onClick={closeForm}
        >

          <div
            className="hero-modal"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL HEADER */}
            <div className="hero-modal-header">

              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Hero Banner"
                    : "Add Hero Banner"}
                </h2>

                <p>
                  Manage banner content, image, and visibility.
                </p>
              </div>

              <button
                className="hero-modal-close"
                onClick={closeForm}
                type="button"
              >
                <X size={21} />
              </button>

            </div>

            {/* EDIT ACTIONS */}
            {editingId !== null && (
              <div className="hero-edit-actions">

                {/* PREVIEW */}
                <button
                  type="button"
                  className="hero-modal-action preview"
                  onClick={() =>
                    setPreviewBanner({
                      ...form,
                      id: editingId,
                    })
                  }
                >
                  <Eye size={16} />
                  Preview
                </button>

                {/* ENABLE / DISABLE */}
                <button
                  type="button"
                  className={`hero-modal-action toggle ${
                    form.is_active
                      ? "disable"
                      : "enable"
                  }`}
                  onClick={() => {
                    const banner = banners.find(
                      (item) =>
                        item.id === editingId
                    );

                    if (banner) {
                      handleToggle(banner);
                    }
                  }}
                >

                  {form.is_active ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}

                  {form.is_active
                    ? "Disable"
                    : "Enable"}

                </button>

                {/* DELETE */}
                <button
                  type="button"
                  className="hero-modal-action delete"
                  onClick={() =>
                    handleDelete(editingId)
                  }
                >
                  <Trash2 size={16} />
                  Delete
                </button>

              </div>
            )}

            {/* FORM */}
            <form
              className="hero-banner-form"
              onSubmit={handleSubmit}
            >

              {/* PAGE AND SLOT */}
              <div className="hero-form-group">
                <label>Website Page *</label>
                <select value={form.page} onChange={(e) => {
                  const page = e.target.value;
                  setForm({ ...form, page, sort_order: 1 });
                }} required>
                  {Object.entries(PAGE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div className="hero-form-group">
                <label>Banner Position *</label>
                <select value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} required>
                  {Array.from({ length: PAGE_SLOTS[form.page] || 1 }, (_, i) => i + 1).map((slot) => <option key={slot} value={slot}>Banner {slot}</option>)}
                </select>
              </div>

              {/* TITLE */}
              <div className="hero-form-group">

                <label>Banner Title *</label>

                <input
                  type="text"
                  placeholder="Enter banner title"
                  value={form.title}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      title: e.target.value,
                    })
                  }
                  required
                />

              </div>

              {/* SUBTITLE */}
              <div className="hero-form-group">

                <label>Subtitle / Description</label>

                <textarea
                  rows="4"
                  placeholder="Enter banner description"
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      subtitle: e.target.value,
                    })
                  }
                />

              </div>

              {/* IMAGE UPLOAD */}
              <div className="hero-form-group">
                <label>{editingId !== null ? "Replace Banner Image (optional)" : "Upload Banner Image *"}</label>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 10 * 1024 * 1024) { alert("Image must be 10 MB or smaller."); e.target.value = ""; return; }
                  setForm({ ...form, imageFile: file, image: URL.createObjectURL(file) });
                }} />
                <small>Supported: JPG, PNG, WEBP, GIF · Maximum 10 MB</small>
              </div>

              {/* SELECTED IMAGE PREVIEW */}
              {form.image && (
                <div className="hero-selected-image">

                  <label>Selected Image Preview</label>

                  <img
                    src={form.image}
                    alt="Selected banner"
                  />

                </div>
              )}

              {/* BUTTON TEXT */}
              <div className="hero-form-group">

                <label>Button Text</label>

                <input
                  type="text"
                  placeholder="Explore our services"
                  value={form.button_text}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      button_text: e.target.value,
                    })
                  }
                />

              </div>

              {/* BUTTON LINK */}
              <div className="hero-form-group">

                <label>Button Link</label>

                <input
                  type="text"
                  placeholder="/services"
                  value={form.button_link}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      button_link: e.target.value,
                    })
                  }
                />

              </div>

              {/* ACTIVE STATUS */}
              <label className="hero-active-checkbox">

                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      is_active: e.target.checked,
                    })
                  }
                />

                <span>
                  Display this banner on the website
                </span>

              </label>

              {/* FOOTER BUTTONS */}
              <div className="hero-form-footer">

                <button
                  type="button"
                  className="hero-cancel-button"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hero-save-button"
                  disabled={saving}
                >

                  <Save size={17} />

                  {editingId !== null
                    ? "Save Changes"
                    : "Add Banner"}

                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* =================================================
          PREVIEW MODAL
      ================================================= */}

      {previewBanner && (
        <div
          className="hero-preview-overlay"
          onClick={() => setPreviewBanner(null)}
        >

          <div
            className="hero-preview-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="hero-preview-close"
              onClick={() => setPreviewBanner(null)}
            >
              <X size={22} />
            </button>

            <div
              className="hero-preview-banner"
              style={{
                backgroundImage: `url("${previewBanner.image}")`,
              }}
            >

              <div className="hero-preview-content">

                <h1>{previewBanner.title}</h1>

                <p>{previewBanner.subtitle}</p>

                {previewBanner.button_text && (
                  <button className="hero-preview-cta">
                    {previewBanner.button_text}
                  </button>
                )}

              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}