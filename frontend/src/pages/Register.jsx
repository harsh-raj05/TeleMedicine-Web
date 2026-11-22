import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import {
  Activity,
  User,
  Stethoscope,
  Mail,
  Lock,
  Phone,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles
} from "lucide-react";

const SPECIALIZATIONS = [
  { value: "general-physician", label: "General Physician" },
  { value: "dermatologist", label: "Dermatologist (Skin)" },
  { value: "cardiologist", label: "Cardiologist (Heart)" },
  { value: "dentist", label: "Dentist (Teeth & Oral)" },
  { value: "orthopedic", label: "Orthopedic (Bones/Joints)" },
  { value: "neurologist", label: "Neurologist (Brain/Nerves)" },
  { value: "pediatrician", label: "Pediatrician (Child Health)" },
  { value: "gynecologist", label: "Gynecologist (Women's Health)" },
  { value: "psychiatrist", label: "Psychiatrist (Mental Health)" },
  { value: "ophthalmologist", label: "Ophthalmologist (Eyes)" },
  { value: "ent-specialist", label: "ENT Specialist (Ear/Nose/Throat)" },
  { value: "pulmonologist", label: "Pulmonologist (Lungs & Respiratory)" },
  { value: "gastroenterologist", label: "Gastroenterologist (Digestive)" },
];

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "patient", // default to patient for better UX
    specialization: "",
    contactNumber: "",
    degreeQualification: "",
    workingExperience: ""
  });
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  const validate = () => {
    const errs = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const nameRegex = /^[a-zA-Z\s.'-]+$/;

    // Name validation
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
        errs.contactNumber = "Please enter a valid phone number (7-15 digits)";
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
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: "" });
    }
  };
    if (statusMessage.text) setStatusMessage({ type: "", text: "" });
  };

  const handleRoleSelect = (selectedRole) => {
    setForm({ ...form, role: selectedRole });
    if (statusMessage.text) setStatusMessage({ type: "", text: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage({ type: "", text: "" });

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    // Prepare data
    const submitData = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role
    };

    if (form.role === "doctor") {
      if (!form.specialization) {
        setStatusMessage({ type: "error", text: "Please select your medical specialization." });
        setLoading(false);
        return;
      }
      submitData.specialization = form.specialization;
      submitData.contactNumber = form.contactNumber.trim();
      submitData.degreeQualification = form.degreeQualification.trim();
      submitData.workingExperience = form.workingExperience.trim();
    }

    try {
      await api.post("/auth/register", submitData);
      alert("Registration successful! Redirecting to login...");
      navigate("/login");
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err.response?.data?.message || "Registration failed. Please check your details."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center bg-linear-to-br from-indigo-100 to-blue-200 px-4 py-8">

      <div className="bg-white p-10 rounded-2xl shadow-lg w-full max-w-md my-auto">
        <h2 className="text-3xl font-bold text-center text-indigo-700 mb-2">
          Create Account
        </h2>
        <p className="text-center text-gray-500 mb-6">
          Join the TeleHealth platform
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>

          {/* Full Name */}
          <div>
            <input
              name="name"
              placeholder="Full Name"
              value={form.name}
              onChange={handleChange}
              className={`w-full border p-3 rounded-lg outline-none transition ${
                errors.name ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
              }`}
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">{errors.name}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <input
              name="email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              className={`w-full border p-3 rounded-lg outline-none transition ${
                errors.email ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
              }`}
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <input
              name="password"
              type="password"
              placeholder="Password (min 6 characters)"
              value={form.password}
              onChange={handleChange}
              className={`w-full border p-3 rounded-lg outline-none transition ${
                errors.password ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
              }`}
            />
            {errors.password && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">{errors.password}</p>
            )}
          </div>

          {/* Role */}
          <div>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className={`w-full border p-3 rounded-lg outline-none transition ${
                errors.role ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
              }`}
            >
              <option value="">Select Role</option>
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
            </select>
            {errors.role && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">{errors.role}</p>
            )}
          </div>

          {/* Conditional Specialization Dropdown */}
          {form.role === "doctor" && (
            <div>
              <select
                name="specialization"
                value={form.specialization}
                onChange={handleChange}
                className={`w-full border p-3 rounded-lg outline-none bg-indigo-50 transition ${
                  errors.specialization ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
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
                <p className="text-red-500 text-xs mt-1 ml-1 font-medium">{errors.specialization}</p>
              )}
            </div>
          )}

          {/* Doctor Profile Fields */}
          {form.role === "doctor" && (
            <>
              <div>
                <input
                  name="contactNumber"
                  type="tel"
                  placeholder="Contact Number"
                  value={form.contactNumber}
                  onChange={handleChange}
                  className={`w-full border p-3 rounded-lg outline-none bg-indigo-50 transition ${
                    errors.contactNumber ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
                  }`}
                />
                {errors.contactNumber && (
                  <p className="text-red-500 text-xs mt-1 ml-1 font-medium">{errors.contactNumber}</p>
                )}
              </div>

              <div>
                <input
                  name="degreeQualification"
                  placeholder="Degree Qualification (e.g., MBBS, MD)"
                  value={form.degreeQualification}
                  onChange={handleChange}
                  className={`w-full border p-3 rounded-lg outline-none bg-indigo-50 transition ${
                    errors.degreeQualification ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
                  }`}
                />
                {errors.degreeQualification && (
                  <p className="text-red-500 text-xs mt-1 ml-1 font-medium">{errors.degreeQualification}</p>
                )}
              </div>

              <div>
                <input
                  name="workingExperience"
                  placeholder="Working Experience (e.g., 5 years)"
                  value={form.workingExperience}
                  onChange={handleChange}
                  className={`w-full border p-3 rounded-lg outline-none bg-indigo-50 transition ${
                    errors.workingExperience ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-2 focus:ring-indigo-500"
                  }`}
                />
                {errors.workingExperience && (
                  <p className="text-red-500 text-xs mt-1 ml-1 font-medium">{errors.workingExperience}</p>
                )}
              </div>
            </>
          )}

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-semibold shadow-md transition cursor-pointer mt-2"
          >
            Register
          </button>

          <p className="text-center text-gray-600 pt-2">
            Already have an account?
            <Link className="text-indigo-600 ml-1 hover:underline" to="/login">
              Login here
            </Link>
          </p>

                <button
                  type="button"
                  onClick={() => handleRoleSelect("doctor")}
                  className={`p-4 rounded-2xl border-2 flex flex-col items-center text-center transition-all cursor-pointer ${form.role === "doctor"
                    ? "border-teal-600 bg-teal-50/70 text-teal-900 shadow-sm"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-50 text-slate-600"
                    }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${form.role === "doctor" ? "bg-teal-600 text-white" : "bg-slate-200 text-slate-600"
                    }`}>
                    <Stethoscope size={20} />
                  </div>
                  <span className="font-bold text-sm">Doctor</span>
                  <span className="text-[11px] text-slate-500 mt-0.5">Provide virtual care & Rx</span>
                </button>
              </div>
            </div>

            {/* Common Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                    <User size={18} />
                  </div>
                  <input
                    name="name"
                    required
                    placeholder={form.role === "doctor" ? "Dr. Jane Smith" : "Jane Smith"}
                    value={form.name}
                    onChange={handleChange}
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm font-medium placeholder-slate-400 focus:bg-white focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                    <Mail size={18} />
                  </div>
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="jane@example.com"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm font-medium placeholder-slate-400 focus:bg-white focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                  <Lock size={18} />
                </div>
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={handleChange}
                  className="w-full pl-11 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm font-medium placeholder-slate-400 focus:bg-white focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 transition p-1"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Doctor-Specific Fields Section */}
            {form.role === "doctor" && (
              <div className="p-5 rounded-2xl bg-teal-50/60 border border-teal-200/60 space-y-4 animate-in fade-in duration-300">
                <div className="flex items-center gap-2 text-teal-800 font-bold text-sm">
                  <Stethoscope size={18} className="text-teal-600" />
                  <span>Clinical Credentials & Practice</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Medical Specialization
                  </label>
                  <select
                    name="specialization"
                    required
                    value={form.specialization}
                    onChange={handleChange}
                    className="w-full p-2.5 bg-white border border-teal-200 rounded-xl text-slate-800 text-sm font-medium focus:ring-2 focus:ring-teal-500 outline-none"
                  >
                    <option value="">Select Specialization</option>
                    {SPECIALIZATIONS.map((spec) => (
                      <option key={spec.value} value={spec.value}>
                        {spec.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Phone
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-3 text-slate-400 pointer-events-none">
                        <Phone size={16} />
                      </div>
                      <input
                        name="contactNumber"
                        type="tel"
                        required
                        placeholder="+1 (555) 000-0000"
                        value={form.contactNumber}
                        onChange={handleChange}
                        className="w-full pl-9 pr-3 py-2 bg-white border border-teal-200 rounded-xl text-slate-800 text-sm font-medium focus:ring-2 focus:ring-teal-500 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Experience (Years)
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-3 text-slate-400 pointer-events-none">
                        <Briefcase size={16} />
                      </div>
                      <input
                        name="workingExperience"
                        required
                        placeholder="e.g., 8 years"
                        value={form.workingExperience}
                        onChange={handleChange}
                        className="w-full pl-9 pr-3 py-2 bg-white border border-teal-200 rounded-xl text-slate-800 text-sm font-medium focus:ring-2 focus:ring-teal-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Degree / Qualifications
                  </label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3 text-slate-400 pointer-events-none">
                      <GraduationCap size={16} />
                    </div>
                    <input
                      name="degreeQualification"
                      required
                      placeholder="e.g., MBBS, MD (Internal Medicine)"
                      value={form.degreeQualification}
                      onChange={handleChange}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-teal-200 rounded-xl text-slate-800 text-sm font-medium focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold text-sm shadow-lg shadow-teal-600/25 hover:shadow-teal-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>

          </form>

          {/* Login switch */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Already have an account?{" "}
              <Link to="/login" className="text-teal-600 font-bold hover:text-teal-700 hover:underline">
                Sign in here
              </Link>
            </p>
          </div>

        </div>
      </div>

    </div>
  );
}

export default Register;
