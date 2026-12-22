const mongoose = require('mongoose');
const flights = require('../../models/flightsSchema.js');

module.exports = {
    allFlights: async (req, res) => {
        try {
            const allFlights = await flights.find().sort({ createdAt: -1 });
            return res.render('flights', {
                allFlights: allFlights,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', 'Internal server error');
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    addFlights: async (req, res) => {
        try {
            const { flightName, flightNumber, departureDate, timing, startingCode, endingCode, startingFrom, ending } = req.body;
            const newData = await flights.create({ flightName: flightName, flightNumber: flightNumber, departureDate: departureDate, timing: timing, startingCode: startingCode, endingCode: endingCode, startingFrom: startingFrom, ending: ending });
            if (!newData) {
                req.flash('error', 'Error while uploading Flights')
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'Flight added successfully');
            return res.redirect('/superadmin/allflights');
        } catch (error) {
            console.log('error', error)
            req.flash('error', 'Internal server error');
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    udpateFlights: async (req, res) => {
        try {
            const flightId = req.params.id;
            const flightExists = await flights.findById(flightId);
            if (!flightExists) {
                req.flash('error', 'Flights not found');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const { flightName, flightNumber, departureDate, timing, startingCode, endingCode, startingFrom, ending } = req.body;
            let updateFields = {
                flightName: flightName || flightExists.flightName,
                flightNumber: flightNumber || flightExists.flightNumber,
                departureDate: departureDate || flightExists.departureDate,
                timing: timing || flightExists.timing,
                startingCode: startingCode || flightExists.startingCode,
                endingCode: endingCode || flightExists.endingCode,
                startingFrom: startingFrom || flightExists.startingFrom,
                ending: ending || flightExists.ending
            }
            const updatedFields = await flights.findByIdAndUpdate(flightId, updateFields, { new: true });
            if (!updatedFields) {
                req.flash('error', 'Error while updating settings');
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'Flight updated successfully');
            return res.redirect('/superadmin/allflights');
        } catch (error) {
            req.flash('error', 'Internal server error');
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    deleteFlights: async (req, res) => {
        try {
            const flightId = req.params.id;
            const flightExists = await flights.findById(flightId);
            if (!flightExists) {
                req.flash('error', 'Flight is not found')
                return res.redirect('/superadmin/superadmindashboard');
            }
            const finalData = await flights.findByIdAndDelete(flightId);
            if (!finalData) {
                req.flash('error', 'Error while deleting the Flights')
                return res.redirect('/superadmin/superadmindashboard')
            }
            req.flash('success', 'Flight deleted successfully');
            return res.redirect('/superadmin/allflights');
        } catch (error) {
            req.flash('error', 'Internal server error');
            return res.redirect('/superadmin/superadmindashboard');
        }
    }
}