import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import bannerUpload from "../middleware/bannerUploadMiddleware.js";

import {
  getActiveBanners,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  toggleBannerStatus,
  reorderBanners,
} from "../controllers/heroBannerController.js";

const router = express.Router();

/* =====================================
   PUBLIC ROUTES
===================================== */

// Get active banners for public website
// Example: GET /api/hero-banners?page=home
router.get("/", getActiveBanners);

/* =====================================
   ADMIN ROUTES
===================================== */

// Get all banners (including inactive)
router.get("/admin", authMiddleware, getAllBanners);

// Create new banner
router.post(
  "/",
  authMiddleware,
  bannerUpload.single("image"),
  createBanner
);

// Reorder banners
router.patch("/reorder", authMiddleware, reorderBanners);

// Activate / deactivate banner
router.patch("/:id/toggle", authMiddleware, toggleBannerStatus);

// Update banner details / replace image
router.put(
  "/:id",
  authMiddleware,
  bannerUpload.single("image"),
  updateBanner
);

// Delete banner
router.delete("/:id", authMiddleware, deleteBanner);

export default router;