const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema({
    bannerPicture: { type: String, required: true },
    link: { type: String, required: true }
}, {
    timestamps: true
});

const banners = mongoose.model('banners', bannerSchema);

module.exports = banners;