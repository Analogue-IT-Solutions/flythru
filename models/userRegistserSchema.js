const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userRegisterSchema = new mongoose.Schema({
    email: { type: String, required: false },
    phoneNumber: { type: Number, required: false },
    name: { type: String, required: false },
    password: { type: String, required: false },
    role: { type: String, required: false, default: 'User' },
    otp: { type: String, required: false },
    // paymentStatus: { type: String, default: 'Pending', required: false },
    timeSlot: { type: mongoose.Schema.Types.ObjectId, ref: "timeSlot" },
    address: [{ type: mongoose.Schema.Types.ObjectId, ref: "address" }],
    baggage: [{ type: mongoose.Schema.Types.ObjectId, ref: "baggage" }],
    bookings: [{ type: mongoose.Schema.Types.ObjectId, ref: "bookings" }],
    status: { type: String, required: false, default: 'otpVerification' },
    isAuthenticated: { type: String, required: false, default: 'false' },
    isVerified: { type: Boolean, required: false, default: 'false' }
}, {
    timestamps: true
});


userRegisterSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        return next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});


userRegisterSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

const user = mongoose.model('users', userRegisterSchema);

module.exports = user;
