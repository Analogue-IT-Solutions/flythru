const mongoose = require('mongoose');
const Baggage = require('../../models/baggageSchema.js');
const User = require('../../models/userRegistserSchema.js');
const timeSlots = require('../../models/timeSlotSchema.js');
const flights = require('../../models/flightsSchema.js');
const { handleFileUpload } = require('../../middleWares/authMiddleWare.js');

module.exports = {
    addBaggage: async (req, res) => {
        try {
            const userId = req.params.id;
            const baggePictures = req.files ? req.files.baggaePictures : null;
            const { flightId, personsCount, baggageCount, date, time, pickUpLocation, dropOffLocation, pickUpTimings } = req.body;
            const userExists = await User.findById(userId);
            if (!userExists) {
                return res.status(400).json({ message: 'User not found' });
            }
            if (!mongoose.Types.ObjectId.isValid(flightId)) {
                return res.status(400).json({ message: 'Invalid Flight Id.' });
            }
            const flightExists = await flights.findById(flightId);
            if (!flightExists) {
                return res.status(400).json({ message: 'Flight not found.' });
            }
            if (!date) return res.status(400).json({ message: 'Date is required.' });
            if (!time) return res.status(400).json({ message: 'Time is required.' });
            if (!personsCount || personsCount < 1) {
                return res.status(400).json({ message: 'Persons count must be at least 1.' });
            }
            if (!baggageCount || baggageCount < 1) {
                return res.status(400).json({ message: 'Baggage count must be at least 1.' });
            }
            if (!pickUpLocation || !dropOffLocation) {
                return res.status(400).json({ message: 'Pickup and drop-off locations are required.' });
            }
            const baggaePicturesPath = await handleFileUpload(baggePictures, 'baggagePictures');
            const parsedDate = new Date(date);
            if (isNaN(parsedDate)) {
                return res.status(400).json({ message: 'Invalid date format.' });
            }
            const newBaggage = await Baggage.create({ userId, personsCount, baggageCount, slotDetails: { date: parsedDate, time: time }, pickUpLocation, dropOffLocation, pickUpTimings, baggePictures: baggaePicturesPath, paymentStatus: "Pending" });
            if (!newBaggage) {
                return res.status(400).json({ message: 'Error creating baggage details' });
            }
            await User.findByIdAndUpdate(userId, { $push: { baggage: newBaggage._id } });
            return res.status(200).json({
                message: 'Baggage details added successfully. Slot will be booked after payment.',
                baggage: newBaggage
            });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allTimeSlots: async (req, res) => {
        try {
            const allTimeSlots = await timeSlots.find();
            return res.status(200).json({ allTimeSlots })
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    }
}