const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");
const {
  getOverview,
  getAllDoctors,
  getDoctorProof,
  verifyDoctor,
  getAllUsers,
  toggleUserStatus,
  deleteUser,
  getAllAppointments,
  updateAppointmentStatus,
  deleteAppointment,
  getAllReviews,
  deleteReview
} = require("../controllers/adminController");

// All admin routes require authentication + admin role
router.use(auth, adminAuth);

router.get("/overview", getOverview);

router.get("/doctors", getAllDoctors);
router.get("/doctors/:id/proof", getDoctorProof);
router.put("/doctors/:id/verify", verifyDoctor);

router.get("/users", getAllUsers);
router.put("/users/:id/status", toggleUserStatus);
router.delete("/users/:id", deleteUser);

router.get("/appointments", getAllAppointments);
router.put("/appointments/:id/status", updateAppointmentStatus);
router.delete("/appointments/:id", deleteAppointment);

router.get("/reviews", getAllReviews);
router.delete("/reviews/:id", deleteReview);

module.exports = router;
