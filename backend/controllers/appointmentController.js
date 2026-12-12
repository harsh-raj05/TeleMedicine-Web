const jwt = require("jsonwebtoken");
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const PDFDocument = require("pdfkit");
const { normalizeTimeSlot, checkDateAvailability } = require("../utils/scheduleHelper");

exports.bookAppointment = async (req, res) => {
  try {
    const { patient, doctor, date, time, reason } = req.body;

    if (!patient || !doctor || !date || !time || !reason) {
      return res.status(400).json({ message: "All appointment fields are required." });
    }

    const requestedTime = normalizeTimeSlot(time);

    // Check doctor's availability schedule & verification status
    const doctorDoc = await User.findById(doctor).select("schedule role isActive verificationStatus");
    if (!doctorDoc || doctorDoc.role !== "doctor") {
      return res.status(404).json({ message: "Selected doctor was not found." });
    }
    if (doctorDoc.isActive === false || ["pending", "rejected"].includes(doctorDoc.verificationStatus)) {
      return res.status(403).json({ message: "Selected doctor is not verified or currently inactive." });
    }

    const availability = checkDateAvailability(doctorDoc, date);
    if (!availability.available) {
      return res.status(400).json({ message: availability.reason });
    }

    if (
      availability.schedule.hasCustomSlots &&
      !availability.schedule.availableSlots.includes(requestedTime)
    ) {
      return res.status(400).json({
        message: "The selected time slot is outside the doctor's available schedule."
      });
    }

    // Check if the doctor already has a pending or approved appointment at this date & time
    const existingAppointments = await Appointment.find({
      doctor,
      date,
      status: { $in: ["pending", "approved"] }
    }).select("time");

    const isTaken = existingAppointments.some(
      (apt) => normalizeTimeSlot(apt.time) === requestedTime
    );

    if (isTaken) {
      return res.status(409).json({
        message: "This time slot is already booked for the selected doctor. Please choose another time."
      });
    }

    const appointment = await Appointment.create({
      patient,
      doctor,
      date,
      time: requestedTime,
      reason
    });

    res.json({
      message: "Appointment booked",
      appointment
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get booked time slots & schedule availability for a specific doctor on a specific date
exports.getBookedSlots = async (req, res) => {
  try {
    const { doctor, date } = req.query;

    if (!doctor || !date) {
      return res.status(400).json({ message: "Doctor and date query parameters are required." });
    }

    const [doctorDoc, appointments] = await Promise.all([
      User.findById(doctor).select("schedule"),
      Appointment.find({
        doctor,
        date,
        status: { $in: ["pending", "approved"] }
      }).select("time -_id")
    ]);

    const availability = checkDateAvailability(doctorDoc, date);
    const bookedSlots = [...new Set(appointments.map((apt) => normalizeTimeSlot(apt.time)))];

    res.json({
      bookedSlots,
      isUnavailableDay: !availability.available,
      unavailableReason: availability.reason,
      availableSlots: availability.schedule.hasCustomSlots
        ? availability.schedule.availableSlots
        : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAppointmentsByUser = async (req, res) => {
  try {
    const userId = req.params.id;

    const appointments = await Appointment.find({
      $or: [{ patient: userId }, { doctor: userId }]
    })
      .populate("patient doctor", "name email role")
      .sort({ createdAt: -1, _id: -1 });

    res.json({ appointments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const updated = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    res.json({
      message: "Status updated",
      updated
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// ADD PRESCRIPTION TO APPOINTMENT
exports.addPrescription = async (req, res) => {
  try {
    const appointmentId = req.params.id;

    const updated = await Appointment.findByIdAndUpdate(
      appointmentId,
      {
        prescription: {
          symptoms: req.body.symptoms,
          diagnosis: req.body.diagnosis,
          medicines: req.body.medicines,
          instructions: req.body.instructions
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    res.json({
      message: "Prescription saved successfully",
      appointment: updated
    });

  } catch (err) {
    console.error("Prescription Error:", err);
    res.status(500).json({ error: err.message });
  }
};


// Generate Prescription PDF
exports.generatePrescriptionPDF = async (req, res) => {
  try {
    const token = req.query.token;

    if (!token) {
      return res.status(401).json({ message: "Token missing in URL" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ message: "Invalid token" });
    }

    const appointment = await Appointment.findById(req.params.id)
      .populate("patient doctor");

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    // Create PDF
    const doc = new PDFDocument();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=prescription.pdf");

    doc.pipe(res);

    doc.fontSize(20).text("TeleHealth Prescription", { underline: true });
    doc.moveDown();

    doc.fontSize(14).text(`Doctor: ${appointment.doctor.name}`);
    doc.text(`Patient: ${appointment.patient.name}`);
    doc.text(`Date: ${appointment.date}`);
    doc.text(`Time: ${appointment.time}`);
    doc.moveDown();

    doc.text("Symptoms:", { bold: true });
    doc.text(appointment.prescription.symptoms || "Not provided");
    doc.moveDown();

    doc.text("Diagnosis:");
    doc.text(appointment.prescription.diagnosis || "Not provided");
    doc.moveDown();

    doc.text("Medicines:");
    doc.text(appointment.prescription.medicines || "Not provided");
    doc.moveDown();

    doc.text("Instructions:");
    doc.text(appointment.prescription.instructions || "Not provided");

    doc.end();

  } catch (err) {
    res.status(500).json({ message: "Error generating PDF", error: err.message });
  }
};

// GET PATIENT HISTORY (All approved past appointments)
exports.getPatientHistory = async (req, res) => {
  try {
    const { patientId } = req.params;

    const history = await Appointment.find({
      patient: patientId,
      status: "approved"
    })
      .populate("doctor", "name specialization")
      .sort({ date: -1, time: -1 });

    res.json({ history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};