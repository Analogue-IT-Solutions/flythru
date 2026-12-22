const axios = require('axios');
const banners = require('../../models/bannerSchema.js');
const services = require('../../models/serviceSchema.js');
const settings = require('../../models/settingSchema.js');
const faqs = require('../../models/faqsSchema.js');
const contactUs = require('../../models/contactUsSchema.js');
const flights = require('../../models/flightsSchema.js');
const driver = require('../../models/driverSchema.js');
const user = require('../../models/userRegistserSchema.js');
const baggage = require('../../models/baggageSchema.js')
const bookings = require('../../models/bookingSchema.js')

const dotenv = require('dotenv').config();

const MYFATOORAH_API_KEY = "your-myfatoorah-api-key";


module.exports = {
    allPaymentSuccess: async (req, res) => {
        try {
            return res.render('success', {
                success: req.flash('success')
            })
        } catch (error) {
            req.flash('error', 'Internal server error')
        }
    },
    intitiatePayment: async (req, res) => {
        try {
            const { amount } = req.body;
            const paymentData = {
                InvoiceAmount: amount,
                Currency: "KWD",
                CustomerName: "John Doe",
                CallBackUrl: "https://yourwebsite.com/payment-success",
                ErrorUrl: "https://yourwebsite.com/payment-failed",
                Language: "en",
                DisplayCurrencyIso: "KWD"
            };
            const response = await axios.post("https://api.myfatoorah.com/v2/ExecutePayment", paymentData, {
                headers: {
                    Authorization: `Bearer YOUR_MYFATOORAH_API_KEY`,
                    "Content-Type": "application/json"
                }
            });
            if (response.data.Data && response.data.Data.PaymentURL) {
                return res.json({ paymentUrl: response.data.Data.PaymentURL });
            } else {
                console.error("Payment initiation failed:", response.data);
                return res.status(400).json({ error: "Payment initiation failed" });
            }
        } catch (error) {
            console.error("Error initiating payment:", error.response?.data || error.message);
            return res.status(500).json({ error: error.response?.data || "Something went wrong" });
        }
    },
    allBanners: async (req, res) => {
        try {
            const allBanners = await banners.find();
            return res.status(200).json({ allBanners });
        } catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allServices: async (req, res) => {
        try {
            const allServices = await services.find();
            return res.status(200).json({ allServices });
        } catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allSettings: async (req, res) => {
        try {
            const allSettings = await settings.find();
            return res.status(200).json({ allSettings });
        } catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allFaqs: async (req, res) => {
        try {
            const allFaqs = await faqs.find();
            return res.status(200).json({ allFaqs });
        } catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allContactUs: async (req, res) => {
        try {
            const allContactUs = await contactUs.find();
            return res.status(200).json({ allContactUs });
        } catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allFlights: async (req, res) => {
        try {
            let { departureDate, flightNumber } = req.body;
            if (!departureDate && !flightNumber) {
                return res.status(400).json({ message: "Departure date or flight number is required." });
            }
            let filter = {};
            if (departureDate) {
                let dateObj = new Date(departureDate);
                let today = new Date();
                today.setHours(0, 0, 0, 0);

                if (isNaN(dateObj.getTime())) {
                    return res.status(400).json({ message: "Invalid date format. Please provide a valid date." });
                }
                if (dateObj < today) {
                    return res.status(400).json({ message: "Select today or a future date." });
                }
                filter.departureDate = dateObj;
            }
            if (flightNumber) {
                filter.flightNumber = flightNumber.trim(); // Ensure it's a trimmed string
            }
            const flightsData = await flights.find(filter);

            if (!flightsData.length) {
                return res.status(400).json({ message: "Invalid flight number or no flights available." });
            }
            return res.status(200).json({ allFlights: flightsData });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allDrivers: async (req, res) => {
        try {
            const allDrivers = await driver.find();
            return res.status(200).json({ allDrivers })
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allFlightDetails: async (req, res) => {
        try {
            const allPlans = await axios.get('https://api.yaarishhh.com/api/plans');
            if (allPlans.status === 200) {
                return res.status(200).json({ allPlans: allPlans.data.allPlans });
            }
            return res.status(400).json({ message: 'Error while fetching the plans' })
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allUsers: async (req, res) => {
        try {
            const allUsers = await user.find().populate('bookings');
            return res.status(200).json({ allUsers })
        } catch (error) {
            return res.status(500).json({ message: 'Internal server error' })
        }
    },
    allBookings: async (req, res) => {
        try {
            const allBookings = await bookings.find();
            return res.status(200).json({ allBookings })
        } catch (error) {
            return res.status(500).json({ message: 'Internal server error' })
        }
    },
    allBookingDetails: async (req, res) => {
        try {
            const userId = req.params.id;
            if (!userId) {
                return res.status(401).json({ message: 'Unauthorized: User ID not found in token' });
            }
            const userExists = await user.findById(userId).populate({
                path: 'baggage',
                match: { bookingStatus: { $in: ['Booked', 'Processing', 'Allocated'] } },
                populate: {
                    path: 'driver',
                    model: 'Driver', 
                    select: 'driverName driverAddress email phoneNumber status isAvailable',
                },
            });
            if (!userExists) {
                return res.status(404).json({ message: 'User not found' });
            }
            const bookings = userExists.baggage.map((booking) => {
                if (!booking.driver) {
                    console.log(`Driver not found for baggage ID: ${booking._id}`);
                }
                return {
                    bookingId: booking._id,
                    personsCount: booking.personsCount,
                    baggageCount: booking.baggageCount,
                    date: booking.date,
                    pickUpLocation: booking.pickUpLocation,
                    dropOffLocation: booking.dropOffLocation,
                    pickUpTimings: booking.pickUpTimings,
                    orderId: booking.orderId,
                    paymentUrl: booking.paymentUrl,
                    paymentStatus: booking.paymentStatus,
                    bookingStatus: booking.bookingStatus,
                    driver: booking.driver
                        ? {
                            driverId: booking.driver._id,
                            driverName: booking.driver.driverName,
                            driverAddress: booking.driver.driverAddress,
                            email: booking.driver.email,
                            phoneNumber: booking.driver.phoneNumber,
                            status: booking.driver.status,
                            isAvailable: booking.driver.isAvailable,
                        }
                        : null,
                };
            });
            return res.status(200).json({
                message: 'Booking details retrieved successfully',
                bookings,
            });
        } catch (error) {
            console.error('Error retrieving booking details:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    // allBookingDetails: async (req, res) => {
    //     try {
    //         const userId = req.session.user?._id;
    //         if (!userId) {
    //             return res.status(401).json({ message: 'Unauthorized: User session not found' });
    //         }
    //         const userExists = await user.findById(userId)
    //             .populate({
    //                 path: 'baggage',
    //                 match: { bookingStatus: { $in: ['Booked', 'Processing', 'Allocated'] } },
    //                 populate: {
    //                     path: 'driver',
    //                     select: 'driverName driverAddress email phoneNumber',
    //                     strictPopulate: false // Disable strict populate
    //                 }
    //             });

    //         if (!userExists) {
    //             return res.status(404).json({ message: 'User not found' });
    //         }
    //         const bookings = userExists.baggage.map(booking => {
    //             const bookingData = {
    //                 bookingId: booking._id,
    //                 personsCount: booking.personsCount,
    //                 baggageCount: booking.baggageCount,
    //                 baggePictures: booking.baggePictures,
    //                 date: booking.date,
    //                 pickUpLocation: booking.pickUpLocation,
    //                 dropOffLocation: booking.dropOffLocation,
    //                 pickUpTimings: booking.pickUpTimings,
    //                 orderId: booking.orderId,
    //                 paymentUrl: booking.paymentUrl,
    //                 paymentStatus: booking.paymentStatus,
    //                 bookingStatus: booking.bookingStatus
    //             };
    //             if (booking.driver) {
    //                 bookingData.driver = {
    //                     driverName: booking.driver.driverName,
    //                     driverAddress: booking.driver.driverAddress,
    //                     email: booking.driver.email,
    //                     phoneNumber: booking.driver.phoneNumber
    //                 };
    //             }
    //             console.log(booking.driver)
    //             return bookingData;
    //         });

    //         return res.status(200).json({ message: 'Booking details retrieved successfully', bookings });
    //     } catch (error) {
    //         console.log('error', error);
    //         return res.status(500).json({ message: 'Internal server error' });
    //     }
    // },
    allFlight: async (req, res) => {
        try {
            const allFlights = await flights.find();
            return res.status(200).json({ allFlights })
        } catch (error) {
            return res.status(500).json({ message: 'Internal server error' })
        }
    }
}