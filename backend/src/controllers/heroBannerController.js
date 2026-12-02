import prisma from "../config/db.js";
import fs from "fs";
import path from "path";

const uploadDirectory = path.resolve("uploads/banners");

/* =========================
   HELPER: DELETE IMAGE FILE
========================= */
const deleteImageFile = (imagePath) => {
  if (!imagePath) return;

  const filename = path.basename(imagePath);
  const fullPath = path.join(uploadDirectory, filename);

  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
};

/* =========================
   GET ACTIVE BANNERS (PUBLIC)
========================= */
export const getActiveBanners = async (req, res) => {
  try {
    const { page } = req.query;

    const banners = await prisma.heroBanner.findMany({
      where: {
        is_active: true,
        ...(page ? { page } : {}),
      },
      orderBy: [
        { page: "asc" },
        { sort_order: "asc" },
      ],
    });

    return res.status(200).json(banners);
  } catch (error) {
    console.error("Get active banners error:", error);

    return res.status(500).json({
      message: "Failed to fetch active banners",
    });
  }
};

/* =========================
   GET ALL BANNERS (ADMIN)
========================= */
export const getAllBanners = async (req, res) => {
  try {
    const { page } = req.query;

    const banners = await prisma.heroBanner.findMany({
      where: page ? { page } : undefined,
      orderBy: [
        { page: "asc" },
        { sort_order: "asc" },
      ],
    });

    return res.status(200).json(banners);
  } catch (error) {
    console.error("Get all banners error:", error);

    return res.status(500).json({
      message: "Failed to fetch banners",
    });
  }
};

/* =========================
   CREATE BANNER
========================= */
export const createBanner = async (req, res) => {
  try {
    const { page, title, sort_order } = req.body;

    if (!page) {
      return res.status(400).json({
        message: "Page is required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Banner image is required",
      });
    }

    const image = `/uploads/banners/${req.file.filename}`;

    const banner = await prisma.heroBanner.create({
      data: {
        page,
        title: title || "",
        image,
        sort_order: sort_order ? Number(sort_order) : 1,
        is_active: true,
      },
    });

    return res.status(201).json({
      message: "Banner created successfully",
      banner,
    });
  } catch (error) {
    console.error("Create banner error:", error);

    // Remove uploaded image if database creation fails
    if (req.file) {
      deleteImageFile(`/uploads/banners/${req.file.filename}`);
    }

    return res.status(500).json({
      message: "Failed to create banner",
    });
  }
};

/* =========================
   UPDATE BANNER
========================= */
export const updateBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const { page, title, sort_order, is_active } = req.body;

    const bannerId = Number(id);

    if (!Number.isInteger(bannerId)) {
      return res.status(400).json({
        message: "Invalid banner ID",
      });
    }

    const existingBanner = await prisma.heroBanner.findUnique({
      where: { id: bannerId },
    });

    if (!existingBanner) {
      return res.status(404).json({
        message: "Banner not found",
      });
    }

    const updateData = {};

    if (page !== undefined) updateData.page = page;
    if (title !== undefined) updateData.title = title;

    if (sort_order !== undefined) {
      updateData.sort_order = Number(sort_order);
    }

    if (is_active !== undefined) {
      updateData.is_active =
        is_active === true || is_active === "true";
    }

    if (req.file) {
      updateData.image = `/uploads/banners/${req.file.filename}`;
    }

    const updatedBanner = await prisma.heroBanner.update({
      where: { id: bannerId },
      data: updateData,
    });

    // Delete old image only after successful database update
    if (req.file && existingBanner.image) {
      deleteImageFile(existingBanner.image);
    }

    return res.status(200).json({
      message: "Banner updated successfully",
      banner: updatedBanner,
    });
  } catch (error) {
    console.error("Update banner error:", error);

    // Clean up newly uploaded image if update fails
    if (req.file) {
      deleteImageFile(`/uploads/banners/${req.file.filename}`);
    }

    return res.status(500).json({
      message: "Failed to update banner",
    });
  }
};

/* =========================
   DELETE BANNER
========================= */
export const deleteBanner = async (req, res) => {
  try {
    const bannerId = Number(req.params.id);

    if (!Number.isInteger(bannerId)) {
      return res.status(400).json({
        message: "Invalid banner ID",
      });
    }

    const banner = await prisma.heroBanner.findUnique({
      where: { id: bannerId },
    });

    if (!banner) {
      return res.status(404).json({
        message: "Banner not found",
      });
    }

    await prisma.heroBanner.delete({
      where: { id: bannerId },
    });

    deleteImageFile(banner.image);

    return res.status(200).json({
      message: "Banner deleted successfully",
    });
  } catch (error) {
    console.error("Delete banner error:", error);

    return res.status(500).json({
      message: "Failed to delete banner",
    });
  }
};

/* =========================
   TOGGLE ACTIVE STATUS
========================= */
export const toggleBannerStatus = async (req, res) => {
  try {
    const bannerId = Number(req.params.id);

    if (!Number.isInteger(bannerId)) {
      return res.status(400).json({
        message: "Invalid banner ID",
      });
    }

    const banner = await prisma.heroBanner.findUnique({
      where: { id: bannerId },
    });

    if (!banner) {
      return res.status(404).json({
        message: "Banner not found",
      });
    }

    const updatedBanner = await prisma.heroBanner.update({
      where: { id: bannerId },
      data: {
        is_active: !banner.is_active,
      },
    });

    return res.status(200).json({
      message: `Banner ${updatedBanner.is_active ? "activated" : "deactivated"} successfully`,
      banner: updatedBanner,
    });
  } catch (error) {
    console.error("Toggle banner status error:", error);

    return res.status(500).json({
      message: "Failed to update banner status",
    });
  }
};

/* =========================
   REORDER BANNERS
========================= */
export const reorderBanners = async (req, res) => {
  try {
    const { banners } = req.body;

    if (!Array.isArray(banners) || banners.length === 0) {
      return res.status(400).json({
        message: "A valid banners array is required",
      });
    }

    await prisma.$transaction(
      banners.map((banner) =>
        prisma.heroBanner.update({
          where: {
            id: Number(banner.id),
          },
          data: {
            sort_order: Number(banner.sort_order),
          },
        })
      )
    );

    return res.status(200).json({
      message: "Banners reordered successfully",
    });
  } catch (error) {
    console.error("Reorder banners error:", error);

    return res.status(500).json({
      message: "Failed to reorder banners",
    });
  }
};