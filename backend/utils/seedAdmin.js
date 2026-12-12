const bcrypt = require("bcryptjs");
const User = require("../models/User");

const cleanEnv = (val) =>
  val ? String(val).trim().replace(/^["']|["']$/g, "") : "";

/**
 * Ensures an administrator account exists and stays synchronized with
 * ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME when configured in env vars.
 */
async function ensureAdminAccount() {
  try {
    const envEmail = cleanEnv(process.env.ADMIN_EMAIL).toLowerCase();
    const envPassword = cleanEnv(process.env.ADMIN_PASSWORD);
    const envName = cleanEnv(process.env.ADMIN_NAME);

    const existingAdmin = await User.findOne({ role: "admin" });

    // Case 1: Custom ADMIN_EMAIL (or ADMIN_PASSWORD) is explicitly configured
    if (envEmail || envPassword) {
      const targetEmail = envEmail || existingAdmin?.email || "admin@telehealth.com";
      const targetName = envName || existingAdmin?.name || "Platform Administrator";
      const passwordToUse = envPassword || "Admin@1234";

      const userWithTargetEmail = await User.findOne({ email: targetEmail });

      if (userWithTargetEmail) {
        userWithTargetEmail.role = "admin";
        userWithTargetEmail.isActive = true;
        userWithTargetEmail.verificationStatus = "approved";
        if (envName) userWithTargetEmail.name = envName;
        if (envPassword) {
          userWithTargetEmail.password = await bcrypt.hash(envPassword, 10);
        }
        await userWithTargetEmail.save();

        // Remove fallback default admin if a custom admin email is now active
        if (targetEmail !== "admin@telehealth.com") {
          await User.deleteOne({ email: "admin@telehealth.com", role: "admin" });
        }

        console.log(`Admin account synced (${targetEmail}).`);
        return;
      }

      if (existingAdmin) {
        existingAdmin.email = targetEmail;
        existingAdmin.name = targetName;
        existingAdmin.isActive = true;
        existingAdmin.verificationStatus = "approved";
        if (envPassword) {
          existingAdmin.password = await bcrypt.hash(envPassword, 10);
        }
        await existingAdmin.save();
        console.log(`Admin account updated to (${targetEmail}).`);
        return;
      }

      const hashedPassword = await bcrypt.hash(passwordToUse, 10);
      await User.create({
        name: targetName,
        email: targetEmail,
        password: hashedPassword,
        role: "admin",
        verificationStatus: "approved",
        isActive: true
      });
      console.log(`Configured admin account created (${targetEmail}).`);
      return;
    }

    // Case 2: No custom admin env vars configured — create fallback only if none exists
    if (existingAdmin) return;

    const hashedFallback = await bcrypt.hash("Admin@1234", 10);
    await User.create({
      name: "Platform Administrator",
      email: "admin@telehealth.com",
      password: hashedFallback,
      role: "admin",
      verificationStatus: "approved",
      isActive: true
    });
    console.log("Default admin account initialized (admin@telehealth.com).");
  } catch (err) {
    console.error("Error ensuring admin account:", err);
  }
}

module.exports = ensureAdminAccount;
