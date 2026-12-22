const mongoose = require('mongoose');

const qrSchema = new mongoose.Schema({
    bookings: { type: mongoose.Schema.Types.ObjectId, ref: "bookings", required: true },
    qrPicture: { type: String, required: false },
    updateStatus: { type: String, enum: ["Checked In", "Checked Out", "Order Accepted", "Reached Location", "In Transit", "Dropped at Airport", "Client No Response"], required: false },
    status: { type: String, enum: ["Active", "Checked In", "Checked Out", "Inactive"], required: true },
}, {
    timestamps: true
});

const qrcodes = mongoose.model('qrcodes', qrSchema);

module.exports = qrcodes;