
import emailjs from "@emailjs/nodejs";

const formatJourneyDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });
};

const sendBookingConfirmation = async (booking) => {
  try {
    // EmailJS configuration
    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    if (!serviceId || !templateId || !publicKey || !privateKey) {
      throw new Error("EmailJS environment variables are missing.");
    }

    // Recipient email
    const recipientEmail = String(
      booking?.userEmail || ""
    ).trim().toLowerCase();

    if (!recipientEmail) {
      throw new Error("Booking recipient email is missing.");
    }

    // Booking information
    const passengerCount = Array.isArray(booking.passengers)
      ? booking.passengers.length
      : Number(booking.passengerCount || 1);

    const templateParams = {
      // Recipient
      to_email: recipientEmail,

      // Customer
      user_name: booking.userName || "Customer",

      // Booking
      booking_id: booking._id?.toString() || "Not available",
      pnr: booking.pnr || "Not available",
      booking_status: booking.bookingStatus || "Demo Confirmed",

      train_number: booking.trainNumber || "Not available",
      train_name: booking.trainName || "Not available",

      from: booking.from || "Not available",
      to: booking.to || "Not available",

      journey_date: formatJourneyDate(booking.journeyDate),

      travel_class: booking.travelClass || "Not available",

      passenger_count: String(passengerCount),

      // My Bookings instruction
      next_step:
        "Log in to your Where Is My Train account and open the My Bookings section to view your complete booking and all passenger details."
    };

    console.log("========== EMAILJS REQUEST ==========");
    console.log("Recipient:", recipientEmail);
    console.log("Booking PNR:", templateParams.pnr);
    console.log("Passenger count:", passengerCount);
    console.log("=====================================");

    // Send ONE confirmation email for this booking
    const response = await emailjs.send(
      serviceId,
      templateId,
      templateParams,
      {
        publicKey,
        privateKey
      }
    );

    if (response.status !== 200) {
      throw new Error(
        `EmailJS returned status ${response.status}: ${response.text}`
      );
    }

    console.log("Booking confirmation email accepted by EmailJS.");

    return response;

  } catch (error) {
    console.error("========== EMAILJS ERROR ==========");
    console.error("Error message:", error?.message);
    console.error("EmailJS status:", error?.status);
    console.error("EmailJS response:", error?.text);
    console.error("====================================");

    throw error;
  }
};

export default sendBookingConfirmation;
