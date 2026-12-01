
import emailjs from "@emailjs/nodejs";

const sendBookingConfirmation = async (booking) => {
  try {
    // 1. Read EmailJS credentials
    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    // 2. Validate EmailJS configuration
    if (!serviceId || !templateId || !publicKey || !privateKey) {
      throw new Error("EmailJS environment variables are missing.");
    }

    // 3. Validate recipient email
    const recipientEmail = String(booking?.userEmail || "").trim();

    if (!recipientEmail) {
      throw new Error("Booking recipient email is missing.");
    }

    // 4. Format journey date
    const journeyDate = new Date(booking.journeyDate);

    const formattedDate = !Number.isNaN(journeyDate.getTime())
      ? journeyDate.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "long",
          year: "numeric",
          timeZone: "UTC"
        })
      : "Not available";

    // 5. Prepare EmailJS template variables
    const templateParams = {
      to_email: recipientEmail,
      user_name: booking.userName || "Customer",

      pnr: booking.pnr || booking._id?.toString() || "Not available",

      train_number: booking.trainNumber || "Not available",
      train_name: booking.trainName || "Not available",

      from: booking.from || "Not available",
      to: booking.to || "Not available",

      journey_date: formattedDate,

      passenger_name: booking.passengerName || "Not available",
      passenger_age: booking.passengerAge ?? "Not provided",
      passenger_gender: booking.passengerGender || "Not provided",

      travel_class: booking.travelClass || "Not provided"
    };

    // 6. Debug recipient and template configuration
    console.log("========== EMAILJS REQUEST ==========");
    console.log("Service ID:", serviceId);
    console.log("Template ID:", templateId);
    console.log("Recipient:", recipientEmail);
    console.log("Template recipient:", templateParams.to_email);
    console.log("=====================================");

    // 7. Send confirmation email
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

    console.log("Booking confirmation accepted by EmailJS.");
    console.log("Recipient:", recipientEmail);
    console.log("EmailJS response:", response.text);

    return response;

  } catch (error) {
    console.error("========== EMAILJS ERROR ==========");
    console.error("Error object:", error);
    console.error("Error name:", error?.name);
    console.error("Error message:", error?.message);
    console.error("EmailJS status:", error?.status);
    console.error("EmailJS response:", error?.text);
    console.error("====================================");

    throw error;
  }
};

export default sendBookingConfirmation;
