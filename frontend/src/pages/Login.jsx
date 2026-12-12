import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import {
  Mail,
  Lock,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Stethoscope,
  FileText,
  Activity
} from "lucide-react";
import WaitNotice from "../components/WaitNotice";
import { useToast } from "../context/ToastContext";

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();
  const { showToast } = useToast();

  const validate = () => {
    const errs = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!form.email || !form.email.trim()) {
      errs.email = "Email is required";
    } else if (!emailRegex.test(form.email.trim())) {
      errs.email = "Please enter a valid email address (e.g. user@example.com)";
    }

    if (!form.password || !form.password.trim()) {
      errs.password = "Password is required";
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

    try {
      setLoading(true);
      const res = await api.post("/auth/login", {
        email: form.email.trim(),
        password: form.password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      showToast(
        `Welcome back, ${res.data.user.name || "user"}!`,
        "success",
        "Signed In Successfully"
      );

      const role = res.data.user.role;
      navigate(
        role === "admin"
          ? "/admin-dashboard"
          : role === "doctor"
          ? "/doctor-dashboard"
          : "/patient-dashboard"
      );
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        "Invalid email or password. Please try again.";
      setErrorMessage(msg);
      showToast(msg, "error", "Login Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] flex flex-col lg:flex-row">
      {/* LEFT: Editorial Clinical Showcase */}
      <div className="relative lg:w-[56%] bg-[#12372A] text-[#FAF8F4] flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden min-h-[300px] lg:min-h-screen">
        {/* Background photography with warm pine tint */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity scale-105"
          style={{ backgroundImage: "url('/images/telemed7.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#12372A]/95 via-[#12372A]/85 to-[#1E4D3B]/75" />

        {/* Subtle geometric hairline pattern */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(#FAF8F4 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Brand Mark */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FAF8F4]/12 border border-[#FAF8F4]/20 flex items-center justify-center">
              <Activity size={20} className="text-[#D4E3D7]" />
            </div>
            <div>
              <span className="font-serif text-xl font-semibold tracking-tight text-[#FAF8F4]">
                TeleHealth
              </span>
              <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.2em] px-2 py-0.5 rounded-full border border-[#FAF8F4]/25 text-[#CFE0D4]">
                Connect
              </span>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-[#CFE0D4]">
            <span className="w-2 h-2 rounded-full bg-[#74C69D] animate-pulse" />
            Portal Online
          </span>
        </div>

        {/* Center Editorial Copy */}
        <div className="relative z-10 my-10 lg:my-auto max-w-xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A8C6B3] mb-4">
            Private Digital Clinic
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl xl:text-[3.6rem] leading-[1.08] font-medium tracking-tight text-[#FAF8F4]">
            Healthcare designed around{" "}
            <em className="italic font-normal text-[#E9B8A6]">human</em>{" "}
            conversations.
          </h1>
          <p className="mt-5 text-[#D2DED6] text-sm sm:text-base leading-relaxed max-w-md">
            Consult verified physicians from home, manage scheduled visits, and
            access digital prescriptions in one calm workspace.
          </p>
        </div>

        {/* Bottom Clinical Highlights */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#FAF8F4]/15">
          <div className="flex items-start gap-3">
            <Stethoscope size={18} className="text-[#E9B8A6] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#FAF8F4]">Verified Doctors</p>
              <p className="text-[11px] text-[#B7C8BD] mt-0.5">13+ medical specialties</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <FileText size={18} className="text-[#E9B8A6] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#FAF8F4]">Instant Rx PDF</p>
              <p className="text-[11px] text-[#B7C8BD] mt-0.5">Structured clinical records</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck size={18} className="text-[#E9B8A6] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#FAF8F4]">Direct Care Chat</p>
              <p className="text-[11px] text-[#B7C8BD] mt-0.5">Encrypted file & text sync</p>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Clean Tactile Sign-In Form */}
      <div className="lg:w-[44%] flex items-center justify-center p-6 sm:p-12 lg:p-14">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C46345] font-semibold">
              Member Access
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#171A18] mt-1.5 tracking-tight">
              Sign in to your portal
            </h2>
            <p className="text-sm text-[#5A625C] mt-2">
              Patients and clinicians use the same unified sign-in.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#FDF2F0] border border-[#EBC6BE] text-[#9E3320] text-xs font-medium flex items-center gap-2.5">
              <AlertCircle size={16} className="text-[#C44536] flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#464D47] mb-2">
                Email Address
              </label>
              <div
                className={`flex items-center border rounded-xl px-3.5 py-3 bg-[#FCFBF8] transition-all ${
                  errors.email
                    ? "border-[#C44536] ring-2 ring-[#C44536]/15"
                    : "border-[#DDD6C8] focus-within:border-[#12372A] focus-within:ring-2 focus-within:ring-[#12372A]/10"
                }`}
              >
                <Mail
                  className={`${errors.email ? "text-[#C44536]" : "text-[#7A837C]"} mr-3 flex-shrink-0`}
                  size={18}
                />
                <input
                  name="email"
                  type="email"
                  disabled={loading}
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={handleChange}
                  className="w-full outline-none bg-transparent text-sm text-[#171A18] placeholder:text-[#9AA19B] disabled:opacity-60"
                />
              </div>
              {errors.email && (
                <p className="text-[#C44536] text-xs mt-1.5 font-medium">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#464D47] mb-2">
                Password
              </label>
              <div
                className={`flex items-center border rounded-xl px-3.5 py-3 bg-[#FCFBF8] transition-all ${
                  errors.password
                    ? "border-[#C44536] ring-2 ring-[#C44536]/15"
                    : "border-[#DDD6C8] focus-within:border-[#12372A] focus-within:ring-2 focus-within:ring-[#12372A]/10"
                }`}
              >
                <Lock
                  className={`${errors.password ? "text-[#C44536]" : "text-[#7A837C]"} mr-3 flex-shrink-0`}
                  size={18}
                />
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  disabled={loading}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  className="w-full outline-none bg-transparent text-sm text-[#171A18] placeholder:text-[#9AA19B] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="text-[#7A837C] hover:text-[#171A18] transition ml-2 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[#C44536] text-xs mt-1.5 font-medium">
                  {errors.password}
                </p>
              )}
            </div>

            <WaitNotice
              loading={loading}
              title="Signing you in..."
              initialMessage="Verifying your account details with the server..."
              slowMessage="Connecting to cloud server... The server is waking up from idle, which may take 20–40 seconds. Please wait."
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer bg-[#12372A] hover:bg-[#0B241B] disabled:bg-[#5E7A6F] text-[#FAF8F4] py-3.5 px-5 rounded-xl font-semibold text-sm shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Enter Portal</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <div className="pt-5 border-t border-[#E4DDD0] text-center">
              <p className="text-sm text-[#5A625C]">
                New to TeleHealth Connect?{" "}
                <Link
                  className="text-[#12372A] font-semibold hover:text-[#C46345] underline underline-offset-4 transition"
                  to="/register"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;
