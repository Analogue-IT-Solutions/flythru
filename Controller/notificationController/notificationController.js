const mongoose = require('mongoose');
const { sendPushNotification } = require('../../middleWares/pushNotifications');
const bookings = require('../../models/bookingSchema.js');
const notifications = require('../../models/notificationSchema.js');
const fireBaseAdmin = require('firebase-admin');

module.exports = {
    sendNotification: async (req, res) => {
        try {
            const { title, body, token } = req.body;
            const result = await sendPushNotification(token, title, body);
            return result;
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: 'Internal server error' })
        }
    },
    userNotification: async (req, res) => {
        try {
            const { bookingId, token } = req.body;
            if (!bookingId) {
                return res.status(400).json({ message: 'Booking Id is required.' })
            }
            const booking = await bookings.findById(bookingId).populate('userId', 'name');
            if (!booking) {
                return res.status(404).json({ message: "Booking not found" });
            }
            if (booking.bookingStatus === "Booked") {
                const userName = booking.userId?.name;
                const title = "Your Service is Confirmed!";
                const body = `Hello ${userName || "User"}, your service is confirmed. We're excited to serve you!`;
                const data = {
                    action: "View Order",
                    daysAgo: "Today's the day. Dummy text adventure is almost there.",
                    bookingId: bookingId.toString(),
                };    
                const message = {
                    notification: { title, body },
                    token,
                    data,
                };
                try {
                    const response = await fireBaseAdmin.messaging().send(message);
                    await notifications.create({
                        userId: booking.userId._id,
                        token,
                        title,
                        body,
                        data,
                    });    
                    return res.status(200).json({
                        message: "Notification sent successfully",
                        response,
                    });
                } catch (error) {
                    console.error("Error sending notification:", error);
                    return res.status(500).json({ message: "Failed to send notification", error });
                }
            } else {
                return res.status(400).json({ message: "Booking status is not 'booked'" });
            }
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },    
}