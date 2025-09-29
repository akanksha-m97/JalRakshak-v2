const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());

// Storage for uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// Route to handle hazard reports
app.post("/report", upload.fields([{ name: "photo" }, { name: "video" }]), (req, res) => {
  const { description, hazardType, lat, lng } = req.body;
  const photo = req.files["photo"] ? req.files["photo"][0].filename : null;
  const video = req.files["video"] ? req.files["video"][0].filename : null;

  console.log("New Report Received:");
  console.log({ description, hazardType, lat, lng, photo, video });

  res.json({ message: "Hazard report submitted successfully!" });
});

// Start server
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
