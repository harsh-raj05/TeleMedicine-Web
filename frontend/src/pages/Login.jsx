import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import WaitNotice from "../components/WaitNotice";
import { useToast } from "../context/ToastContext";

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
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

      navigate(
        res.data.user.role === "doctor"
          ? "/doctor-dashboard"
          : "/patient-dashboard"
      );
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid email or password. Please try again.";
      setErrorMessage(msg);
      showToast(msg, "error", "Login Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex justify-center items-center bg-center bg-cover bg-no-repeat relative py-8 px-4"
      style={{
        backgroundImage: "url('/images/telemed9.gif')",
      }}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-none" />

      <div className="relative bg-white/95 p-8 sm:p-10 rounded-2xl shadow-xl w-full max-w-md ml-0 md:ml-80 border border-white/60">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-center text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-indigo-600 tracking-wide mb-2">
          TeleMedicine Login
        </h2>

        <p className="text-center text-gray-600 mb-6 text-sm">
          Access your healthcare portal
        </p>

        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <div
              className={`flex items-center border rounded-lg p-3 bg-white shadow-sm transition ${
                errors.email
                  ? "border-red-500 ring-1 ring-red-500"
                  : "border-gray-300 focus-within:ring-2 focus-within:ring-blue-500"
              }`}
            >
              <Mail
                className={`${errors.email ? "text-red-500" : "text-gray-400"} mr-3`}
                size={20}
              />
              <input
                name="email"
                type="email"
                disabled={loading}
                placeholder="Email address"
                value={form.email}
                onChange={handleChange}
                className="w-full outline-none bg-transparent disabled:opacity-60"
              />
            </div>
            {errors.email && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <div
              className={`flex items-center border rounded-lg p-3 bg-white shadow-sm transition ${
                errors.password
                  ? "border-red-500 ring-1 ring-red-500"
                  : "border-gray-300 focus-within:ring-2 focus-within:ring-blue-500"
              }`}
            >
              <Lock
                className={`${errors.password ? "text-red-500" : "text-gray-400"} mr-3`}
                size={20}
              />
              <input
                name="password"
                type="password"
                disabled={loading}
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
                className="w-full outline-none bg-transparent disabled:opacity-60"
              />
            </div>
            {errors.password && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                {errors.password}
              </p>
            )}
          </div>

          {/* Dynamic wait notice while signing in */}
          <WaitNotice
            loading={loading}
            title="Signing you in..."
            initialMessage="Verifying your account details with the server..."
            slowMessage="Connecting to cloud server... The server is waking up from idle, which may take 20–40 seconds. Please wait."
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-3 rounded-lg font-semibold shadow-md transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Login</span>
            )}
          </button>

          <p className="text-center text-gray-700 text-sm pt-2">
            New user?
            <Link
              className="text-blue-600 ml-1 hover:underline font-medium"
              to="/register"
            >
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
