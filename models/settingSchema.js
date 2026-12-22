const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
    baggagePrice: { type: String, required: true },
    termsAndCondition: { type: String, required: true },
    minimumTime: { type: String, required: false },
    privacyPolicy: { type: String, required: true },
    cancellationPolicy: { type: String, required: true },
    refundPolicy: { type: String, required: true },
    deleteaccount: { type: String, required: true }
}, {
    timestamps: true
});

const settings = mongoose.model('settings', settingSchema);

module.exports = settings;