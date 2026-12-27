const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  date: {
    type: String,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  reason: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ["pending", "approved", "cancelled"],
    default: "pending"
  },
  consultationStatus: {
    type: String,
    enum: ["scheduled", "waiting", "in_progress", "completed"],
    default: "scheduled"
  },
  consultationStartedAt: {
    type: Date,
    default: null
  },
  consultationEndedAt: {
    type: Date,
    default: null
  },

  // NEW: Prescription field
  prescription: {
    symptoms: { type: String, default: "" },
    diagnosis: { type: String, default: "" },
    medicines: { type: String, default: "" },
    instructions: { type: String, default: "" }
  }

}, { timestamps: true });

module.exports = mongoose.model("Appointment", appointmentSchema);
