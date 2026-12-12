const express = require("express");
const router = express.Router();
const { register, login } = require("../controllers/authController");
const User = require("../models/User");
const auth = require("../middleware/auth");
const uploadProof = require("../middleware/proofUploadMiddleware");

// Handle optional multipart upload for doctor verification proof
const handleProofUpload = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadProof.single("verificationProof")(req, res, (err) => {
      if (err) {
        return res.status(400).json({ message: err.message || "Invalid proof file." });
      }
      next();
    });
  }
  return next();
};

router.post("/register", handleProofUpload, register);
router.post("/login", login);

// Get only active & admin-approved doctors
router.get("/doctors", auth, async (req, res) => {
  const doctors = await User.find({
    role: "doctor",
    isActive: { $ne: false },
    verificationStatus: { $nin: ["pending", "rejected"] }
  }).select("-password");
  res.json(doctors);
});

module.exports = router;
