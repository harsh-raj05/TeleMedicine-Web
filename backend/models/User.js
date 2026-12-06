const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ["patient", "doctor", "admin", "healthworker"],
    default: "patient"
  },
  specialization: {
    type: String,
    enum: [
      "general-physician",
      "dermatologist",
      "cardiologist",
      "dentist",
      "orthopedic",
      "neurologist",
      "pediatrician",
      "gynecologist",
      "psychiatrist",
      "ophthalmologist",
      "ent-specialist",
      "pulmonologist",
      "gastroenterologist"
    ],
    default: null
  },
  // Doctor-specific profile fields
  contactNumber: {
    type: String,
    default: null
  },
  degreeQualification: {
    type: String,
    default: null
  },
  workingExperience: {
    type: String,
    default: null
  },
  profilePicture: {
    type: String,
    default: null
  },
  schedule: {
    workingDays: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6]
    },
    availableSlots: {
      type: [String],
      default: null
    },
    blockedDates: {
      type: [String],
      default: []
    },
    acceptingBookings: {
      type: Boolean,
      default: true
    }
  }
});

module.exports = mongoose.model("User", userSchema);
