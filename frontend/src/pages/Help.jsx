
import { useState } from "react";
import {
  HelpCircle,
  Ticket,
  Bell,
  TrainFront,
  Mail,
  ChevronDown,
  ChevronUp,
  Search,
  CalendarDays,
  UserRound,
  CreditCard,
  CheckCircle,
  MapPin,
  Clock,
  FileText,
  MessageCircle
} from "lucide-react";

const helpGuides = [
  {
    id: "booking",
    title: "Ticket Booking",
    description: "Learn how to book and manage your train tickets.",
    icon: Ticket,
    color: "blue",
    steps: [
      {
        title: "Log in to your account",
        description:
          "Open the application and log in using your registered account."
      },
      {
        title: "Open Book Ticket",
        description:
          "Go to the Book Ticket section from the navigation menu."
      },
      {
        title: "Select your train",
        description:
          "Choose your preferred train from the available train list."
      },
      {
        title: "Enter journey details",
        description:
          "Select your journey date and enter the passenger name, age, gender and mobile number."
      },
      {
        title: "Review your booking",
        description:
          "Check the train, route, passenger details, travel class and displayed demo fare."
      },
      {
        title: "Complete demo payment",
        description:
          "Select UPI, Card or Wallet demo payment and press Pay & Confirm Demo Booking."
      },
      {
        title: "View confirmation",
        description:
          "After successful demo processing, your booking confirmation will appear."
      }
    ]
  },
  {
    id: "train",
    title: "Train Information",
    description: "Learn how to search trains and check routes and schedules.",
    icon: TrainFront,
    color: "green",
    steps: [
      {
        title: "Open Train Search",
        description:
          "Navigate to the train search section of the application."
      },
      {
        title: "Choose a train",
        description:
          "Browse the available train catalog and select a train."
      },
      {
        title: "View train details",
        description:
          "Check the train number, train name, source and destination."
      },
      {
        title: "Check the route",
        description:
          "Open the schedule or route information to view the available station details."
      },
      {
        title: "Check live information",
        description:
          "If live train information is available in the application, open the relevant train status section."
      }
    ]
  },
  {
    id: "notifications",
    title: "Notifications",
    description: "Understand booking updates and notification messages.",
    icon: Bell,
    color: "orange",
    steps: [
      {
        title: "Log in to your account",
        description:
          "Make sure you are logged in using the account used for your booking."
      },
      {
        title: "Open Notifications",
        description:
          "Select Notifications from the navigation menu."
      },
      {
        title: "View booking updates",
        description:
          "Check messages related to your demo booking and other account updates."
      },
      {
        title: "Read notification details",
        description:
          "Open a notification to understand the information it contains."
      },
      {
        title: "Check your booking",
        description:
          "If you receive a booking confirmation notification, visit My Bookings to view the saved booking."
      }
    ]
  }
];

export default function Help() {
  const [openGuide, setOpenGuide] = useState(null);
  const [search, setSearch] = useState("");

  function toggleGuide(id) {
    setOpenGuide((current) => current === id ? null : id);
  }

  const filteredGuides = helpGuides.filter((guide) => {
    const query = search.toLowerCase();

    return (
      guide.title.toLowerCase().includes(query) ||
      guide.description.toLowerCase().includes(query) ||
      guide.steps.some(
        (step) =>
          step.title.toLowerCase().includes(query) ||
          step.description.toLowerCase().includes(query)
      )
    );
  });

  return (
    <div className="help-page">
      <div className="help-container">

        {/* Header */}
        <div className="help-header">
          <div className="help-header-icon">
            <HelpCircle size={42} />
          </div>

          <p className="help-eyebrow">HELP CENTER</p>

          <h1>How Can We Help You?</h1>

          <p>
            Find step-by-step assistance with bookings,
            train information, notifications and your account.
          </p>
        </div>

        {/* Search */}
        <div className="help-search">
          <Search size={21} />

          <input
            type="text"
            placeholder="Search for help or a topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Guide cards */}
        <div className="help-grid">

          {filteredGuides.map((guide) => {
            const Icon = guide.icon;
            const isOpen = openGuide === guide.id;

            return (
              <div
                className={`help-card ${isOpen ? "expanded" : ""}`}
                key={guide.id}
              >
                <button
                  className="help-card-trigger"
                  type="button"
                  onClick={() => toggleGuide(guide.id)}
                  aria-expanded={isOpen}
                >
                  <div className={`help-icon ${guide.color}`}>
                    <Icon size={29} />
                  </div>

                  <div className="help-card-heading">
                    <h3>{guide.title}</h3>
                    <p>{guide.description}</p>
                  </div>

                  <span className="help-toggle-icon">
                    {isOpen
                      ? <ChevronUp size={22} />
                      : <ChevronDown size={22} />
                    }
                  </span>
                </button>

                {isOpen && (
                  <div className="help-guide-content">
                    <div className="help-guide-title">
                      <h4>How to use {guide.title}</h4>
                      <span>
                        {guide.steps.length} steps
                      </span>
                    </div>

                    <div className="help-timeline">
                      {guide.steps.map((step, index) => (
                        <div
                          className="help-step"
                          key={step.title}
                        >
                          <div className="help-step-number">
                            {index + 1}
                          </div>

                          <div className="help-step-text">
                            <h5>{step.title}</h5>
                            <p>{step.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="help-guide-footer">
                      <CheckCircle size={18} />
                      <span>
                        Follow these steps to complete the process.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filteredGuides.length === 0 && (
            <div className="help-no-results">
              <Search size={32} />
              <h3>No help topics found</h3>
              <p>
                Try another search term or clear your search.
              </p>

              <button
                type="button"
                onClick={() => setSearch("")}
              >
                Clear Search
              </button>
            </div>
          )}

          {/* Contact support */}
          <div className="help-card contact-help-card">
            <div className="help-card-trigger">
              <div className="help-icon purple">
                <Mail size={29} />
              </div>

              <div className="help-card-heading">
                <h3>Contact Support</h3>
                <p>
                  Have a problem or suggestion? Send a message
                  to our support team.
                </p>
              </div>
            </div>

            <div className="help-contact-content">
              <p>
                Tell us about your issue, feedback or ideas
                for improving the application.
              </p>

              <a
                href="/contact"
                className="help-contact-button"
              >
                <MessageCircle size={18} />
                Contact Us
              </a>
            </div>
          </div>

        </div>

        {/* Bottom help message */}
        <div className="help-bottom">
          <div>
            <h3>Still need assistance?</h3>
            <p>
              Our Contact Support section is available for
              questions, problems and suggestions.
            </p>
          </div>

          <a href="/contact">
            Get Support <span>→</span>
          </a>
        </div>

      </div>
    </div>
  );
}
