const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");

const {
  bookAppointment,
  getBookedSlots,
  getAppointmentsByUser,
  updateStatus,
  addPrescription,
  generatePrescriptionPDF,
  getPatientHistory,
  getConsultationDetails,
  startConsultation,
  endConsultation
} = require("../controllers/appointmentController");

//PDF
router.get("/prescription-pdf/:id", generatePrescriptionPDF);

// Protect ALL appointment routes
router.use(auth);

// Book appointment
router.post("/book", bookAppointment);

// Get booked slots for a doctor on a given date (must be before generic /:id)
router.get("/booked-slots", getBookedSlots);

// Get Patient History (Must be before generic /:id)
router.get("/patient-history/:patientId", getPatientHistory);

// Get all appointments for user (patient or doctor)
router.get("/:id", getAppointmentsByUser);

// Update status
router.put("/status/:id", updateStatus);

// Video consultation lifecycle
router.get("/:id/consultation", getConsultationDetails);
router.post("/:id/consultation/start", startConsultation);
router.post("/:id/consultation/end", endConsultation);

// Add prescription
// Add prescription
router.put("/prescription/:id", addPrescription);

module.exports = router;
