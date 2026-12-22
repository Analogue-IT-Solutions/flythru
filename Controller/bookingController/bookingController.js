const mongoose = require('mongoose');
const bookings = require('../../models/bookingSchema.js');
const drivers = require('../../models/driverSchema.js');
const user = require('../../models/userRegistserSchema.js');
const settings = require('../../models/settingSchema.js');
const baggages = require('../../models/baggageSchema.js');

const ObjectId = mongoose.Types.ObjectId;

module.exports = {
    allBookings: async (req, res) => {
        try {
            const allBookings = await bookings
                .find()
                .populate('driver')
                .populate('userId')
                .sort({ createdAt: -1 });
            const allBaggages = await baggages.find();
            const groupedBookings = {};
            allBookings.forEach(booking => {
                const orderId = booking.orderId;
                if (
                    !groupedBookings[orderId] ||
                    new Date(booking.updatedAt) > new Date(groupedBookings[orderId].updatedAt)
                ) {
                    groupedBookings[orderId] = booking;
                }
            });
            const baggageMap = allBaggages.reduce((map, baggage) => {
                map[baggage.orderId] = baggage;
                return map;
            }, {});
            const uniqueBookings = Object.values(groupedBookings)
                .map(booking => {
                    const baggage = baggageMap[booking.orderId] || {};
                    return {
                        ...booking.toObject(),
                        date: baggage.date && baggage.date !== 'N/A'
                            ? new Date(baggage.date).toLocaleDateString('en-US')
                            : 'N/A',
                        pickUpTimings: booking.pickUpTimings || 'N/A',
                        driverDetails: booking.driver
                            ? {
                                email: booking.driver.email,
                                updateStatus: booking.driver.updateStatus,
                                phoneNumber: booking.driver.phoneNumber,
                                isAvailable: booking.driver.isAvailable
                            }
                            : { email: 'N/A', phoneNumber: 'N/A', isAvailable: 'N/A', updateStatus: 'N/A' }
                    };
                })
            uniqueBookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            return res.render('bookings', {
                allBookings: uniqueBookings,
                success: req.flash('success'),
                error: req.flash('error')
            });
        } catch (error) {
            req.flash('error', error.message);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    singlebooking: async (req, res) => {
        try {
            const bookingId = req.params.id;
            if (!mongoose.Types.ObjectId.isValid(bookingId)) {
                return res.status(200).json({ success: false, message: 'Invalid Booking Id' });
            }
            const booking = await bookings
                .findOne({ _id: bookingId }).populate('driver')
                .populate('userId', 'name email phoneNumber');
            if (!booking) {
                return res.status(200).json({ success: false, message: 'Booking not found' });
            }
            return res.status(200).json({
                success: true,
                data: {
                    booking,
                    userName: booking.userId.name,
                    userEmail: booking.userId.email,
                    userPhoneNumber: booking.userId.phoneNumber
                }
            });
        } catch (error) {
            console.error('Error fetching booking:', error);
            return res.status(500).json({ success: false, message: 'Internal Server Error' });
        }
    },
    assignDriver: async (req, res) => {
        try {
            const { bookingId, driverId } = req.body;
            if (!bookingId || !driverId) {
                return res.status(400).json({ success: false, message: 'Booking ID and Driver ID are required' });
            }
            const driver = await drivers.findById(driverId);
            if (!driver || !driver.isAvailable) {
                return res.status(400).json({ success: false, message: 'Driver is not available' });
            }
            const booking = await bookings.findById(bookingId);
            if (!booking) {
                return res.status(404).json({ success: false, message: 'Booking not found' });
            }
            booking.driver = driverId;
            booking.bookingStatus = 'Allocated';
            await booking.save();
            driver.isAvailable = false;
            driver.lastAssignedTime = new Date();
            await driver.save();
            return res.status(200).json({ success: true, message: 'Driver assigned successfully' });
        } catch (error) {
            return res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
        }
    },
    availableDriver: async (req, res) => {
        try {
            const availableDrivers = await drivers.find();
            res.json({ success: true, drivers: availableDrivers });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, message: 'Internal Server Error' });
        }
    },
    allocatingDriver: async (req, res) => {
        try {
            const { driverId } = req.body;
            const bookingId = req.params.id;
            if (!driverId) {
                return res.status(400).json({ success: false, message: 'Driver ID is required' });
            }
            const booking = await bookings.findById(bookingId);
            if (!booking) {
                return res.status(404).json({ success: false, message: 'Booking not found' });
            }
            const setting = await settings.findOne();
            if (!setting.minimumTime) {
                return res.status(400).json({ success: false, message: 'Minimum time setting not found' });
            }
            const minimumTime = parseFloat(setting.minimumTime);
            if (isNaN(minimumTime) || minimumTime <= 0) {
                return res.status(400).json({ success: false, message: 'Invalid minimum time setting' });
            }
            const driver = await drivers.findById(driverId);
            if (!driver) {
                return res.status(400).json({ success: false, message: 'Driver does not exist' });
            }
            const newBookingDate = new Date(booking.date);
            const [hours, minutes, period] = booking.pickUpTimings.match(/(\d+):(\d+) (\w{2})/).slice(1);
            let pickUpHour = parseInt(hours, 10);
            if (period === 'PM' && pickUpHour !== 12) pickUpHour += 12;
            if (period === 'AM' && pickUpHour === 12) pickUpHour = 0;
            newBookingDate.setHours(pickUpHour, parseInt(minutes, 10), 0, 0);
            const existingBookings = await bookings.find({
                driver: driverId,
                bookingStatus: 'Allocated',
                date: booking.date,
            });
            for (const existingBooking of existingBookings) {
                const existingBookingDate = new Date(existingBooking.date);
                const [exHours, exMinutes, exPeriod] = existingBooking.pickUpTimings.match(/(\d+):(\d+) (\w{2})/).slice(1);
                let existingPickUpHour = parseInt(exHours, 10);
                if (exPeriod === 'PM' && existingPickUpHour !== 12) existingPickUpHour += 12;
                if (exPeriod === 'AM' && existingPickUpHour === 12) existingPickUpHour = 0;
                existingBookingDate.setHours(existingPickUpHour, parseInt(exMinutes, 10), 0, 0);
                const timeDifference = Math.abs(newBookingDate - existingBookingDate) / (1000 * 60 * 60);
                if (timeDifference < minimumTime) {
                    return res.status(400).json({
                        success: false,
                        message: `Driver is already allocated for a booking at ${existingBooking.pickUpTimings}. Cannot allocate within ${minimumTime} hours.`,
                    });
                }
            }
            booking.driver = driverId;
            booking.bookingStatus = 'Allocated';
            await booking.save();
            driver.isAvailable = false;
            driver.lastAssignedTime = new Date();
            await driver.save();
            res.status(200).json({ success: true, message: 'Driver assigned successfully!' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, message: 'Internal Server Error' });
        }
    }
}