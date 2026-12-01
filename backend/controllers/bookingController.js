
// Return booking response
return res.status(201).json({
  success: true,

  message: emailSent
    ? "Demo booking saved successfully. Confirmation email sent."
    : "Demo booking saved successfully. Email could not be sent.",

  emailSent,

  booking: {
    bookingId: booking._id,
    _id: booking._id,
    pnr: booking.pnr,

    status: booking.bookingStatus,
    bookingStatus: booking.bookingStatus,

    // Important: include email status inside booking
    emailSent,

    trainNumber: booking.trainNumber,
    trainName: booking.trainName,
    from: booking.from,
    to: booking.to,
    journeyDate: booking.journeyDate,

    passengerName: booking.passengerName,
    passengerAge: booking.passengerAge,
    passengerGender: booking.passengerGender,

    userName: booking.userName,
    userEmail: booking.userEmail,

    phoneNumber: booking.phoneNumber,
    passengerCount: booking.passengerCount,
    travelClass: booking.travelClass,
    createdAt: booking.createdAt
  }
});
