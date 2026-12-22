const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
    email: { type: String, required: false },
    phoneNumber: { type: Number, required: false },
    name: { type: String, required: false },
    personsCount: { type: Number, required: true },
    baggageCount: { type: Number, required: true },
    baggePictures: { type: String, required: false },
    date: { type: String, required: false },
    pickUpLocation: { type: String, required: false },
    dropOffLocation: { type: String, required: false },
    pickUpTimings: { type: String, required: false },
    orderId: { type: String, default: null },
    paymentUrl: { type: String, default: null },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: "driver" },
    bookingStatus: { type: String, default: "processing" },
    updateStatus: {
        type: String,
        enum: ["Checked In", "Checked Out", "Order Accepted", "Reached Location", "In Transit", "Dropped at Airport", "Client No Response"],
        required: false
    },
    // qrCodes: [{ type: String }]
}, {
    timestamps: true
});

const bookings = mongoose.model('bookings', bookingSchema);

module.exports = bookings;