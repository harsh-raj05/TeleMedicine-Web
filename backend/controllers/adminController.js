const fs = require("fs");
const path = require("path");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const Review = require("../models/Review");
const Chat = require("../models/Chat");

const removeUploadedFileIfLocal = (fileUrl) => {
  if (!fileUrl || !fileUrl.startsWith("/uploads/")) return;
  const fullPath = path.join(__dirname, "..", fileUrl);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (err) {
      console.error("Failed to delete uploaded file:", err);
    }
  }
};

// Platform-wide statistics overview
exports.getOverview = async (req, res) => {
  try {
    const [
      totalPatients,
      totalDoctors,
      pendingDoctors,
      approvedDoctors,
      rejectedDoctors,
      suspendedUsers,
      totalAppointments,
      pendingAppointments,
      approvedAppointments,
      cancelledAppointments,
      totalReviews
    ] = await Promise.all([
      User.countDocuments({ role: "patient" }),
      User.countDocuments({ role: "doctor" }),
      User.countDocuments({ role: "doctor", verificationStatus: "pending" }),
      User.countDocuments({
        role: "doctor",
        verificationStatus: { $nin: ["pending", "rejected"] }
      }),
      User.countDocuments({ role: "doctor", verificationStatus: "rejected" }),
      User.countDocuments({ role: { $ne: "admin" }, isActive: false }),
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: "pending" }),
      Appointment.countDocuments({ status: "approved" }),
      Appointment.countDocuments({ status: "cancelled" }),
      Review.countDocuments()
    ]);

    res.json({
      stats: {
        totalPatients,
        totalDoctors,
        pendingDoctors,
        approvedDoctors,
        rejectedDoctors,
        suspendedUsers,
        totalAppointments,
        pendingAppointments,
        approvedAppointments,
        cancelledAppointments,
        totalReviews
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Error loading admin overview", error: err.message });
  }
};

// List all doctors (pending first) for verification & management
exports.getAllDoctors = async (req, res) => {
  try {
    const doctors = await User.find({ role: "doctor" })
      .select("-password")
      .sort({ createdAt: -1, _id: -1 });

    const priorityOrder = { pending: 0, approved: 1, rejected: 2 };
    const sorted = [...doctors].sort((a, b) => {
      const pA = priorityOrder[a.verificationStatus || "approved"] ?? 1;
      const pB = priorityOrder[b.verificationStatus || "approved"] ?? 1;
      if (pA !== pB) return pA - pB;
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    res.json({ doctors: sorted });
  } catch (err) {
    res.status(500).json({ message: "Error fetching doctors", error: err.message });
  }
};

// Stream a doctor's uploaded verification proof (MongoDB persistent buffer or legacy disk fallback)
exports.getDoctorProof = async (req, res) => {
  try {
    const doctor = await User.findById(req.params.id).select(
      "+verificationProofData verificationProof role name"
    );

    if (!doctor || doctor.role !== "doctor") {
      return res.status(404).json({ message: "Doctor account not found." });
    }

    if (doctor.verificationProofData?.data) {
      const rawData = doctor.verificationProofData.data;
      const fileBuffer = Buffer.isBuffer(rawData)
        ? rawData
        : Buffer.from(rawData.buffer || rawData);
      const contentType = doctor.verificationProofData.contentType || "application/octet-stream";
      const safeName = String(doctor.verificationProofData.originalName || "verification-proof").replace(/["\r\n]/g, "");
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
      return res.send(fileBuffer);
    }

    if (doctor.verificationProof && doctor.verificationProof.startsWith("/uploads/")) {
      const legacyPath = path.join(__dirname, "..", doctor.verificationProof);
      if (fs.existsSync(legacyPath)) {
        return res.sendFile(legacyPath);
      }
      return res.status(404).json({
        message:
          "This proof file was stored on temporary server disk before persistent storage was enabled and was cleared during a server restart."
      });
    }

    return res.status(404).json({ message: "No verification proof found for this doctor." });
  } catch (err) {
    res.status(500).json({ message: "Error retrieving proof document", error: err.message });
  }
};

// Approve or reject a doctor application
exports.verifyDoctor = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ message: "Invalid verification status." });
    }

    const doctor = await User.findById(req.params.id).select("-password");
    if (!doctor || doctor.role !== "doctor") {
      return res.status(404).json({ message: "Doctor account not found." });
    }

    doctor.verificationStatus = status;
    doctor.rejectionReason = status === "rejected" ? String(rejectionReason || "").trim() : "";
    if (status === "approved") {
      doctor.isActive = true;
    }

    await doctor.save();

    res.json({
      message: `Doctor ${status === "approved" ? "approved" : status === "rejected" ? "rejected" : "moved to pending"} successfully.`,
      doctor
    });
  } catch (err) {
    res.status(500).json({ message: "Error updating doctor verification", error: err.message });
  }
};

// List all non-admin users (patients & doctors)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: "admin" } })
      .select("-password")
      .sort({ createdAt: -1, _id: -1 });

    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: "Error fetching users", error: err.message });
  }
};

// Suspend or reactivate a user
exports.toggleUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    const targetUser = await User.findById(req.params.id).select("-password");

    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }
    if (targetUser.role === "admin") {
      return res.status(403).json({ message: "Administrator accounts cannot be suspended." });
    }

    targetUser.isActive = Boolean(isActive);
    await targetUser.save();

    res.json({
      message: `Account ${targetUser.isActive ? "activated" : "suspended"} successfully.`,
      user: targetUser
    });
  } catch (err) {
    res.status(500).json({ message: "Error updating user status", error: err.message });
  }
};

// Delete a user and clean up related appointments, reviews, chats, and uploaded files
exports.deleteUser = async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }
    if (targetUser.role === "admin") {
      return res.status(403).json({ message: "Administrator accounts cannot be deleted." });
    }

    removeUploadedFileIfLocal(targetUser.profilePicture);
    removeUploadedFileIfLocal(targetUser.verificationProof);

    await Promise.all([
      Appointment.deleteMany({ $or: [{ patient: targetUser._id }, { doctor: targetUser._id }] }),
      Review.deleteMany({ $or: [{ patient: targetUser._id }, { doctor: targetUser._id }] }),
      Chat.deleteMany({ $or: [{ sender: targetUser._id }, { receiver: targetUser._id }] }),
      User.findByIdAndDelete(targetUser._id)
    ]);

    res.json({ message: "User and associated records deleted successfully." });
  } catch (err) {
    res.status(500).json({ message: "Error deleting user", error: err.message });
  }
};

// List all appointments across the platform
exports.getAllAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate("patient", "name email")
      .populate("doctor", "name email specialization")
      .sort({ createdAt: -1, _id: -1 });

    res.json({ appointments });
  } catch (err) {
    res.status(500).json({ message: "Error fetching appointments", error: err.message });
  }
};

// Override any appointment status as admin
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["pending", "approved", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Invalid appointment status." });
    }

    const updated = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    )
      .populate("patient", "name email")
      .populate("doctor", "name email specialization");

    if (!updated) {
      return res.status(404).json({ message: "Appointment not found." });
    }

    res.json({ message: `Appointment marked as ${status}.`, appointment: updated });
  } catch (err) {
    res.status(500).json({ message: "Error updating appointment status", error: err.message });
  }
};

// Delete any appointment
exports.deleteAppointment = async (req, res) => {
  try {
    const deleted = await Appointment.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Appointment not found." });
    }

    await Review.deleteMany({ appointment: deleted._id });

    res.json({ message: "Appointment deleted successfully." });
  } catch (err) {
    res.status(500).json({ message: "Error deleting appointment", error: err.message });
  }
};

// List all reviews across the website
exports.getAllReviews = async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("patient", "name email")
      .populate("doctor", "name specialization")
      .sort({ createdAt: -1, _id: -1 });

    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ message: "Error fetching reviews", error: err.message });
  }
};

// Delete any review
exports.deleteReview = async (req, res) => {
  try {
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Review not found." });
    }

    res.json({ message: "Review removed successfully." });
  } catch (err) {
    res.status(500).json({ message: "Error removing review", error: err.message });
  }
};
