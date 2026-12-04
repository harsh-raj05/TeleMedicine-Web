import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import WaitNotice from "../components/WaitNotice";
import { useToast } from "../context/ToastContext";

const SPECIALIZATIONS = [
  { value: "general-physician", label: "General Physician" },
  { value: "dermatologist", label: "Dermatologist (Skin)" },
  { value: "cardiologist", label: "Cardiologist (Heart)" },
  { value: "dentist", label: "Dentist (Teeth)" },
  { value: "orthopedic", label: "Orthopedic (Bones/Joints)" },
  { value: "neurologist", label: "Neurologist (Brain/Nerves)" },
  { value: "pediatrician", label: "Pediatrician (Children)" },
  { value: "gynecologist", label: "Gynecologist (Women's Health)" },
  { value: "psychiatrist", label: "Psychiatrist (Mental Health)" },
  { value: "ophthalmologist", label: "Ophthalmologist (Eyes)" },
  { value: "ent-specialist", label: "ENT Specialist (Ear/Nose/Throat)" },
  { value: "pulmonologist", label: "Pulmonologist (Lungs)" },
  { value: "gastroenterologist", label: "Gastroenterologist (Digestive)" },
];

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
    specialization: "",
    contactNumber: "",
    degreeQualification: "",
    workingExperience: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const navigate = useNavigate();
  const { showToast } = useToast();

  const validate = () => {
    const errs = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const nameRegex = /^[a-zA-Z\s.'-]+$/;

    // Full Name validation
    if (!form.name || !form.name.trim()) {
      errs.name = "Full name is required";
    } else if (form.name.trim().length < 2) {
      errs.name = "Name must be at least 2 characters long";
    } else if (!nameRegex.test(form.name.trim())) {
      errs.name = "Please enter a valid name (letters and spaces only)";
    }

    // Email validation
    if (!form.email || !form.email.trim()) {
      errs.email = "Email is required";
    } else if (!emailRegex.test(form.email.trim())) {
      errs.email = "Please enter a valid email address (e.g. user@example.com)";
    }

    // Password validation
    if (!form.password) {
      errs.password = "Password is required";
    } else if (form.password.length < 6) {
      errs.password = "Password must be at least 6 characters long";
    }

    // Role validation
    if (!form.role) {
      errs.role = "Please select a role";
    }

    // Doctor profile validation
    if (form.role === "doctor") {
      if (!form.specialization) {
        errs.specialization = "Please select a specialization";
      }
      if (!form.contactNumber || !form.contactNumber.trim()) {
        errs.contactNumber = "Contact number is required";
      } else if (!/^[0-9+\-\s()]{7,15}$/.test(form.contactNumber.trim())) {
        errs.contactNumber = "Please enter a valid contact number (7-15 digits)";
      }
      if (!form.degreeQualification || !form.degreeQualification.trim()) {
        errs.degreeQualification = "Degree qualification is required (e.g., MBBS, MD)";
      }
      if (!form.workingExperience || !form.workingExperience.trim()) {
        errs.workingExperience = "Working experience is required (e.g., 5 years)";
      }
    }

    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (errorMessage) {
      setErrorMessage("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    // Prepare data - only include doctor fields if doctor
    const submitData = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    };

    if (form.role === "doctor") {
      submitData.specialization = form.specialization;
      submitData.contactNumber = form.contactNumber.trim();
      submitData.degreeQualification = form.degreeQualification.trim();
      submitData.workingExperience = form.workingExperience.trim();
    }

    try {
      setLoading(true);
      await api.post("/auth/register", submitData);
      const msg = "Registration successful! Redirecting you to the login page...";
      setSuccessMessage(msg);
      showToast("Account created successfully! Please sign in.", "success", "Registration Successful");
      setTimeout(() => {
        navigate("/login");
      }, 1200);
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed. Please check your details and try again.";
      setErrorMessage(msg);
      showToast(msg, "error", "Registration Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center bg-linear-to-br from-indigo-100 to-blue-200 px-4 py-8">
      <div className="bg-white p-8 sm:p-10 rounded-2xl shadow-lg w-full max-w-md my-auto border border-gray-100">
        <h2 className="text-3xl font-bold text-center text-indigo-700 mb-2">
          Create Account
        </h2>
        <p className="text-center text-gray-500 mb-6 text-sm">
          Join the TeleHealth platform
        </p>

        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Full Name */}
          <div>
            <input
              name="name"
              disabled={loading}
              placeholder="Full Name"
              value={form.name}
              onChange={handleChange}
              className={`w-full border p-3 rounded-lg outline-none transition disabled:opacity-60 ${
                errors.name
                  ? "border-red-500 ring-1 ring-red-500"
                  : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
              }`}
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                {errors.name}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <input
              name="email"
              type="email"
              disabled={loading}
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              className={`w-full border p-3 rounded-lg outline-none transition disabled:opacity-60 ${
                errors.email
                  ? "border-red-500 ring-1 ring-red-500"
                  : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
              }`}
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                {errors.email}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <input
              name="password"
              type="password"
              disabled={loading}
              placeholder="Password (minimum 6 characters)"
              value={form.password}
              onChange={handleChange}
              className={`w-full border p-3 rounded-lg outline-none transition disabled:opacity-60 ${
                errors.password
                  ? "border-red-500 ring-1 ring-red-500"
                  : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
              }`}
            />
            {errors.password && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                {errors.password}
              </p>
            )}
          </div>

          {/* Role */}
          <div>
            <select
              name="role"
              disabled={loading}
              value={form.role}
              onChange={handleChange}
              className={`w-full border p-3 rounded-lg outline-none transition disabled:opacity-60 ${
                errors.role
                  ? "border-red-500 ring-1 ring-red-500"
                  : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
              }`}
            >
              <option value="">Select Role</option>
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
            </select>
            {errors.role && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                {errors.role}
              </p>
            )}
          </div>

          {/* Conditional Specialization Dropdown - Only shows when Doctor is selected */}
          {form.role === "doctor" && (
            <div>
              <select
                name="specialization"
                disabled={loading}
                value={form.specialization}
                onChange={handleChange}
                className={`w-full border p-3 rounded-lg outline-none bg-indigo-50 transition disabled:opacity-60 ${
                  errors.specialization
                    ? "border-red-500 ring-1 ring-red-500"
                    : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
                }`}
              >
                <option value="">Select Specialization</option>
                {SPECIALIZATIONS.map((spec) => (
                  <option key={spec.value} value={spec.value}>
                    {spec.label}
                  </option>
                ))}
              </select>
              {errors.specialization && (
                <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                  {errors.specialization}
                </p>
              )}
            </div>
          )}

          {/* Doctor Profile Fields - Only shows when Doctor is selected */}
          {form.role === "doctor" && (
            <>
              <div>
                <input
                  name="contactNumber"
                  type="tel"
                  disabled={loading}
                  placeholder="Contact Number"
                  value={form.contactNumber}
                  onChange={handleChange}
                  className={`w-full border p-3 rounded-lg outline-none bg-indigo-50 transition disabled:opacity-60 ${
                    errors.contactNumber
                      ? "border-red-500 ring-1 ring-red-500"
                      : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
                  }`}
                />
                {errors.contactNumber && (
                  <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                    {errors.contactNumber}
                  </p>
                )}
              </div>

              <div>
                <input
                  name="degreeQualification"
                  disabled={loading}
                  placeholder="Degree Qualification (e.g., MBBS, MD)"
                  value={form.degreeQualification}
                  onChange={handleChange}
                  className={`w-full border p-3 rounded-lg outline-none bg-indigo-50 transition disabled:opacity-60 ${
                    errors.degreeQualification
                      ? "border-red-500 ring-1 ring-red-500"
                      : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
                  }`}
                />
                {errors.degreeQualification && (
                  <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                    {errors.degreeQualification}
                  </p>
                )}
              </div>

              <div>
                <input
                  name="workingExperience"
                  disabled={loading}
                  placeholder="Working Experience (e.g., 5 years)"
                  value={form.workingExperience}
                  onChange={handleChange}
                  className={`w-full border p-3 rounded-lg outline-none bg-indigo-50 transition disabled:opacity-60 ${
                    errors.workingExperience
                      ? "border-red-500 ring-1 ring-red-500"
                      : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
                  }`}
                />
                {errors.workingExperience && (
                  <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                    {errors.workingExperience}
                  </p>
                )}
              </div>
            </>
          )}

          {/* Wait notice while registering */}
          <WaitNotice
            loading={loading}
            title="Creating your account..."
            initialMessage="Setting up your healthcare profile on the server..."
            slowMessage="Connecting to cloud server... The server is waking up from idle, which may take 20–40 seconds. Please keep this tab open."
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white py-3 rounded-lg font-semibold shadow-md transition cursor-pointer mt-2 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Creating Account...</span>
              </>
            ) : (
              <span>Register</span>
            )}
          </button>

          <p className="text-center text-gray-600 pt-2 text-sm">
            Already have an account?
            <Link className="text-indigo-600 ml-1 hover:underline" to="/login">
              Login here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Register;
