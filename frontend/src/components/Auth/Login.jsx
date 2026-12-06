
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ShieldCheck,
  Eye,
  EyeOff,
  HardHat,
  ClipboardCheck,
  Activity,
  AlertTriangle,
  ArrowRight
} from "lucide-react";

import api from "../../services/api";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Greeting based on time
  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? "Good Morning"
      : hour < 17
      ? "Good Afternoon"
      : "Good Evening";

  // Login Handler
  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/login", {
        email: email.trim(),
        password
      });

      if (response.data.success) {
        sessionStorage.setItem("token", response.data.token);

        sessionStorage.setItem(
          "user",
          JSON.stringify(response.data.user)
        );

        // Role-based redirect
        if (response.data.user.role === "admin") {
          navigate("/admin", { replace: true });
        } else {
          navigate("/dashboard", { replace: true });
        }
      }
    } catch (err) {
      setError(+
        err.response?.data?.message ||
        "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      {/* =====================================
          LEFT SECTION
      ===================================== */}

      <div className="login-left">

        {/* BRAND */}
        <div className="login-brand">

          <div className="login-brand-icon">
            <ShieldCheck size={29} />
          </div>

          <div className="login-brand-name">
            SiteSafe <span>AI</span>
          </div>

        </div>

        {/* HERO CONTENT */}
        <div className="login-hero">

          <div className="login-badge">
            <span className="login-badge-dot"></span>
            CONSTRUCTION SAFETY MANAGEMENT
          </div>

          <h1>
            Build Safer.
            <br />
            Work Smarter.
          </h1>

          <p className="login-hero-description">
            An intelligent construction safety management
            platform designed to protect workers, monitor
            workplace hazards and improve site safety.
          </p>

          {/* FEATURES */}
          <div className="login-features">

            <div className="login-feature">
              <div className="login-feature-icon">
                <HardHat size={21} />
              </div>

              <div>
                <h4>Worker Management</h4>
                <p>Manage workforce and construction sites.</p>
              </div>
            </div>

            <div className="login-feature">
              <div className="login-feature-icon">
                <AlertTriangle size={21} />
              </div>

              <div>
                <h4>AI Hazard Detection</h4>
                <p>Identify workplace safety risks intelligently.</p>
              </div>
            </div>

            <div className="login-feature">
              <div className="login-feature-icon">
                <ClipboardCheck size={21} />
              </div>

              <div>
                <h4>Safety Inspections</h4>
                <p>Track inspections and safety compliance.</p>
              </div>
            </div>

            <div className="login-feature">
              <div className="login-feature-icon">
                <Activity size={21} />
              </div>

              <div>
                <h4>Real-time Analytics</h4>
                <p>Monitor safety performance and reports.</p>
              </div>
            </div>

          </div>

        </div>

        {/* FOOTER */}
        <div className="login-left-footer">
          <span>© 2026 SiteSafe AI</span>
          <span>Smart Construction Safety Platform</span>
        </div>

      </div>

      {/* =====================================
          RIGHT SECTION
      ===================================== */}

      <div className="login-right">

        <div className="login-card">

          {/* MOBILE BRAND */}
          <div className="login-mobile-brand">
            <div className="login-brand-icon">
              <ShieldCheck size={26} />
            </div>

            <span>SiteSafe AI</span>
          </div>

          {/* HEADING */}
          <div className="login-card-heading">

            <span className="login-greeting">
              {greeting}!
            </span>

            <h2>Welcome Back</h2>

            <p>
              Sign in to continue to your SiteSafe AI dashboard.
            </p>

          </div>

          {/* ERROR */}
          {error && (
            <div className="login-error">
              <AlertTriangle size={17} />
              <span>{error}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          <form onSubmit={handleLogin}>

            {/* EMAIL */}
            <div className="login-form-group">

              <label htmlFor="login-email">
                Email Address
              </label>

              <div className="login-input-wrapper">

                <span className="login-input-icon">
                  <Activity size={19} />
                </span>

                <input
                  id="login-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />

              </div>

            </div>

            {/* PASSWORD */}
            <div className="login-form-group">

              <label htmlFor="login-password">
                Password
              </label>

              <div className="login-input-wrapper">

                <span className="login-input-icon">
                  <ShieldCheck size={19} />
                </span>

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

            </div>

            {/* LOGIN BUTTON */}
            <button
              type="submit"
              className="login-submit-button"
              disabled={loading}
            >

              {loading ? (
                <>
                  <span className="login-spinner"></span>
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={19} />
                </>
              )}

            </button>

          </form>

          {/* REGISTER LINK */}
          <div className="login-register-section">

            <p>Don't have an account?</p>

            <Link to="/register" className="login-register-button">
              Create New Account
              <ArrowRight size={17} />
            </Link>

          </div>

          {/* SECURITY NOTE */}
          <div className="login-security-note">

            <ShieldCheck size={17} />

            <span>
              Secure access to your construction safety platform.
            </span>

          </div>

        </div>

        {/* RIGHT FOOTER */}
        <div className="login-right-footer">
          Protected by SiteSafe AI Security
        </div>

      </div>

    </div>
  );
}

export default Login;
