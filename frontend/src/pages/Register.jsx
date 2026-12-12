import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  User,
  Stethoscope,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  GraduationCap,
  Briefcase,
  ArrowRight,
  Activity,
  ShieldCheck,
  Upload,
  FileText,
  X
} from "lucide-react";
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
    medicalLicenseNumber: "",
  });
  const [proofFile, setProofFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const proofInputRef = useRef(null);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const validate = () => {
    const errs = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const nameRegex = /^[a-zA-Z\s.'-]+$/;

    if (!form.name || !form.name.trim()) {
      errs.name = "Full name is required";
    } else if (form.name.trim().length < 2) {
      errs.name = "Name must be at least 2 characters long";
    } else if (!nameRegex.test(form.name.trim())) {
      errs.name = "Please enter a valid name (letters and spaces only)";
    }

    if (!form.email || !form.email.trim()) {
      errs.email = "Email is required";
    } else if (!emailRegex.test(form.email.trim())) {
      errs.email = "Please enter a valid email address (e.g. user@example.com)";
    }

    if (!form.password) {
      errs.password = "Password is required";
    } else if (form.password.length < 6) {
      errs.password = "Password must be at least 6 characters long";
    }

    if (!form.role) {
      errs.role = "Please select a role";
    }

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
      if (!form.medicalLicenseNumber || form.medicalLicenseNumber.trim().length < 3) {
        errs.medicalLicenseNumber = "Valid medical license / registration number is required";
      }
      if (!proofFile) {
        errs.verificationProof = "Please upload your medical license or degree proof (JPG, PNG, PDF)";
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

  const handleRoleSelect = (role) => {
    if (loading) return;
    setForm((prev) => ({ ...prev, role }));
    if (errors.role) {
      setErrors((prev) => ({ ...prev, role: "" }));
    }
    if (errorMessage) {
      setErrorMessage("");
    }
  };

    const handleProofFileChange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setProofFile(file);
      if (errors.verificationProof) {
        setErrors((prev) => ({ ...prev, verificationProof: "" }));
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

    try {
      setLoading(true);
      let res;

      if (form.role === "doctor") {
        const formData = new FormData();
        formData.append("name", form.name.trim());
        formData.append("email", form.email.trim());
        formData.append("password", form.password);
        formData.append("role", form.role);
        formData.append("specialization", form.specialization);
        formData.append("contactNumber", form.contactNumber.trim());
        formData.append("degreeQualification", form.degreeQualification.trim());
        formData.append("workingExperience", form.workingExperience.trim());
        formData.append("medicalLicenseNumber", form.medicalLicenseNumber.trim());
        formData.append("verificationProof", proofFile);

        res = await api.post("/auth/register", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        res = await api.post("/auth/register", {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        });
      }

      if (res.data?.pendingApproval) {
        const msg =
          "Application submitted! Your proof and medical credentials are pending administrator approval before you can sign in.";
        setSuccessMessage(msg);
        showToast(msg, "info", "Pending Admin Approval");
        setTimeout(() => {
          navigate("/login");
        }, 2500);
      } else {
        const msg = "Registration successful! Redirecting you to the login page...";
        setSuccessMessage(msg);
        showToast("Account created successfully! Please sign in.", "success", "Registration Successful");
        setTimeout(() => {
          navigate("/login");
        }, 1200);
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed. Please check your details and try again.";
      setErrorMessage(msg);
      showToast(msg, "error", "Registration Failed");
    } finally {
      setLoading(false);
    }
  };

  const inputBase = (hasError, extraBg = "bg-[#FCFBF8]") =>
    `w-full border rounded-xl px-3.5 py-2.5 text-sm text-[#171A18] placeholder:text-[#9AA19B] outline-none transition disabled:opacity-60 ${extraBg} ${
      hasError
        ? "border-[#C44536] ring-2 ring-[#C44536]/15"
        : "border-[#DDD6C8] focus:border-[#12372A] focus:ring-2 focus:ring-[#12372A]/10"
    }`;

  return (
    <div className="min-h-screen bg-[#F6F3EC] flex flex-col lg:flex-row">
      {/* LEFT: Registration Form Panel */}
      <div className="lg:w-[52%] flex items-center justify-center p-6 sm:p-10 lg:p-14 order-2 lg:order-1">
        <div className="w-full max-w-lg animate-fade-up">
          <div className="mb-7">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C46345] font-semibold">
              New Member Onboarding
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#171A18] mt-1.5 tracking-tight">
              Create your account
            </h1>
            <p className="text-sm text-[#5A625C] mt-1.5">
              Set up a patient profile or join as a verified clinician.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-[#FDF2F0] border border-[#EBC6BE] text-[#9E3320] text-xs font-medium flex items-center gap-2">
              <AlertCircle size={16} className="text-[#C44536] flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-[#EEF3EF] border border-[#C6D8CB] text-[#12372A] text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#1E563F] flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Interactive Role Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#464D47] mb-2">
                I am registering as
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleRoleSelect("patient")}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                    form.role === "patient"
                      ? "bg-[#12372A] border-[#12372A] text-[#FAF8F4] shadow-sm"
                      : "bg-[#FCFBF8] border-[#DDD6C8] text-[#171A18] hover:border-[#12372A]/50"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      form.role === "patient"
                        ? "bg-[#FAF8F4]/15 text-[#FAF8F4]"
                        : "bg-[#EFEAE0] text-[#12372A]"
                    }`}
                  >
                    <User size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold leading-tight">Patient</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        form.role === "patient" ? "text-[#CFE0D4]" : "text-[#6D756F]"
                      }`}
                    >
                      Book visits & Rx
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleRoleSelect("doctor")}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                    form.role === "doctor"
                      ? "bg-[#12372A] border-[#12372A] text-[#FAF8F4] shadow-sm"
                      : "bg-[#FCFBF8] border-[#DDD6C8] text-[#171A18] hover:border-[#12372A]/50"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      form.role === "doctor"
                        ? "bg-[#FAF8F4]/15 text-[#FAF8F4]"
                        : "bg-[#EFEAE0] text-[#12372A]"
                    }`}
                  >
                    <Stethoscope size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold leading-tight">Doctor</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        form.role === "doctor" ? "text-[#CFE0D4]" : "text-[#6D756F]"
                      }`}
                    >
                      Consult & prescribe
                    </p>
                  </div>
                </button>
              </div>
              {errors.role && (
                <p className="text-[#C44536] text-xs mt-1.5 font-medium">{errors.role}</p>
              )}
            </div>

            {/* Full Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#464D47] mb-1.5">
                  Full Name
                </label>
                <div className="relative flex items-center">
                  <User size={16} className="absolute left-3.5 text-[#7A837C] pointer-events-none" />
                  <input
                    name="name"
                    disabled={loading}
                    placeholder="Alex Morgan"
                    value={form.name}
                    onChange={handleChange}
                    className={`${inputBase(errors.name)} pl-10`}
                  />
                </div>
                {errors.name && (
                  <p className="text-[#C44536] text-xs mt-1 font-medium">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#464D47] mb-1.5">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail size={16} className="absolute left-3.5 text-[#7A837C] pointer-events-none" />
                  <input
                    name="email"
                    type="email"
                    disabled={loading}
                    placeholder="name@example.com"
                    value={form.email}
                    onChange={handleChange}
                    className={`${inputBase(errors.email)} pl-10`}
                  />
                </div>
                {errors.email && (
                  <p className="text-[#C44536] text-xs mt-1 font-medium">{errors.email}</p>
                )}
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#464D47] mb-1.5">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock size={16} className="absolute left-3.5 text-[#7A837C] pointer-events-none" />
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  disabled={loading}
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={handleChange}
                  className={`${inputBase(errors.password)} pl-10 pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 text-[#7A837C] hover:text-[#171A18] transition cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[#C44536] text-xs mt-1 font-medium">{errors.password}</p>
              )}
            </div>

            {/* Doctor Credentials Dossier */}
            {form.role === "doctor" && (
              <div className="p-4 sm:p-5 rounded-2xl bg-[#EFEAE0]/70 border border-[#DDD6C8] space-y-3.5 animate-fade-up">
                <div className="flex items-center justify-between border-b border-[#DDD6C8] pb-2.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#12372A] font-semibold">
                    Clinician Credentials
                  </span>
                  <Stethoscope size={15} className="text-[#C46345]" />
                </div>

                <div>
                  <select
                    name="specialization"
                    disabled={loading}
                    value={form.specialization}
                    onChange={handleChange}
                    className={inputBase(errors.specialization, "bg-[#FCFBF8]")}
                  >
                    <option value="">Select Medical Specialization</option>
                    {SPECIALIZATIONS.map((spec) => (
                      <option key={spec.value} value={spec.value}>
                        {spec.label}
                      </option>
                    ))}
                  </select>
                  {errors.specialization && (
                    <p className="text-[#C44536] text-xs mt-1 font-medium">
                      {errors.specialization}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="relative flex items-center">
                      <Phone size={15} className="absolute left-3.5 text-[#7A837C] pointer-events-none" />
                      <input
                        name="contactNumber"
                        type="tel"
                        disabled={loading}
                        placeholder="Contact Number"
                        value={form.contactNumber}
                        onChange={handleChange}
                        className={`${inputBase(errors.contactNumber, "bg-[#FCFBF8]")} pl-9`}
                      />
                    </div>
                    {errors.contactNumber && (
                      <p className="text-[#C44536] text-xs mt-1 font-medium">
                        {errors.contactNumber}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="relative flex items-center">
                      <Briefcase size={15} className="absolute left-3.5 text-[#7A837C] pointer-events-none" />
                      <input
                        name="workingExperience"
                        disabled={loading}
                        placeholder="Experience (e.g. 5 years)"
                        value={form.workingExperience}
                        onChange={handleChange}
                        className={`${inputBase(errors.workingExperience, "bg-[#FCFBF8]")} pl-9`}
                      />
                    </div>
                    {errors.workingExperience && (
                      <p className="text-[#C44536] text-xs mt-1 font-medium">
                        {errors.workingExperience}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="relative flex items-center">
                    <GraduationCap size={15} className="absolute left-3.5 text-[#7A837C] pointer-events-none" />
                    <input
                      name="degreeQualification"
                      disabled={loading}
                      placeholder="Degree Qualification (e.g. MBBS, MD)"
                      value={form.degreeQualification}
                      onChange={handleChange}
                      className={`${inputBase(errors.degreeQualification, "bg-[#FCFBF8]")} pl-9`}
                    />
                  </div>
                  {errors.degreeQualification && (
                    <p className="text-[#C44536] text-xs mt-1 font-medium">
                      {errors.degreeQualification}
                    </p>
                  )}
                </div>

                <div>
                  <div className="relative flex items-center">
                    <ShieldCheck size={15} className="absolute left-3.5 text-[#7A837C] pointer-events-none" />
                    <input
                      name="medicalLicenseNumber"
                      disabled={loading}
                      placeholder="Medical License / Reg. Number (e.g. MCI-2024-88412)"
                      value={form.medicalLicenseNumber}
                      onChange={handleChange}
                      className={`${inputBase(errors.medicalLicenseNumber, "bg-[#FCFBF8]")} pl-9`}
                    />
                  </div>
                  {errors.medicalLicenseNumber && (
                    <p className="text-[#C44536] text-xs mt-1 font-medium">
                      {errors.medicalLicenseNumber}
                    </p>
                  )}
                </div>

                {/* Proof Upload Box */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#464D47] mb-1.5">
                    Verification Proof (License / Degree Certificate)
                  </label>
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    disabled={loading}
                    onChange={handleProofFileChange}
                    className="hidden"
                  />

                  {proofFile ? (
                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#FCFBF8] border border-[#C6D8CB] text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText size={16} className="text-[#12372A] flex-shrink-0" />
                        <span className="font-medium text-[#171A18] truncate">{proofFile.name}</span>
                        <span className="font-mono text-[10px] text-[#6D756F] flex-shrink-0">
                          ({Math.max(1, Math.round(proofFile.size / 1024))} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setProofFile(null);
                          if (proofInputRef.current) proofInputRef.current.value = "";
                        }}
                        className="p-1 rounded-lg hover:bg-[#FDF2F0] text-[#9E3320] cursor-pointer flex-shrink-0"
                        aria-label="Remove proof file"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => proofInputRef.current?.click()}
                      className={`w-full p-3.5 rounded-xl border border-dashed text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition ${
                        errors.verificationProof
                          ? "border-[#C44536] bg-[#FDF2F0] text-[#9E3320]"
                          : "border-[#C7C0B2] bg-[#FCFBF8] hover:border-[#12372A] text-[#464D47]"
                      }`}
                    >
                      <Upload size={15} className="text-[#C46345]" />
                      <span>Upload Proof Document (JPG, PNG, PDF — Max 10MB)</span>
                    </button>
                  )}

                  {errors.verificationProof && (
                    <p className="text-[#C44536] text-xs mt-1 font-medium">
                      {errors.verificationProof}
                    </p>
                  )}
                  <p className="text-[11px] text-[#6D756F] mt-1.5">
                    Admin approval is required after verifying your proof before you can sign in.
                  </p>
                </div>
              </div>
            )}

            <WaitNotice
              loading={loading}
              title="Creating your account..."
              initialMessage="Setting up your healthcare profile on the server..."
              slowMessage="Connecting to cloud server... The server is waking up from idle, which may take 20–40 seconds. Please keep this tab open."
            />

            <button
              type="submit"
              disabled={loading || Boolean(successMessage)}
              className="w-full bg-[#12372A] hover:bg-[#0B241B] disabled:bg-[#5E7A6F] text-[#FAF8F4] py-3.5 px-5 rounded-xl font-semibold text-sm shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <div className="pt-4 border-t border-[#E4DDD0] text-center">
              <p className="text-sm text-[#5A625C]">
                Already registered?{" "}
                <Link
                  className="text-[#12372A] font-semibold hover:text-[#C46345] underline underline-offset-4 transition"
                  to="/login"
                >
                  Sign in here
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>

      {/* RIGHT: Editorial Photography & Steps Panel */}
      <div className="relative lg:w-[48%] bg-[#1B3A2F] text-[#FAF8F4] flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden order-1 lg:order-2 min-h-[260px] lg:min-h-screen">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: "url('/images/telemed8.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#102920] via-[#12372A]/85 to-[#12372A]/75" />

        {/* Top Brand Mark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FAF8F4]/12 border border-[#FAF8F4]/20 flex items-center justify-center">
            <Activity size={18} className="text-[#D4E3D7]" />
          </div>
          <span className="font-serif text-lg font-semibold tracking-tight text-[#FAF8F4]">
            TeleHealth Connect
          </span>
        </div>

        {/* Center Headline */}
        <div className="relative z-10 my-8 lg:my-auto max-w-md">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#E9B8A6] mb-3">
            Guided Care Journey
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl leading-[1.1] font-medium text-[#FAF8F4]">
            A calmer, <em className="italic font-normal text-[#E9B8A6]">connected</em> clinic from anywhere.
          </h2>
        </div>

        {/* Numbered Editorial Steps */}
        <div className="relative z-10 space-y-4 border-t border-[#FAF8F4]/15 pt-6">
          <div className="flex items-start gap-4">
            <span className="font-mono text-xs text-[#E9B8A6] font-semibold mt-0.5">01</span>
            <div>
              <p className="text-sm font-semibold text-[#FAF8F4]">Choose Your Role</p>
              <p className="text-xs text-[#C1D1C6]">Personalized dashboard for patients or specialists.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span className="font-mono text-xs text-[#E9B8A6] font-semibold mt-0.5">02</span>
            <div>
              <p className="text-sm font-semibold text-[#FAF8F4]">Schedule in Seconds</p>
              <p className="text-xs text-[#C1D1C6]">Select open calendar dates and morning, afternoon, or evening slots.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span className="font-mono text-xs text-[#E9B8A6] font-semibold mt-0.5">03</span>
            <div>
              <p className="text-sm font-semibold text-[#FAF8F4]">Consult & Download Rx</p>
              <p className="text-xs text-[#C1D1C6]">Real-time care chat, medical history, and PDF prescriptions.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
