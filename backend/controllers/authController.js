const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getEffectiveSchedule } = require("../utils/scheduleHelper");

// REGISTER
exports.register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      specialization,
      contactNumber,
      degreeQualification,
      workingExperience,
      medicalLicenseNumber
    } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "Name, email, password, and role are required." });
    }

    // Prevent public registration of privileged roles
    if (!["patient", "doctor"].includes(role)) {
      return res.status(403).json({ message: "Only patient or doctor registration is allowed." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: "User already exists" });
    }

    if (role === "doctor") {
      if (!specialization || !contactNumber || !degreeQualification || !workingExperience) {
        return res.status(400).json({ message: "All doctor profile details are required." });
      }
      if (!medicalLicenseNumber || !String(medicalLicenseNumber).trim()) {
        return res.status(400).json({ message: "Medical license / registration number is required." });
      }
      if (!req.file) {
        return res.status(400).json({ message: "Please upload a valid medical license or degree proof document." });
      }
    }

    const hashed = await bcrypt.hash(password, 10);

    const userData = {
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashed,
      role,
      isActive: true,
      verificationStatus: role === "doctor" ? "pending" : "approved"
    };

    if (role === "doctor") {
      userData.specialization = specialization;
      userData.contactNumber = String(contactNumber).trim();
      userData.degreeQualification = String(degreeQualification).trim();
      userData.workingExperience = String(workingExperience).trim();
      userData.medicalLicenseNumber = String(medicalLicenseNumber).trim();
      userData.verificationProofData = {
        data: req.file.buffer,
        contentType: req.file.mimetype,
        originalName: req.file.originalname
      };
    }

    const user = new User(userData);
    if (role === "doctor") {
      user.verificationProof = `/api/admin/doctors/${user._id}/proof`;
    }
    await user.save();

    res.json({
      message:
        role === "doctor"
          ? "Doctor registration submitted! Your credentials and proof are pending admin approval."
          : "User registered successfully!",
      pendingApproval: role === "doctor",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        verificationStatus: user.verificationStatus
      }
    });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ message: "Error registering user" });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ message: "Incorrect password" });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Your account has been suspended by the administrator."
      });
    }

    if (user.role === "doctor") {
      if (user.verificationStatus === "pending") {
        return res.status(403).json({
          message: "Your doctor application is pending admin approval. Please wait until your proof is verified."
        });
      }
      if (user.verificationStatus === "rejected") {
        return res.status(403).json({
          message: `Your doctor application was rejected.${user.rejectionReason ? ` Reason: ${user.rejectionReason}` : ""}`
        });
      }
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      message: "Login success",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        verificationStatus: user.verificationStatus || "approved",
        isActive: user.isActive !== false,
        specialization: user.specialization || null,
        contactNumber: user.contactNumber || null,
        degreeQualification: user.degreeQualification || null,
        workingExperience: user.workingExperience || null,
        profilePicture: user.profilePicture || null,
        schedule: getEffectiveSchedule(user)
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Login error" });
  }
};
