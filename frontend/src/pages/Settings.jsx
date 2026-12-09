
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  Settings as SettingsIcon,
  UserRound,
  Palette,
  Bell,
  ShieldCheck,
  Wallet,
  Info,
  Save,
  Moon,
  Sun,
  CheckCircle,
  Lock,
  Mail,
  Phone,
  TrainFront
} from "lucide-react";

const DEFAULT_PREFERENCES = {
  bookingUpdates: true,
  trainAlerts: true,
  emailNotifications: true
};

export default function Settings() {
  const { user } = useAuth();

  const [theme, setTheme] = useState(
    () => localStorage.getItem("railway-theme") || "dark"
  );

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || ""
  });

  const [preferences, setPreferences] = useState(() => {
    try {
      return {
        ...DEFAULT_PREFERENCES,
        ...JSON.parse(
          localStorage.getItem("railway-notification-preferences") || "{}"
        )
      };
    } catch {
      return DEFAULT_PREFERENCES;
    }
  });

  const [message, setMessage] = useState("");

  useEffect(() => {
    document.body.classList.remove("dark-theme", "light-theme");
    document.body.classList.add(`${theme}-theme`);
    localStorage.setItem("railway-theme", theme);
  }, [theme]);

  function handleProfileChange(event) {
    const { name, value } = event.target;

    setProfile((current) => ({
      ...current,
      [name]: value
    }));
  }

  function saveProfile(event) {
    event.preventDefault();

    // This updates the local display only.
    // Backend profile update will be connected separately.
    const storedUser = JSON.parse(
      localStorage.getItem("train-demo-user") || "{}"
    );

    const updatedUser = {
      ...storedUser,
      name: profile.name.trim()
    };

    localStorage.setItem(
      "train-demo-user",
      JSON.stringify(updatedUser)
    );

    setMessage("Profile changes saved locally.");
  }

  function togglePreference(key) {
    setPreferences((current) => {
      const updated = {
        ...current,
        [key]: !current[key]
      };

      localStorage.setItem(
        "railway-notification-preferences",
        JSON.stringify(updated)
      );

      return updated;
    });
  }

  function changeTheme(value) {
    setTheme(value);
    setMessage(`${value === "dark" ? "Dark" : "Light"} theme selected.`);
  }

  return (
    <div className="settings-page">
      <div className="settings-container">

        <div className="settings-header">
          <div className="settings-heading-icon">
            <SettingsIcon size={30} />
          </div>

          <p className="settings-eyebrow">PREFERENCES & ACCOUNT</p>
          <h1>Settings</h1>
          <p>
            Manage your account, appearance, privacy and application preferences.
          </p>
        </div>

        {message && (
          <div className="settings-message">
            <CheckCircle size={18} />
            {message}
            <button onClick={() => setMessage("")} type="button">
              ×
            </button>
          </div>
        )}

        {/* ACCOUNT SETTINGS */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <UserRound />
            <div>
              <h2>Account Settings</h2>
              <p>Manage your personal account information.</p>
            </div>
          </div>

          <form className="settings-card settings-form" onSubmit={saveProfile}>
            <label>
              Full Name
              <input
                className="field"
                type="text"
                name="name"
                value={profile.name}
                onChange={handleProfileChange}
                required
                maxLength={60}
              />
            </label>

            <label>
              Email Address
              <input
                className="field"
                type="email"
                value={profile.email}
                readOnly
              />
              <small>Email editing is not enabled yet.</small>
            </label>

            <label>
              Phone Number
              <input
                className="field"
                type="tel"
                name="phone"
                value={profile.phone}
                onChange={handleProfileChange}
                placeholder="Enter your phone number"
              />
              <small>Saved locally until a backend profile API is connected.</small>
            </label>

            <button className="settings-primary-btn" type="submit">
              <Save size={17} />
              Save Profile
            </button>
          </form>
        </section>

        {/* APPEARANCE */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <Palette />
            <div>
              <h2>Appearance</h2>
              <p>Choose your preferred application theme.</p>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-theme-options">
              <button
                type="button"
                className={`settings-theme-option ${theme === "light" ? "selected" : ""}`}
                onClick={() => changeTheme("light")}
              >
                <Sun size={24} />
                <strong>Light Mode</strong>
                <span>Bright appearance</span>
                {theme === "light" && <CheckCircle />}
              </button>

              <button
                type="button"
                className={`settings-theme-option ${theme === "dark" ? "selected" : ""}`}
                onClick={() => changeTheme("dark")}
              >
                <Moon size={24} />
                <strong>Dark Mode</strong>
                <span>Dark appearance</span>
                {theme === "dark" && <CheckCircle />}
              </button>
            </div>
          </div>
        </section>

        {/* NOTIFICATION PREFERENCES */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <Bell />
            <div>
              <h2>Notification Preferences</h2>
              <p>Control which updates you want to receive.</p>
            </div>
          </div>

          <div className="settings-card">
            {[
              {
                key: "bookingUpdates",
                title: "Booking Updates",
                description: "Receive booking confirmation and ticket updates."
              },
              {
                key: "trainAlerts",
                title: "Train Alerts",
                description: "Receive train status and journey alerts."
              },
              {
                key: "emailNotifications",
                title: "Email Notifications",
                description: "Receive relevant notifications through email."
              }
            ].map((item) => (
              <div className="settings-preference" key={item.key}>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences[item.key]}
                  className={`settings-switch ${preferences[item.key] ? "active" : ""}`}
                  onClick={() => togglePreference(item.key)}
                  aria-label={`Toggle ${item.title}`}
                >
                  <span />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* PRIVACY */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <ShieldCheck />
            <div>
              <h2>Privacy & Security</h2>
              <p>Manage your account security.</p>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-info-row">
              <Lock />
              <div>
                <h3>Password Security</h3>
                <p>Keep your account password secure.</p>
              </div>
            </div>

            <p className="settings-note">
              Password changes are not connected yet. We'll integrate your
              existing authentication backend before enabling this feature.
            </p>
          </div>
        </section>

        {/* WALLET */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <Wallet />
            <div>
              <h2>Wallet Settings</h2>
              <p>View information about your demo payment wallet.</p>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-info-row">
              <Wallet />
              <div>
                <h3>Demo Wallet</h3>
                <p>Wallet balance and transaction history.</p>
              </div>
            </div>

            <p className="settings-note">
              Wallet information will appear here once we connect your
              existing wallet data.
            </p>
          </div>
        </section>

        {/* ABOUT */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <Info />
            <div>
              <h2>About Application</h2>
              <p>Information about Where Is My Train.</p>
            </div>
          </div>

          <div className="settings-card settings-about">
            <div className="settings-about-icon">
              <TrainFront size={32} />
            </div>

            <div>
              <h3>Where Is My Train</h3>
              <p>MERN Stack Railway Booking Application</p>
              <span>Version 1.0.0 · Demo Project</span>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
window.dispatchEvent(
  new CustomEvent("railway-theme-change", {
    detail: theme,
  })
);