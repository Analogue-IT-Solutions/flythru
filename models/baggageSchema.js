const mongoose = require('mongoose');

const baggageSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
    email: { type: String, required: false },
    phoneNumber: { type: Number, required: false },
    name: { type: String, required: false },
    personsCount: { type: Number, required: false },
    baggageCount: { type: Number, required: false },
    baggagePictures: [{ type: String, required: true }],
    date: { type: String, required: false },
    pickUpTimings: { type: String, required: false },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: "driver" },
    pickUpLocation: { type: String, required: false },
    dropOffLocation: { type: String, required: false },
    orderId: { type: String, default: null },
    paymentUrl: { type: String, default: null },
    paymentStatus: { type: String, default: "Pending" },
    bookingStatus: { type: String, default: "Pending" },
}, {
    timestamps: true
});

baggageSchema.method('toJSON', function () {
    const { _id, ...object } = this.toObject();
    object.baggageId = _id;
    return object;
});

const baggage = mongoose.model('baggage', baggageSchema);

module.exports = baggage;
// baggage = transactions