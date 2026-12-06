const User = require("../models/User");
const path = require("path");
const fs = require("fs");
const { normalizeTimeSlot, getEffectiveSchedule } = require("../utils/scheduleHelper");

const formatProfileUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    specialization: user.specialization,
    contactNumber: user.contactNumber,
    degreeQualification: user.degreeQualification,
    workingExperience: user.workingExperience,
    profilePicture: user.profilePicture,
    schedule: getEffectiveSchedule(user)
});

// UPDATE PROFILE
exports.updateProfile = async (req, res) => {
    try {
        const { contactNumber, degreeQualification, workingExperience } = req.body;
        const userId = req.user.id;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Update fields if provided
        if (contactNumber !== undefined) user.contactNumber = contactNumber;
        if (degreeQualification !== undefined) user.degreeQualification = degreeQualification;
        if (workingExperience !== undefined) user.workingExperience = workingExperience;

        await user.save();

        res.json({
            message: "Profile updated successfully",
            user: formatProfileUser(user)
        });
    } catch (err) {
        console.error("Error updating profile:", err);
        res.status(500).json({ message: "Error updating profile" });
    }
};

// UPLOAD PROFILE PICTURE
exports.uploadProfilePicture = async (req, res) => {
    try {
        const userId = req.user.id;

        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Delete old profile picture if exists
        if (user.profilePicture) {
            const oldPath = path.join(__dirname, "..", user.profilePicture);
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }

        // Save new profile picture path
        user.profilePicture = `/uploads/${req.file.filename}`;
        await user.save();

        res.json({
            message: "Profile picture uploaded successfully",
            profilePicture: user.profilePicture,
            user: formatProfileUser(user)
        });
    } catch (err) {
        console.error("Error uploading profile picture:", err);
        res.status(500).json({ message: "Error uploading profile picture" });
    }
};

// GET PROFILE
exports.getProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await User.findById(userId).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({
            user: formatProfileUser(user)
        });
    } catch (err) {
        console.error("Error fetching profile:", err);
        res.status(500).json({ message: "Error fetching profile" });
    }
};

// UPDATE DOCTOR SCHEDULE
exports.updateSchedule = async (req, res) => {
    try {
        if (req.user.role !== "doctor") {
            return res.status(403).json({ message: "Only doctors can manage consultation schedules." });
        }

        const { workingDays, availableSlots, blockedDates, acceptingBookings } = req.body;
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const nextSchedule = {
            workingDays: Array.isArray(workingDays)
                ? [...new Set(workingDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
                : getEffectiveSchedule(user).workingDays,
            availableSlots: Array.isArray(availableSlots)
                ? [...new Set(availableSlots.map(normalizeTimeSlot).filter(Boolean))]
                : user.schedule?.availableSlots || null,
            blockedDates: Array.isArray(blockedDates)
                ? [...new Set(blockedDates.map((d) => String(d).trim()).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort()
                : getEffectiveSchedule(user).blockedDates,
            acceptingBookings: typeof acceptingBookings === "boolean"
                ? acceptingBookings
                : getEffectiveSchedule(user).acceptingBookings
        };

        user.schedule = nextSchedule;
        await user.save();

        res.json({
            message: "Consultation schedule updated successfully",
            schedule: getEffectiveSchedule(user),
            user: formatProfileUser(user)
        });
    } catch (err) {
        console.error("Error updating schedule:", err);
        res.status(500).json({ message: "Error updating schedule" });
    }
};
