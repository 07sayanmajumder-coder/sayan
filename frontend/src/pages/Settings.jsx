
import { useEffect, useState, useCallback } from "react";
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
  TrainFront,
  Eye,
  EyeOff,
  RefreshCw,
  PlusCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Server,
  AlertCircle,
  X
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://railway-booking-backend-n1cx.onrender.com/api";

const DEFAULT_PREFERENCES = {
  bookingUpdates: true,
  trainAlerts: true,
  emailNotifications: true
};

export default function Settings() {
  const { user } = useAuth();

  // Theme
  const [theme, setTheme] = useState(
    () => localStorage.getItem("railway-theme") || "dark"
  );

  // Profile
  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || ""
  });

  // Notification preferences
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

  // General messages
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Password
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  // Each password has its own visibility state
  const [showPasswords, setShowPasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false
  });

  const [passwordLoading, setPasswordLoading] = useState(false);

  // Wallet
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [walletLoading, setWalletLoading] = useState(true);
  const [topUpAmount, setTopUpAmount] = useState("");
  const [topUpLoading, setTopUpLoading] = useState(false);

  // Backend
  const [backendStatus, setBackendStatus] = useState("checking");

  // Authentication headers
  const getAuthHeaders = () => {
    const currentToken = localStorage.getItem("train-auth-token");

    return {
      Authorization: `Bearer ${currentToken}`,
      "Content-Type": "application/json"
    };
  };

  // Display success/error messages
  const showMessage = (text, isError = false) => {
    setMessage(isError ? "" : text);
    setErrorMessage(isError ? text : "");
  };

  // Theme synchronization
  useEffect(() => {
    document.body.classList.remove("dark-theme", "light-theme");
    document.body.classList.add(`${theme}-theme`);

    localStorage.setItem("railway-theme", theme);

    window.dispatchEvent(
      new CustomEvent("railway-theme-change", {
        detail: theme
      })
    );
  }, [theme]);

  // Update profile when logged-in user changes
  useEffect(() => {
    setProfile({
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || ""
    });
  }, [user]);

  // Automatically clear messages
  useEffect(() => {
    if (!message && !errorMessage) return;

    const timer = setTimeout(() => {
      setMessage("");
      setErrorMessage("");
    }, 5000);

    return () => clearTimeout(timer);
  }, [message, errorMessage]);

  // Profile input changes
  function handleProfileChange(event) {
    const { name, value } = event.target;

    setProfile((current) => ({
      ...current,
      [name]: value
    }));
  }

  // Save profile locally
  function saveProfile(event) {
    event.preventDefault();

    try {
      const storedUser = JSON.parse(
        localStorage.getItem("train-demo-user") || "{}"
      );

      const updatedUser = {
        ...storedUser,
        name: profile.name.trim(),
        phone: profile.phone.trim()
      };

      localStorage.setItem(
        "train-demo-user",
        JSON.stringify(updatedUser)
      );

      showMessage("Profile changes saved locally.");
    } catch {
      showMessage("Unable to save profile changes.", true);
    }
  }

  // Notification preference changes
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

  // Theme selection
  function changeTheme(value) {
    if (!["dark", "light"].includes(value)) return;

    setTheme(value);

    showMessage(
      `${value === "dark" ? "Dark" : "Light"} theme selected.`
    );
  }

  // Load wallet
  const loadWallet = useCallback(async () => {
    const currentToken = localStorage.getItem("train-auth-token");

    if (!currentToken) {
      setWallet(null);
      setTransactions([]);
      setWalletLoading(false);
      return;
    }

    try {
      setWalletLoading(true);

      const response = await fetch(`${API_URL}/wallet`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${currentToken}`
        }
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load wallet.");
      }

      setWallet(data.wallet);
      setTransactions(data.transactions || []);
    } catch (error) {
      setWallet(null);
      setTransactions([]);
      showMessage(error.message || "Unable to load wallet.", true);
    } finally {
      setWalletLoading(false);
    }
  }, []);

  // Load wallet after login
  useEffect(() => {
    if (user?.email) {
      loadWallet();
    } else {
      setWallet(null);
      setTransactions([]);
      setWalletLoading(false);
    }
  }, [user?.email, loadWallet]);

  // Add demo money
  async function handleAddMoney(event) {
    event.preventDefault();

    const amount = Number(topUpAmount);

    if (!Number.isFinite(amount) || amount < 10 || amount > 50000) {
      showMessage("Enter an amount between ₹10 and ₹50,000.", true);
      return;
    }

    if (!Number.isSafeInteger(Math.round(amount * 100))) {
      showMessage("Please enter a valid amount.", true);
      return;
    }

    if (!localStorage.getItem("train-auth-token")) {
      showMessage("Please log in again to add money.", true);
      return;
    }

    try {
      setTopUpLoading(true);

      const response = await fetch(`${API_URL}/wallet/add-money`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          amount,
          paymentMethod: "UPI"
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Wallet top-up failed.");
      }

      setTopUpAmount("");

      showMessage(
        `₹${amount.toFixed(2)} demo money added successfully.`
      );

      await loadWallet();
    } catch (error) {
      showMessage(error.message || "Unable to add money.", true);
    } finally {
      setTopUpLoading(false);
    }
  }

  // Password input changes
  function handlePasswordChange(event) {
    const { name, value } = event.target;

    setPasswordData((current) => ({
      ...current,
      [name]: value
    }));
  }

  // Toggle individual password visibility
  function togglePasswordVisibility(field) {
    setShowPasswords((current) => ({
      ...current,
      [field]: !current[field]
    }));
  }

  // Change password
  async function handleChangePassword(event) {
    event.preventDefault();

    const {
      currentPassword,
      newPassword,
      confirmPassword
    } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      showMessage("Please complete all password fields.", true);
      return;
    }

    if (newPassword.length < 6) {
      showMessage(
        "New password must contain at least 6 characters.",
        true
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage("New passwords do not match.", true);
      return;
    }

    if (currentPassword === newPassword) {
      showMessage(
        "Your new password must be different from your current password.",
        true
      );
      return;
    }

    if (!localStorage.getItem("train-auth-token")) {
      showMessage("Please log in again to change your password.", true);
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await fetch(
        `${API_URL}/auth/change-password`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify(passwordData)
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to change password.");
      }

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

      setShowPasswords({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false
      });

      showMessage("Your password has been changed successfully.");
    } catch (error) {
      showMessage(error.message || "Password change failed.", true);
    } finally {
      setPasswordLoading(false);
    }
  }

  // Backend health check
  const checkBackend = useCallback(async () => {
    try {
      setBackendStatus("checking");

      const response = await fetch(`${API_URL}/health`);
      const data = await response.json();

      setBackendStatus(
        response.ok && data.success ? "online" : "offline"
      );
    } catch {
      setBackendStatus("offline");
    }
  }, []);

  useEffect(() => {
    checkBackend();
  }, [checkBackend]);

  // Format transaction date
  function formatDate(date) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  }

  // Format wallet amount
  function formatMoney(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // Password field component
  function PasswordField({
    label,
    name,
    value,
    placeholder,
    autoComplete,
    minLength
  }) {
    const isVisible = showPasswords[name];

    return (
      <label className="settings-password-label">
        {label}

        <div className="settings-password-field">
          <input
            className="field"
            type={isVisible ? "text" : "password"}
            name={name}
            value={value}
            onChange={handlePasswordChange}
            autoComplete={autoComplete}
            minLength={minLength}
            required
            placeholder={placeholder}
          />

          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => togglePasswordVisibility(name)}
            aria-label={`${isVisible ? "Hide" : "Show"} ${label}`}
            title={`${isVisible ? "Hide" : "Show"} password`}
          >
            {isVisible ? (
              <EyeOff size={19} />
            ) : (
              <Eye size={19} />
            )}
          </button>
        </div>
      </label>
    );
  }

  return (
    <div className="settings-page">
      <div className="settings-container">

        {/* PAGE HEADER */}
        <div className="settings-header">
          <div className="settings-heading-icon">
            <SettingsIcon size={30} />
          </div>

          <p className="settings-eyebrow">
            PREFERENCES & ACCOUNT
          </p>

          <h1>Settings</h1>

          <p>
            Manage your account, appearance, privacy and application
            preferences.
          </p>
        </div>

        {/* SUCCESS / ERROR MESSAGE */}
        {(message || errorMessage) && (
          <div
            className={`settings-message ${
              errorMessage ? "settings-error" : ""
            }`}
            role="status"
          >
            {errorMessage ? (
              <AlertCircle size={18} />
            ) : (
              <CheckCircle size={18} />
            )}

            <span>{message || errorMessage}</span>

            <button
              type="button"
              onClick={() => {
                setMessage("");
                setErrorMessage("");
              }}
              aria-label="Close message"
            >
              <X size={17} />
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

          <form
            className="settings-card settings-form"
            onSubmit={saveProfile}
          >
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
                placeholder="Enter your full name"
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

              <small>
                Saved locally until a backend profile API is connected.
              </small>
            </label>

            <button
              className="settings-primary-btn"
              type="submit"
            >
              <Save size={17} />
              Save Profile
            </button>
          </form>
        </section>

        {/* APPEARANCE SETTINGS */}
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
                className={`settings-theme-option ${
                  theme === "light" ? "selected" : ""
                }`}
                onClick={() => changeTheme("light")}
                aria-pressed={theme === "light"}
              >
                <Sun size={24} />
                <strong>Light Mode</strong>
                <span>Bright appearance</span>
                {theme === "light" && <CheckCircle />}
              </button>

              <button
                type="button"
                className={`settings-theme-option ${
                  theme === "dark" ? "selected" : ""
                }`}
                onClick={() => changeTheme("dark")}
                aria-pressed={theme === "dark"}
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
                description:
                  "Receive booking confirmation and ticket updates."
              },
              {
                key: "trainAlerts",
                title: "Train Alerts",
                description:
                  "Receive train status and journey alerts."
              },
              {
                key: "emailNotifications",
                title: "Email Notifications",
                description:
                  "Receive relevant notifications through email."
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
                  className={`settings-switch ${
                    preferences[item.key] ? "active" : ""
                  }`}
                  onClick={() => togglePreference(item.key)}
                  aria-label={`Toggle ${item.title}`}
                >
                  <span />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* PRIVACY AND SECURITY */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <ShieldCheck />

            <div>
              <h2>Privacy & Security</h2>
              <p>Manage your account security.</p>
            </div>
          </div>

          <form
            className="settings-card settings-form"
            onSubmit={handleChangePassword}
          >
            <div className="settings-info-row">
              <Lock />

              <div>
                <h3>Change Password</h3>
                <p>Update your account password securely.</p>
              </div>
            </div>

            <PasswordField
              label="Current Password"
              name="currentPassword"
              value={passwordData.currentPassword}
              placeholder="Enter current password"
              autoComplete="current-password"
            />

            <PasswordField
              label="New Password"
              name="newPassword"
              value={passwordData.newPassword}
              placeholder="Enter new password"
              autoComplete="new-password"
              minLength={6}
            />

            <PasswordField
              label="Confirm New Password"
              name="confirmPassword"
              value={passwordData.confirmPassword}
              placeholder="Confirm new password"
              autoComplete="new-password"
              minLength={6}
            />

            <p className="settings-password-hint">
              Your new password must contain at least 6 characters.
            </p>

            <button
              className="settings-primary-btn"
              type="submit"
              disabled={passwordLoading}
            >
              <Lock size={17} />
              {passwordLoading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </section>

        {/* WALLET SETTINGS */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <Wallet />

            <div>
              <h2>Wallet Settings</h2>
              <p>Manage your demo payment wallet and transactions.</p>
            </div>
          </div>

          <div className="settings-card">
            {walletLoading ? (
              <div className="settings-loading">
                <RefreshCw className="settings-spin" size={22} />
                <p>Loading wallet information...</p>
              </div>
            ) : wallet ? (
              <>
                {/* WALLET BALANCE */}
                <div className="settings-wallet-balance">
                  <div>
                    <span>Available Wallet Balance</span>

                    <h2>
                      {wallet.currency === "INR" ? "₹" : ""}
                      {formatMoney(wallet.balance)}
                    </h2>

                    <small>
                      {wallet.status || "Active"} Wallet · Demo Account
                    </small>
                  </div>

                  <div className="settings-wallet-icon">
                    <Wallet size={30} />
                  </div>
                </div>

                {/* ADD MONEY */}
                <form
                  className="settings-topup-form"
                  onSubmit={handleAddMoney}
                >
                  <h3>
                    <PlusCircle size={19} />
                    Add Money to Wallet
                  </h3>

                  <label>
                    Amount (₹)

                    <input
                      className="field"
                      type="number"
                      min="10"
                      max="50000"
                      step="0.01"
                      value={topUpAmount}
                      onChange={(event) =>
                        setTopUpAmount(event.target.value)
                      }
                      required
                      placeholder="Enter amount"
                    />
                  </label>

                  <div className="settings-payment-method">
                    <span>Payment Method</span>
                    <strong>UPI · Demo Payment</strong>
                  </div>

                  <button
                    className="settings-primary-btn"
                    type="submit"
                    disabled={topUpLoading}
                  >
                    <Wallet size={17} />
                    {topUpLoading ? "Adding Money..." : "Add Demo Money"}
                  </button>

                  <p className="settings-note">
                    Demo only. No actual UPI payment or bank transfer
                    takes place.
                  </p>
                </form>

                {/* TRANSACTION HISTORY */}
                <div className="settings-transactions">
                  <div className="settings-transaction-heading">
                    <div>
                      <h3>Transaction History</h3>
                      <p>Your latest wallet transactions.</p>
                    </div>

                    <button
                      type="button"
                      className="settings-refresh-btn"
                      onClick={loadWallet}
                      disabled={walletLoading}
                      aria-label="Refresh wallet"
                    >
                      <RefreshCw size={17} />
                    </button>
                  </div>

                  {transactions.length === 0 ? (
                    <div className="settings-empty-state">
                      <Clock size={25} />
                      <p>No wallet transactions yet.</p>
                    </div>
                  ) : (
                    <div className="settings-transaction-list">
                      {transactions.map((transaction) => (
                        <div
                          className="settings-transaction-item"
                          key={
                            transaction._id ||
                            transaction.transactionId
                          }
                        >
                          <div className="settings-transaction-icon">
                            {transaction.type === "Credit" ? (
                              <ArrowDownLeft size={20} />
                            ) : (
                              <ArrowUpRight size={20} />
                            )}
                          </div>

                          <div className="settings-transaction-details">
                            <strong>
                              {transaction.description || "Wallet transaction"}
                            </strong>

                            <span>
                              {formatDate(transaction.createdAt)}
                            </span>

                            <small>
                              {transaction.transactionId || "Transaction ID unavailable"}
                            </small>
                          </div>

                          <div
                            className={`settings-transaction-amount ${
                              transaction.type === "Credit"
                                ? "credit"
                                : "debit"
                            }`}
                          >
                            {transaction.type === "Credit" ? "+" : "-"}
                            ₹{formatMoney(transaction.amount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="settings-empty-state">
                <AlertCircle size={25} />
                <h3>Wallet unavailable</h3>
                <p>
                  Sign in and check your backend connection to load
                  your wallet.
                </p>

                <button
                  type="button"
                  className="settings-secondary-btn"
                  onClick={loadWallet}
                >
                  <RefreshCw size={17} />
                  Retry
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ABOUT APPLICATION */}
        <section className="settings-section">
          <div className="settings-section-heading">
            <Info />

            <div>
              <h2>About Application</h2>
              <p>Information about Where Is My Train.</p>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-about">
              <div className="settings-about-icon">
                <TrainFront size={32} />
              </div>

              <div>
                <h3>Where Is My Train</h3>
                <p>MERN Stack Railway Booking Application</p>
                <span>Version 1.0.0 · Demo Project</span>
              </div>
            </div>

            <div className="settings-backend-status">
              <div className="settings-info-row">
                <Server />

                <div>
                  <h3>Backend Server</h3>
                  <p>Live API connection status.</p>
                </div>
              </div>

              <div className="settings-status-line">
                <span
                  className={`settings-status-dot ${
                    backendStatus === "online"
                      ? "online"
                      : backendStatus === "offline"
                      ? "offline"
                      : "checking"
                  }`}
                />

                <strong>
                  {backendStatus === "online"
                    ? "Connected"
                    : backendStatus === "offline"
                    ? "Disconnected"
                    : "Checking connection..."}
                </strong>

                <button
                  type="button"
                  className="settings-refresh-btn"
                  onClick={checkBackend}
                  aria-label="Check backend status"
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
