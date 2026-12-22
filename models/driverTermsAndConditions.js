const mongoose = require('mongoose');

const driverTermsAndConditionsSchema = new mongoose.Schema({
    drivertermsandcondition: { type: String, required: true },
    driverprivacypolicy: { type: String, required: true }
}, {
    timestamps: true
});

const driverTermsAndConditions = mongoose.model('driverTermsAndConditions', driverTermsAndConditionsSchema);

module.exports = driverTermsAndConditions;