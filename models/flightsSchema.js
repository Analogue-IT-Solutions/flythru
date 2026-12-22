const mongoose = require('mongoose');

const flightsSchema = new mongoose.Schema({
    flightName: { type: String, required: true },
    flightNumber: { type: Number, required: true },
    startingCode: { type: String, required: true },
    endingCode: { type: String, required: true },
    departureDate: { type: Date, required: true }, 
    timing: { type: String, required: true },
    startingFrom: { type: String, required: true },
    ending: { type: String, required: true }
}, {
    timestamps: true
});

const flights = mongoose.model('flights', flightsSchema);

module.exports = flights;