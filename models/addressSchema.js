const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    email: { type: String, required: false, unique: true },
    phoneNumber: { type: Number, required: false },
    name: { type: String, required: false },
    addressData: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    locationName: { type: String, required: true }
}, {
    timestamps: true
});

const address = mongoose.model('address', addressSchema);

module.exports = address;