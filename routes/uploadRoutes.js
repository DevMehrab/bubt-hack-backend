import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import Upload from "../models/Upload.js";

const router = express.Router();

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_KEY,
  api_secret: process.env.CLOUD_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "uploads",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});

const upload = multer({ storage });

// UPLOAD ROUTE
router.post("/upload", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file provided" });

    // Convert buffer → base64 string
    const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString(
      "base64"
    )}`;

    // upload to cloudinary
    const result = await cloudinary.uploader.upload(base64, {
      folder: "uploads",
    });

    // save to database
    const newUpload = await Upload.create({
      imageUrl: result.secure_url,
      uploadedBy: req.body.userId,
      linkedTo: req.body.linkedTo || "none",
      itemId: req.body.itemId || null,
    });

    res.status(201).json({
      message: "Uploaded successfully",
      data: newUpload,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
});

// LINK ROUTE
router.post("/link", async (req, res) => {
  try {
    const { uploadId, linkedTo, itemId } = req.body;

    const updated = await Upload.findByIdAndUpdate(
      uploadId,
      { linkedTo, itemId },
      { new: true }
    );

    res.json(updated);
  } catch (err) {
    console.error("LINKING ERROR:", err);
    res.status(500).json({ message: "Failed to link file" });
  }
});

export default router;
