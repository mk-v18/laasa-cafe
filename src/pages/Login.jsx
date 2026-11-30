import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "../firebase";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;

      const token = await user.getIdToken(true);

      // Call protected backend API
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const response = await fetch(`${API_URL}/api/admin/test`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Backend authentication failed");
      }

      // Send the user to wherever they were headed, or the dashboard home
      const redirectTo = location.state?.from?.pathname || "/";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      console.error(err);

      // Don't leave a non-admin (or half-verified) account signed in
      await signOut(auth).catch(() => {});

      setError("Login failed. Check your email and password and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lc-page">
      <div className="lc-visual">
        <svg
          className="lc-visual__pattern"
          viewBox="0 0 600 800"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <g
            stroke="#8ba15b"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
            opacity="0.35"
          >
            <path d="M -40 120 C 120 60, 220 180, 380 90 S 640 40, 720 140" />
            <path d="M -40 320 C 100 260, 240 400, 400 300 S 620 260, 700 360" />
            <path d="M -60 560 C 80 500, 220 620, 380 540 S 620 500, 720 600" />
            <path d="M -40 740 C 120 700, 240 800, 400 720 S 620 700, 700 780" />
          </g>
          <g fill="#8ba15b" opacity="0.5">
            <ellipse cx="120" cy="95" rx="9" ry="5" transform="rotate(-24 120 95)" />
            <ellipse cx="270" cy="130" rx="9" ry="5" transform="rotate(18 270 130)" />
            <ellipse cx="420" cy="80" rx="9" ry="5" transform="rotate(-30 420 80)" />
            <ellipse cx="180" cy="295" rx="9" ry="5" transform="rotate(20 180 295)" />
            <ellipse cx="340" cy="330" rx="9" ry="5" transform="rotate(-16 340 330)" />
            <ellipse cx="500" cy="290" rx="9" ry="5" transform="rotate(26 500 290)" />
            <ellipse cx="160" cy="540" rx="9" ry="5" transform="rotate(-18 160 540)" />
            <ellipse cx="320" cy="580" rx="9" ry="5" transform="rotate(22 320 580)" />
            <ellipse cx="480" cy="530" rx="9" ry="5" transform="rotate(-24 480 530)" />
            <ellipse cx="150" cy="715" rx="9" ry="5" transform="rotate(16 150 715)" />
            <ellipse cx="330" cy="750" rx="9" ry="5" transform="rotate(-20 330 750)" />
          </g>
        </svg>

        <div className="lc-visual__content">
          <span className="lc-mark">
            <span className="lc-mark__dot" />
            Laasa Café
          </span>
          <h1 className="lc-visual__title">
            Where the day <em>slows down</em>
          </h1>
          <p className="lc-visual__copy">
            Sign in to manage the menu, the roster and the morning rush —
            everything that keeps the counter running.
          </p>
        </div>

        <div className="lc-visual__footer">
          <div>
            <strong>Open daily</strong>
            7am – 9pm
          </div>
          <div>
            <strong>Since</strong>
            2026
          </div>
        </div>
      </div>

      <div className="lc-form-panel">
        <div className="lc-form-wrap">
          <span className="lc-form-wrap__eyebrow">Staff access</span>
          <h1>Sign in</h1>
          <p className="lc-form-wrap__subtitle">
            Enter your admin email and password to continue.
          </p>

          <form onSubmit={handleLogin} noValidate>
            <div className="lc-field">
              <label htmlFor="lc-email">Email</label>
              <div className="lc-field__control">
                <input
                  id="lc-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@laasacafe.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="lc-field lc-field--password">
              <label htmlFor="lc-password">Password</label>
              <div className="lc-field__control">
                <input
                  id="lc-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="lc-field__toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div className="lc-error" role="alert">
                {error}
              </div>
            )}

            <button className="lc-submit" type="submit" disabled={loading}>
              {loading && <span className="lc-spinner" aria-hidden="true" />}
              {loading ? "Signing in" : "Sign in"}
            </button>
          </form>

          <p className="lc-form-wrap__foot">
            Trouble signing in? Ask the manager on shift for help.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;