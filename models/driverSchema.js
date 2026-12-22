const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
    email: { type: String, required: false, unique: true },
    phoneNumber: { type: Number, required: false },
    name: { type: String, required: false },
    baggage: [{ type: mongoose.Schema.Types.ObjectId, ref: "baggage" }],
    bookings: [{ type: mongoose.Schema.Types.ObjectId, ref: "bookings" }],
    completedBookings: [{ type: mongoose.Schema.Types.ObjectId, ref: "bookings" }],
    //body
    updateStatus: { type: String, enum: ["Checked In", "Checked Out", "Order Accepted", "In Transit", "Dropped at Airport", "Client No Response"], required: false },
    driverName: { type: String, required: false },
    driverAddress: { type: String, required: false },
    email: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['driver'], default: 'driver' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    isAvailable: { type: String, required: false, default: 'Not yet started' },
    lastAssignedTime: { type: Date },
}, {
    timestamps: true
});


const driver = mongoose.model('driver', driverSchema);

module.exports = driver;