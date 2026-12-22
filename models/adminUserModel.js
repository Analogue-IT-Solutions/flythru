const mongoose = require('mongoose');
const bcrypt = require('bcryptjs')

const adminSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, required: false, default: "User" },
    otp: { type: Number, required: false },
    otpExpiry: { type: Date, required: false },
    otpStatus: { type: String, required: false }
}, {
    timestamps: true
})

//register
adminSchema.pre('save', async function (next) {
    if (!this.isModified("password")) {
        next();
    }
    const salt = await bcrypt.genSalt(10)
    this.password = await bcrypt.hash(this.password, salt)
})

//login
adminSchema.methods.matchPassword = async function (enterPassword) {
    return await bcrypt.compare(enterPassword, this.password)
}

const admin = mongoose.model('admins', adminSchema);

module.exports = admin;