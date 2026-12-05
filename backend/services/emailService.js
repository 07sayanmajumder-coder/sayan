
import emailjs from "@emailjs/nodejs";

// Format journey date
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

// Format payment amount
const formatAmount = (amount) => {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return "Not available";
  }

  return `₹${value.toFixed(2)}`;
};

// Send booking confirmation email
const sendBookingConfirmation = async (booking) => {
  try {
    // 1. Read EmailJS credentials
    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    // 2. Validate EmailJS configuration
    if (!serviceId || !templateId || !publicKey || !privateKey) {
      throw new Error(
        "EmailJS environment variables are missing."
      );
    }

    // 3. Validate recipient email
    const recipientEmail = String(
      booking?.userEmail || ""
    ).trim().toLowerCase();

    if (!recipientEmail) {
      throw new Error("Booking recipient email is missing.");
    }

    // 4. Format journey date
    const formattedDate = formatJourneyDate(
      booking.journeyDate
    );

    // 5. Get all passengers
    const passengers = Array.isArray(booking.passengers)
      ? booking.passengers
      : [
          {
            name: booking.passengerName,
            age: booking.passengerAge,
            gender: booking.passengerGender,
            type:
              Number(booking.passengerAge) >= 12
                ? "adult"
                : "child"
          }
        ];

    // 6. Generate passenger details for EmailJS
    const passengerDetails = passengers
      .map((passenger, index) => {
        return [
          `Passenger ${index + 1}`,
          `Name: ${passenger.name || "Not available"}`,
          `Age: ${passenger.age ?? "Not available"}`,
          `Gender: ${passenger.gender || "Not available"}`,
          `Category: ${passenger.type || "Not available"}`
        ].join("\n");
      })
      .join("\n\n");

    const passengerNames = passengers
      .map((passenger) => passenger.name || "Not available")
      .join(", ");

    // 7. Get payment details
    const payment = booking.payment || {};

    const paymentMethod = payment.method || "Not available";

    const transactionId =
      payment.transactionId || "Not available";

    const paymentAmount = formatAmount(payment.amount);

    const paymentStatus = payment.status || "Not available";

    const paidAt = payment.paidAt
      ? new Date(payment.paidAt).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short"
        })
      : "Not available";

    // 8. Prepare EmailJS template variables
    const templateParams = {
      // Recipient
      to_email: recipientEmail,
      email: recipientEmail,

      // Customer details
      user_name: booking.userName || "Customer",
      user_email: recipientEmail,
      phone_number: booking.phoneNumber || "Not provided",

      // Booking details
      booking_id:
        booking._id?.toString() || "Not available",

      pnr:
        booking.pnr ||
        booking._id?.toString() ||
        "Not available",

      booking_status:
        booking.bookingStatus || "Demo Confirmed",

      train_number: booking.trainNumber || "Not available",
      train_name: booking.trainName || "Not available",

      from: booking.from || "Not available",
      to: booking.to || "Not available",

      journey_date: formattedDate,

      travel_class: booking.travelClass || "Not provided",

      // Passenger details
      passenger_count: String(
        booking.passengerCount || passengers.length
      ),

      passenger_name:
        booking.passengerName || passengerNames,

      passenger_age:
        booking.passengerAge ?? "See passenger details",

      passenger_gender:
        booking.passengerGender || "See passenger details",

      passenger_names: passengerNames,

      passenger_details: passengerDetails,

      // Payment details
      payment_method: paymentMethod,
      transaction_id: transactionId,
      payment_amount: paymentAmount,
      payment_status: paymentStatus,
      payment_date: paidAt,

      // Additional information
      email_confirmation: "Booking confirmation",
      booking_created_at: booking.createdAt
        ? new Date(booking.createdAt).toLocaleString("en-IN")
        : "Not available"
    };

    // 9. Debug EmailJS request
    console.log("========== EMAILJS REQUEST ==========");
    console.log("Service ID:", serviceId);
    console.log("Template ID:", templateId);
    console.log("Recipient:", recipientEmail);
    console.log("Passenger count:", passengers.length);
    console.log("Booking PNR:", templateParams.pnr);
    console.log("Payment transaction:", transactionId);
    console.log("=====================================");

    // 10. Send confirmation email
    const response = await emailjs.send(
      serviceId,
      templateId,
      templateParams,
      {
        publicKey,
        privateKey
      }
    );

    // 11. Validate EmailJS response
    if (response.status !== 200) {
      throw new Error(
        `EmailJS returned status ${response.status}: ${response.text}`
      );
    }

    console.log("Booking confirmation accepted by EmailJS.");
    console.log("Recipient:", recipientEmail);
    console.log("EmailJS response:", response.text);

    return response;

  } catch (error) {
    console.error("========== EMAILJS ERROR ==========");
    console.error("Error name:", error?.name);
    console.error("Error message:", error?.message);
    console.error("EmailJS status:", error?.status);
    console.error("EmailJS response:", error?.text);
    console.error("====================================");

    throw error;
  }
};

export default sendBookingConfirmation;
