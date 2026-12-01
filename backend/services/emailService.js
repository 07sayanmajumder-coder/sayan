
import emailjs from "@emailjs/nodejs";

const sendBookingConfirmation = async (booking) => {
  try {
    // EmailJS credentials from environment variables
    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    // Check configuration
    if (!serviceId || !templateId || !publicKey || !privateKey) {
      throw new Error("EmailJS environment variables are missing.");
    }

    if (!booking.userEmail) {
      throw new Error("Booking recipient email is missing.");
    }

    // Format journey date
    const journeyDate = new Date(booking.journeyDate);

    const formattedDate = journeyDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    });

    // EmailJS template variables
    const templateParams = {
      to_email: booking.userEmail,
      user_name: booking.userName || "Customer",

      pnr: booking.pnr || booking._id?.toString() || "Not available",

      train_number: booking.trainNumber,
      train_name: booking.trainName,

      from: booking.from,
      to: booking.to,

      journey_date: formattedDate,

      passenger_name: booking.passengerName,
      passenger_age: booking.passengerAge,
      passenger_gender: booking.passengerGender || "Not provided",

      travel_class: booking.travelClass
    };

    // Send email using EmailJS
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
      throw new Error("EmailJS failed to accept the email.");
    }

    console.log("Booking confirmation accepted by EmailJS.");
    console.log("Recipient:", booking.userEmail);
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
