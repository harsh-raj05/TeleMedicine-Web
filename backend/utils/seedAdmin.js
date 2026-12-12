const bcrypt = require("bcryptjs");
const User = require("../models/User");

/**
 * Ensures at least one administrator account exists so the Admin Dashboard
 * is accessible on initial setup. Credentials can be configured via
 * ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME environment variables.
 */
async function ensureAdminAccount() {
  try {
    const existingAdmin = await User.findOne({ role: "admin" });
    if (existingAdmin) return;

    const adminEmail = (process.env.ADMIN_EMAIL || "admin@telehealth.com").trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || "Admin@1234";
    const adminName = process.env.ADMIN_NAME || "Platform Administrator";

    const existingWithEmail = await User.findOne({ email: adminEmail });
    if (existingWithEmail) {
      existingWithEmail.role = "admin";
      existingWithEmail.isActive = true;
      existingWithEmail.verificationStatus = "approved";
      await existingWithEmail.save();
      console.log(`Promoted existing account (${adminEmail}) to admin.`);
      return;
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
      verificationStatus: "approved",
      isActive: true
    });

    console.log(`Default admin account initialized (${adminEmail}).`);
  } catch (err) {
    console.error("Error ensuring admin account:", err);
  }
}

module.exports = ensureAdminAccount;
