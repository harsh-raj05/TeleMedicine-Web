import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { Mail, Lock } from "lucide-react";

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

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
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      const res = await api.post("/auth/login", {
        email: form.email.trim(),
        password: form.password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      navigate(
        res.data.user.role === "doctor"
          ? "/doctor-dashboard"
          : "/patient-dashboard"
      );
    } catch (err) {
      alert(err.response?.data?.message || "Invalid login");
    }
  };

  return (
    <div
      className="min-h-screen flex justify-center items-center bg-center bg-cover bg-no-repeat relative"
      style={{
        backgroundImage: "url('/images/telemed9.gif')",
      }}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-none" />

      <div className="relative bg-white/90 p-10 rounded-2xl shadow-xl w-full max-w-md ml-80">
        <h2 className="text-4xl font-extrabold text-center text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-indigo-600 tracking-wide mb-2">
          TeleMedicine Login
        </h2>

        <p className="text-center text-gray-600 mb-8">
          Access your healthcare portal
        </p>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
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
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
                className="w-full outline-none bg-transparent"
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
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
                className="w-full outline-none bg-transparent"
              />
            </div>
            {errors.password && (
              <p className="text-red-500 text-xs mt-1 ml-1 font-medium">
                {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full cursor-pointer bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold shadow-md transition"
          >
            Login
          </button>

          <p className="text-center text-gray-700">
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
