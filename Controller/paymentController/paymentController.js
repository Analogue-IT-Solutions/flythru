const mongoose = require("mongoose");
const axios = require("axios");
const dotenv = require("dotenv").config();
const User = require('../../models/userRegistserSchema.js')
const baggages = require("../../models/baggageSchema.js");
const bookings = require("../../models/bookingSchema.js");
const settings = require("../../models/settingSchema.js");
const address = require('../../models/addressSchema.js');
const flights = require('../../models/flightsSchema.js');
const drivers = require('../../models/driverSchema.js');
const qrcodes = require('../../models/qrSchema.js')

const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const cancellation = require('../../models/cancellationSchema.js')

const { handleFileUpload } = require('../../middleWares/authMiddleWare.js')

module.exports = {
    createOrder: async (req, res) => {
        try {
            const apiKey = process.env.MYFATOORAH_API_KEY;
            const MYFATOORAH_API_URL = process.env.MYFATOORAH_URL;
            if (!apiKey) {
                return res.status(500).json({ message: "Payment processing failed: Missing API key." });
            }
            const userId = req.session.user?._id;
            if (!userId) {
                return res.status(401).json({ message: "Unauthorized: User session not found." });
            }
            const userExists = await User.findById(userId);
            if (!userExists) {
                return res.status(404).json({ message: "User not found." });
            }
            const baggePictures = req.files && req.files.baggagePictures
                ? Array.isArray(req.files.baggagePictures)
                    ? req.files.baggagePictures
                    : [req.files.baggagePictures]
                : [];    
            const { flightId, personsCount, baggageCount, date, pickUpLocation, dropOffLocation, pickUpTimings } = req.body;
            // console.log(date)
            // if (!mongoose.Types.ObjectId.isValid(flightId)) {
            //     return res.status(400).json({ message: "Invalid Flight Id." });
            // }
            if (!date) {
                return res.status(400).json({ message: "date is required." });
            }
            if (!pickUpLocation) {
                return res.status(400).json({ message: "Pickup location is required." });
            }
            if (!pickUpTimings) {
                return res.status(400).json({ message: "pickUp timings is required." });
            }
            // const flightExists = await flights.findById(flightId);
            // if (!flightExists) {
            //     return res.status(400).json({ message: "Flight not found." });
            // }
            // if (baggePictures.length > 0) {
            //     baggagePicturePath = await handleFileUpload(baggePictures, 'baggagePictures');
            // }
            let baggagePicturePath = [];
            if (baggePictures.length > 0) {
                baggagePicturePath = await Promise.all(
                    baggePictures.map(file => handleFileUpload(file, 'baggagePictures'))
                );
            }
            const settingExists = await settings.findOne().sort({ createdAt: -1 });
            if (!settingExists) {
                return res.status(400).json({ message: "Settings not found." });
            }
            if (!date) {
                return res.status(400).json({ message: "Date is required." });
            }
            const formattedDate = date.split("-").reverse().join("-");
            const baggagePrice = parseFloat(settingExists.baggagePrice);
            if (isNaN(baggagePrice) || baggagePrice <= 0) {
                return res.status(400).json({ message: "Invalid baggage price in settings." });
            }
    
            const invoiceValue = baggageCount * baggagePrice;
    
            const newBaggage = await baggages.create({
                userId,
                name: userExists.name,
                phoneNumber: userExists.phoneNumber,
                personsCount,
                baggageCount,
                date: formattedDate,
                pickUpLocation,
                dropOffLocation,
                pickUpTimings,
                baggePictures: baggagePicturePath,
                paymentStatus: "Pending",
                bookingStatus: "Pending",
            });
            await User.findByIdAndUpdate(userId, { $push: { baggage: newBaggage._id } });
    
            const paymentData = {
                InvoiceValue: invoiceValue,
                Currency: "KWD",
                CustomerEmail: userExists.email,
                UserDefinedField: newBaggage._id.toString(),
                Language: "en",
                DisplayCurrencyIso: "KWD",
                MobileCountryCode: "+965",
                CallBackUrl: `https://yourdomain.com/payment-success?baggageId=${newBaggage._id}`,
                ErrorUrl: `https://yourdomain.com/payment-failed?baggageId=${newBaggage._id}`,
                InvoiceItems: [
                    {
                        ItemName: "Baggage Service",
                        Quantity: Number(baggageCount),
                        UnitPrice: baggagePrice,
                    },
                ],
                PaymentMethodId: "2",
            };
    
            const response = await axios.post(`${MYFATOORAH_API_URL}`, paymentData, {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    Accept: "application/json",
                },
            });

            if (response?.data?.IsSuccess && response?.data?.Data) {
                const { InvoiceId, PaymentURL } = response.data.Data;
                await baggages.findByIdAndUpdate(newBaggage._id, {
                    $set: {
                        paymentStatus: "Pending",
                        bookingStatus: "Pending",
                        orderId: InvoiceId,
                        paymentUrl: PaymentURL,
                    },
                });
                return res.status(200).json({
                    message: "Order created successfully.",
                    date: newBaggage.date,
                    baggage: newBaggage.toObject(),
                    orderId: InvoiceId,
                    price: invoiceValue,
                    paymentUrl: PaymentURL,
                });
            } else {
                console.error("Unexpected response format:", response?.data);
                return res.status(400).json({ message: "Payment processing failed.", error: response?.data });
            }
        } catch (error) {
            console.error("Error creating order:", error);
            return res.status(500).json({ message: "Internal server error", error: error.message });
        }
    },
    verifyOrder: async (req, res) => {
        try {
            const { orderId, userId, baggageId } = req.body;
            if (!orderId || !userId || !baggageId) {
                return res.status(400).json({ message: "Order ID, User ID, and Baggage ID are required." });
            }
            const apiKey = process.env.MYFATOORAH_API_KEY;
            const MYFATOORAH_PAYMENT_URL = process.env.MYFATOORAH_PAYMENT;
            const baggageExists = await baggages.findById(baggageId);
            if (!baggageExists) {
                return res.status(404).json({ message: "Baggage order not found." });
            }
            const userExists = await User.findById(userId);
            if (!userExists) {
                return res.status(404).json({ message: "User not found." });
            }
            if (!userExists.name || !userExists.phoneNumber) {
                return res.status(400).json({ message: "User name and phone number are required for verification." });
            }  
            const addressExists = await address.findOne({ userId });
            if (!addressExists) {
                return res.status(404).json({ message: "User address not found." });
            }
            if (typeof orderId !== "string" || orderId.trim() === "") {
                return res.status(400).json({ message: "Invalid Order ID format." });
            }
            const response = await axios.post(`${MYFATOORAH_PAYMENT_URL}`,
                { Key: orderId, KeyType: "InvoiceId" },
                {
                    headers: {
                        "Authorization": `Bearer ${apiKey}`,
                        "Content-Type": "application/json"
                    }
                }
            );
            const paymentData = response.data;
            if (!paymentData.IsSuccess) {
                return res.status(400).json({ message: "Failed to retrieve payment status.", error: paymentData });
            }
            const transactions = paymentData.Data?.InvoiceTransactions;
            if (!transactions || transactions.length === 0) {
                return res.status(400).json({
                    message: "Payment not yet initiated.",
                    orderId: orderId,
                    paymentStatus: paymentData.Data.InvoiceStatus || "Pending"
                });
            }
            const latestTransaction = transactions[transactions.length - 1];
            const paymentStatus = latestTransaction.TransactionStatus;
            const paymentAmount = latestTransaction.PaidCurrencyValue || baggageExists.baggageCount * baggageExists.baggagePrice;
            if (paymentStatus === "Paid") {
                await baggages.findByIdAndUpdate(baggageId, {
                    $set: {
                        paymentStatus: "Verified",
                        bookingStatus: "Booked",
                        orderId: orderId
                    }
                });    
                const bookingNo = `#${Math.floor(100000 + Math.random() * 900000)}`;
                const newBooking = new bookings({
                    userId: baggageExists.userId,
                    email: baggageExists.email,
                    personsCount: baggageExists.personsCount,
                    baggageCount: baggageExists.baggageCount,
                    pickUpLocation: baggageExists.pickUpLocation,
                    dropOffLocation: baggageExists.dropOffLocation,
                    pickUpTimings: baggageExists.pickUpTimings,
                    orderId,
                    paymentUrl: baggageExists.paymentUrl,
                    bookingStatus: "Booked",
                    paymentAmount: paymentAmount,
                    bookingNo,
                    username: userExists.name,
                    userPhoneNumber: userExists.phoneNumber
                });
                await newBooking.save();
                let qrCodes = [];
                for (let i = 1; i <= baggageExists.baggageCount; i++) {
                    const qrData = JSON.stringify({
                        bookingId: newBooking._id,
                        userId: baggageExists.userId,
                        bookingNo: bookingNo,
                        baggageNumber: i, 
                        personsCount: baggageExists.personsCount,
                        baggageCount: baggageExists.baggageCount,
                        pickUpLocation: baggageExists.pickUpLocation,
                        dropOffLocation: baggageExists.dropOffLocation,
                        pickUpTimings: baggageExists.pickUpTimings,
                        paymentAmount: paymentAmount
                    });    
                    const qrFilename = `${Date.now()}_${i}.png`;
                    const qrFilePath = `./images/qr_codes/${qrFilename}`;
                    if (!fs.existsSync('./images/qr_codes')) {
                        fs.mkdirSync('./images/qr_codes', { recursive: true });
                    }
                    await QRCode.toFile(qrFilePath, qrData);
                    const qrCodeUrl = await handleFileUpload({ name: qrFilename, mv: (dest) => fs.promises.rename(qrFilePath, dest) }, 'qr_codes');
                    qrCodes.push(qrCodeUrl);
                }    
                return res.status(200).json({
                    message: "Payment verification successful. Booking confirmed.",
                    orderId: orderId,
                    paymentStatus: "Verified",
                    baggageId: baggageId,
                    bookingId: newBooking._id,
                    price: paymentAmount,
                    qrCodes, 
                    username: userExists.name,
                    userPhoneNumber: userExists.phoneNumber,
                    userAddress: addressExists
                });
            } else {
                return res.status(400).json({
                    message: "Payment verification failed. Order is not paid.",
                    orderId: orderId,
                    paymentStatus: paymentStatus
                });
            }
        } catch (error) {
            console.log(error, 'error')
            return res.status(500).json({
                message: "Internal server error",
                error: error.response?.data || error.message
            });
        }
    },
    BipassVerifyOrder: async (req, res) => {
        try {
            const { orderId, userId, baggageId } = req.body;
            if (!orderId) {
                return res.status(400).json({ message: "Order Id is required." });
            }
            if (!userId) {
                return res.status(400).json({ message: "User Id is required." });
            }
            if (!baggageId) {
                return res.status(400).json({ message: "Baggage Id is required." });
            }
            if (!mongoose.isValidObjectId(baggageId)) {
                return res.status(400).json({ message: "Invalid Baggage Id." });
            }
            const baggageExists = await baggages.findById(baggageId);
            // console.log(baggageExists)
            if (!baggageExists) {
                return res.status(404).json({ message: "Baggage order not found." });
            }
            if (baggageExists.orderId !== orderId) {
                return res.status(400).json({ message: "Invalid Order ID." });
            }
            if (baggageExists.userId.toString() !== userId) {
                return res.status(400).json({ message: "Invalid User ID. User ID does not match the baggage record." });
            }
            const userExists = await User.findById(userId);
            if (!userExists) {
                return res.status(404).json({ message: "User not found." });
            }
            if (!userExists.name || !userExists.phoneNumber) {
                return res.status(400).json({ message: "User name and phone number are required for verification." });
            }
            const addressExists = await address.findOne({ userId });
            if (!addressExists) {
                return res.status(404).json({ message: "Add address." });
            }
            if (typeof orderId !== "string" || orderId.trim() === "") {
                return res.status(400).json({ message: "Invalid Order ID format." });
            }
            const paymentStatus = "Paid";
            const paymentAmount = baggageExists.baggageCount * baggageExists.baggagePrice;    
            if (paymentStatus === "Paid") {
                await baggages.findByIdAndUpdate(baggageId, {
                    $set: {
                        paymentStatus: "Verified",
                        bookingStatus: "Booked",
                        orderId: orderId
                    }
                });    
                const bookingNo = `#${Math.floor(100000 + Math.random() * 900000)}`;
                const newBooking = new bookings({
                    userId: baggageExists.userId,
                    email: baggageExists.email || userExists.email || `unknown-${Date.now()}@example.com`, 
                    personsCount: baggageExists.personsCount,
                    baggageCount: baggageExists.baggageCount,
                    pickUpLocation: baggageExists.pickUpLocation,
                    dropOffLocation: baggageExists.dropOffLocation,
                    pickUpTimings: baggageExists.pickUpTimings,
                    orderId,
                    paymentUrl: baggageExists.paymentUrl,
                    bookingStatus: "Booked",
                    paymentAmount: paymentAmount,
                    bookingNo,
                    username: userExists.name,
                    userPhoneNumber: userExists.phoneNumber,
                    date: baggageExists.date 
                });
                await newBooking.save();
                await User.findByIdAndUpdate(userId, { $push: { bookings: newBooking._id } });
                for (let i = 1; i <= baggageExists.baggageCount; i++) {
                    const newQrCode = new qrcodes({
                        bookings: newBooking._id,
                        status: "Active"
                    });
                    const savedQr = await newQrCode.save();
                    const qrData = JSON.stringify({
                        qrId: savedQr._id,
                        bookingId: newBooking._id,
                        userId: baggageExists.userId,
                        bookingNo: bookingNo,
                        baggageNumber: i,
                        personsCount: baggageExists.personsCount,
                        baggageCount: baggageExists.baggageCount,
                        pickUpLocation: baggageExists.pickUpLocation,
                        dropOffLocation: baggageExists.dropOffLocation,
                        pickUpTimings: baggageExists.pickUpTimings,
                        paymentAmount: paymentAmount
                    });
                    const qrFilename = `${Date.now()}_${i}.png`;
                    const qrFilePath = `./images/qr_codes/${qrFilename}`;
                    if (!fs.existsSync('./images/qr_codes')) {
                        fs.mkdirSync('./images/qr_codes', { recursive: true });
                    }
                    await QRCode.toFile(qrFilePath, qrData);    
                    const qrCodeUrl = await handleFileUpload(
                        { name: qrFilename, mv: (dest) => fs.promises.rename(qrFilePath, dest) },
                        'qr_codes'
                    );    
                    savedQr.qrPicture = qrCodeUrl;
                    await savedQr.save();
                }    
                const allQrs = await qrcodes.find({ bookings: newBooking._id });
                return res.status(200).json({
                    message: "Payment verification successful. Booking confirmed.",
                    orderId: orderId,
                    paymentStatus: "Verified",
                    baggageId: baggageId,
                    bookingId: newBooking._id,
                    price: paymentAmount,
                    qrCodes: allQrs,
                    username: userExists.name,
                    userPhoneNumber: userExists.phoneNumber,
                    userAddress: addressExists
                });
            } else {
                return res.status(400).json({
                    message: "Payment verification failed. Order is not paid.",
                    orderId: orderId,
                    paymentStatus: paymentStatus
                });
            }
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: "Internal server error", error: error.message });
        }
    }, 
    bookings: async (req, res) => {
        try {
            const userId = req.session.user?._id;
            if (!userId) {
                return res.status(401).json({ message: "Unauthorized: User session not found" });
            }    
            const bookingId = req.params.id;
            if (!bookingId) {
                return res.status(400).json({ message: "Booking ID not found" });
            }
            const baggageExists = await baggages.findOne();
            const pickUpDate = baggageExists?.date || null;
            const time = baggageExists?.pickUpTimings || null;
            const userBooking = await bookings
                .findOne({ _id: bookingId, userId })
                .populate("userId", "email name phoneNumber")
                .populate("driver", "driverName phoneNumber driverAddress");    
            if (!userBooking) {
                return res.status(404).json({ message: "No booking found for this user." });
            }
            const driverDetails = userBooking.driver
                ? {
                      driverName: userBooking.driver.driverName,
                      phoneNumber: userBooking.driver.phoneNumber,
                      driverAddress: userBooking.driver.driverAddress || null,
                  }
                : null;
            const updateStatus = userBooking.updateStatus || "Status not updated yet";
            return res.status(200).json({
                booking: userBooking,
                driver: driverDetails,
                updateStatus,
                pickUpDate,
                time,
            });
        } catch (error) {
            console.error("Error fetching booking details:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },
    activeBookings: async (req, res) => {
        try {
            const userId = req.session.user?._id;
            if (!userId) {
                return res.status(401).json({ message: "Unauthorized: User session not found" });
            }
    
            // Fetch bookings and populate driver data excluding unwanted fields
            const userBookings = await bookings
                .find({ userId })
                .populate({
                    path: 'driver',
                    select: '-baggage -bookings -completedBookings' // Exclude unwanted fields
                });
    
            if (!userBookings.length) {
                return res.status(404).json({ message: "No active bookings found for this user" });
            }
    
            return res.status(200).json({ 
                message: 'Booking details fetched successfully', 
                data: userBookings 
            });
        } catch (error) {
            console.error('Error fetching booking details:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },    
    // activeBookings: async (req, res) => {
    //     try {
    //         const userId = req.session.user?._id;
    //         if (!userId) {
    //             return res.status(401).json({ message: "Unauthorized: User session not found" });
    //         }
    
    //         // Fetch all bookings made by this user and populate both 'driver' and its 'bookings' array
    //         const userBookings = await bookings
    //             .find({ userId })
    //             .populate({
    //                 path: 'driver',
    //                 populate: { path: 'bookings' } // Populate the 'bookings' field inside 'driver'
    //             });
    
    //         if (!userBookings.length) {
    //             return res.status(404).json({ message: "No active bookings found for this user" });
    //         }
    
    //         return res.status(200).json({ 
    //             message: 'Booking details fetched successfully', 
    //             data: userBookings 
    //         });
    //     } catch (error) {
    //         console.error('Error fetching booking details:', error);
    //         return res.status(500).json({ message: 'Internal server error' });
    //     }
    // },    
    // activeBookings: async (req, res) => {
    //     try {
    //         const userId = req.session.user?._id;
    //     if (!userId) {
    //         return res.status(401).json({ message: "Unauthorized: User session not found" });
    //     }
    //     const userBookings = await bookings.find({ userId }).populate('driver');
    //     if (!userBookings.length) {
    //         return res.status(404).json({ message: "No active bookings found for this user" });
    //     }
    //         return res.status(200).json({ 
    //             message: 'Booking details fetched successfully', 
    //             data: userBookings 
    //         });
    //     } catch (error) {
    //         console.error('Error fetching booking details:', error);
    //         return res.status(500).json({ message: 'Internal server error' });
    //     }
    // },
    cancelBooking: async (req, res) => {
        try {
            const userId = req.session.user?._id;
            if (!userId) {
                return res.status(401).json({ message: "Unauthorized: User session not found" });
            }    
            const { bookingId, reasonForCancellation } = req.body; 
            if (!bookingId) {
                return res.status(400).json({ message: 'Booking Id is required.' });
            }
            if (!reasonForCancellation) {
                return res.status(400).json({ message: 'Reason for cancellation is required.' });
            }
            const userBooking = await bookings.findOne({ _id: bookingId, userId }).populate("userId", "email name phoneNumber");
            if (!userBooking) {
                return res.status(404).json({ message: "No booking found for this user." });
            }
            if (userBooking.bookingStatus === "Cancelled") {
                return res.status(400).json({ message: "You have already cancelled this booking." });
            }
            const allCancellation = await cancellation.create({ reasonForCancellation });
            if (!allCancellation) {
                return res.status(400).json({ message: 'Error while cancelling the booking' });
            }
            await bookings.updateOne({ _id: bookingId }, { $set: { bookingStatus: "Cancelled" } });    
            return res.status(200).json({ message: 'Booking cancelled successfully, Your amount will be refunded within "2" days' });
        } catch (error) {
            console.log('error', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    } 
    
} 
    

    
    
    
    
    
    //0.0005 amount means 1 rupee
    // createOrder: async (req, res) => {
    //     try {
    //         const apiKey = process.env.MYFATOORAH_API_KEY;
    //         const MYFATOORAH_API_URL = process.env.MYFATOORAH_URL;
    
    //         if (!apiKey) {
    //             console.error("Missing API Key");
    //             return res.status(500).json({ message: "Payment processing failed: Missing API key." });
    //         }
    
    //         if (!MYFATOORAH_API_URL) {
    //             console.error("Missing MyFatoorah API URL");
    //             return res.status(500).json({ message: "Payment processing failed: Missing API URL." });
    //         }
    
    //         const baggePictures = req.files ? req.files.baggagePictures : null;
    //         const { flightId, personsCount, baggageCount, dateAndtime, pickUpLocation, dropOffLocation, pickUpTimings } = req.body;
    
    //         const baggagePicturePath = await handleFileUpload(baggePictures, 'baggagePictures');

    //         const settingExists = await settings.findOne().sort({ createdAt: -1 });
    //         if (!settingExists) {
    //             return res.status(400).json({ message: "Settings not found." });
    //         }

    //         const baggagePrice = parseFloat(settingExists.baggagePrice);
    //         if (isNaN(baggagePrice) || baggagePrice <= 0) {
    //             return res.status(400).json({ message: "Invalid baggage price in settings." });
    //         }

    //         // Set invoice value to 5 Fils (0.005 KWD)
    //         const invoiceValue = 0.005;

    //         const newBaggage = await baggages.create({
    //             personsCount,
    //             baggageCount,
    //             dateAndtime,
    //             pickUpLocation,
    //             dropOffLocation,
    //             pickUpTimings,
    //             baggagePictures: baggagePicturePath,
    //             paymentStatus: "Pending",
    //             bookingStatus: "Pending"
    //         });
    
    //         const paymentData = {
    //             "InvoiceValue": invoiceValue,
    //             "Currency": "KWD",
    //             "UserDefinedField": newBaggage._id.toString(),
    //             "Language": "en",
    //             "DisplayCurrencyIso": "KWD",
    //             "MobileCountryCode": "+965",
    //             "CallBackUrl": `https://yourdomain.com/auth/success`,
    //             "ErrorUrl": `https://yourdomain.com/auth/failure`,
    //             "InvoiceItems": [
    //                 {
    //                     "ItemName": "Baggage Service",
    //                     "Quantity": 1,
    //                     "UnitPrice": invoiceValue 
    //                 }
    //             ],
    //             "PaymentMethodId": "2"
    //         };

    //         console.log("Sending payment request to:", MYFATOORAH_API_URL);
    //         console.log("Payment Data:", JSON.stringify(paymentData, null, 2));

    //         const response = await axios.post(MYFATOORAH_API_URL, paymentData, {
    //             headers: {
    //                 'Authorization': `Bearer ${apiKey}`,
    //                 'Accept': 'application/json',
    //                 'Content-Type': 'application/json'
    //             }
    //         });

    //         if (response?.data?.IsSuccess && response?.data?.Data) {
    //             const { InvoiceId, PaymentURL } = response.data.Data;

    //             await baggages.findByIdAndUpdate(newBaggage._id, {
        //                 $set: {
    //                     paymentStatus: "Pending",
    //                     bookingStatus: "Pending",
    //                     orderId: InvoiceId,
    //                     paymentUrl: PaymentURL
    //                 }
    //             });

    //             return res.status(200).json({
    //                 message: "Order created successfully.",
    //                 baggage: newBaggage,
    //                 orderId: InvoiceId,
    //                 price: invoiceValue,
    //                 paymentUrl: PaymentURL
    //             });
    //         } else {
    //             console.error("Unexpected response format:", response?.data);
    //             return res.status(400).json({ message: "Payment processing failed.", error: response?.data });
    //         }
    //     } catch (error) {
    //         console.error("Error creating order:", error);
    //         return res.status(500).json({ message: "Internal server error", error: error.message });
    //     }
    // },
//ch code
// verifyOrder: async (req, res) => {
//     try {
//         const { orderId, userId, baggageId } = req.body;
//         if (!orderId || !userId || !baggageId) {
//             return res.status(400).json({ message: "Order ID, User ID, and Baggage ID are required." });
//         }

//         if (typeof orderId !== "string" || orderId.trim() === "") {
//             return res.status(400).json({ message: "Invalid Order ID format." });
//         }

//         const apiKey = process.env.MYFATOORAH_API_KEY;
//         const MYFATOORAH_PAYMENT_URL = process.env.MYFATOORAH_PAYMENT;

//         const baggageExists = await baggages.findById(baggageId);
//         if (!baggageExists) {
//             return res.status(404).json({ message: "Baggage order not found." });
//         }

//         if (baggageExists.paymentStatus === "Paid" ||
//             (baggageExists.paymentStatus === "Verified" && baggageExists.bookingStatus === "Processing")) {
//             return res.status(400).json({ message: "Order is already paid or being processed." });
//         }

//         const baggageCount = baggageExists.personsCount;
//         const settingExists = await settings.findOne().sort({ createdAt: -1 });
//         if (!settingExists) {
//             return res.status(400).json({ message: "Settings not found." });
//         }

//         const baggagePrice = parseFloat(settingExists.baggagePrice);
//         if (isNaN(baggagePrice) || baggagePrice <= 0) {
//             return res.status(400).json({ message: "Invalid baggage price in settings." });
//         }

//         const price = baggageCount * baggagePrice;

//         const response = await axios.post(`${MYFATOORAH_PAYMENT_URL}`,
//             { Key: orderId, KeyType: "InvoiceId" },
//             {
//                 headers: {
//                     "Authorization": `Bearer ${apiKey}`,
//                     "Content-Type": "application/json"
//                 }
//             }
//         );

//         const paymentData = response.data;
//         if (!paymentData.IsSuccess) {
//             return res.status(400).json({ message: "Failed to retrieve payment status.", error: paymentData });
//         }

//         const transactions = paymentData.Data?.InvoiceTransactions;
//         if (!transactions || transactions.length === 0) {
//             return res.status(400).json({
//                 message: "Payment not yet initiated.",
//                 orderId,
//                 paymentStatus: paymentData.Data.InvoiceStatus || "Pending"
//             });
//         }

//         const latestTransaction = transactions[transactions.length - 1];
//         const paymentStatus = latestTransaction.TransactionStatus;
//         const paymentAmount = latestTransaction.PaidCurrencyValue || price;
//         const bookingNo = `#${Math.floor(100000 + Math.random() * 900000)}`;

//         if (paymentStatus === "Paid") {
//             await baggages.findByIdAndUpdate(baggageId, {
//                 $set: { paymentStatus: "Verified", bookingStatus: "Booked", orderId }
//             });

//             const newBooking = new bookings({
//                 userId: baggageExists.userId,
//                 email: baggageExists.email,
//                 personsCount: baggageExists.personsCount,
//                 baggageCount: baggageExists.baggageCount,
//                 baggagePictures: baggageExists.baggagePictures,
//                 pickUpLocation: baggageExists.pickUpLocation,
//                 dropOffLocation: baggageExists.dropOffLocation,
//                 pickUpTimings: baggageExists.pickUpTimings,
//                 orderId,
//                 paymentUrl: baggageExists.paymentUrl,
//                 bookingStatus: "Booked",
//                 paymentAmount,
//                 bookingNo,
//                 price
//             });
//             await newBooking.save();

//             return res.status(200).json({
//                 message: "Payment verification successful. Booking confirmed.",
//                 orderId,
//                 paymentStatus: "Verified",
//                 bookingStatus: "Booked",
//                 baggageId,
//                 bookingId: newBooking._id,
//                 price,
//                 bookingNo
//             });
//         } else {
//             return res.status(400).json({
//                 message: "Payment verification failed. Order is not paid.",
//                 orderId,
//                 paymentStatus
//             });
//         }
//     } catch (error) {
//         return res.status(500).json({
//             message: "Internal server error",
//             error: error.response?.data || error.message
//         });
//     }
// },
 //main
    // createOrder: async (req, res) => {
    //     try {
    //         const apiKey = process.env.MYFATOORAH_API_KEY;
    //         const MYFATOORAH_API_URL = process.env.MYFATOORAH_URL;
    //         if (!apiKey) {
    //             return res.status(500).json({ message: "Payment processing failed: Missing API key." });
    //         }
    //         const userId = req.session.user?._id;
    //         if (!userId) {
    //             return res.status(401).json({ message: "Unauthorized: User session not found" });
    //         }
    //         const userExists = await User.findById(userId);
    //         if (!userExists) {
    //             return res.status(404).json({ message: "User not found" });
    //         }
    //         const baggePictures = req.files ? req.files.baggagePictures : null;
    //         const { flightId, personsCount, baggageCount, dateAndtime, pickUpLocation, dropOffLocation, pickUpTimings } = req.body;
    //         if (!mongoose.Types.ObjectId.isValid(flightId)) {
    //             return res.status(400).json({ message: "Invalid Flight Id." });
    //         }
    //         const flightExists = await flights.findById(flightId);
    //         if (!flightExists) {
    //             return res.status(400).json({ message: "Flight not found." });
    //         }
    //         const baggagePicturePath = await handleFileUpload(baggePictures, 'baggagePictures')
    //         const settingExists = await settings.findOne().sort({ createdAt: -1 });
    //         if (!settingExists) {
    //             return res.status(400).json({ message: "Settings not found." });
    //         }
    //         const baggagePrice = parseFloat(settingExists.baggagePrice);
    //         if (isNaN(baggagePrice) || baggagePrice <= 0) {
    //             return res.status(400).json({ message: "Invalid baggage price in settings." });
    //         }
    //         const invoiceValue = baggageCount * baggagePrice;
    //         const newBaggage = await baggages.create({
    //             userId,
    //             personsCount,
    //             baggageCount,
    //             dateAndtime,
    //             pickUpLocation,
    //             dropOffLocation,
    //             pickUpTimings,
    //             baggagePictures: baggagePicturePath,
    //             paymentStatus: "Pending",
    //             bookingStatus: "Pending"
    //         });
    //         await User.findByIdAndUpdate(userId, { $push: { baggage: newBaggage._id } });
    //         const paymentData = {
    //             InvoiceValue: invoiceValue,
    //             Currency: "KWD",
    //             CustomerEmail: userExists.email,
    //             UserDefinedField: newBaggage._id.toString(),
    //             Language: "en",
    //             DisplayCurrencyIso: "KWD",
    //             MobileCountryCode: "+965",
    //             CallBackUrl: `https://yourdomain.com/payment-success?baggageId=${newBaggage._id}`,
    //             ErrorUrl: `https://yourdomain.com/payment-failed?baggageId=${newBaggage._id}`,
    //             InvoiceItems: [
    //                 {
    //                     ItemName: "Baggage Service",
    //                     Quantity: Number(baggageCount),
    //                     UnitPrice: baggagePrice
    //                 }
    //             ],
    //             PaymentMethodId: "2"
    //         };
    //         const response = await axios.post(`${MYFATOORAH_API_URL}`, paymentData, {
    //             headers: {
    //                 'Authorization': `Bearer ${apiKey}`,
    //                 'Accept': 'application/json'
    //             }
    //         });
    //         if (response?.data?.IsSuccess && response?.data?.Data) {
    //             const { InvoiceId, PaymentURL } = response.data.Data;
    //             await baggages.findByIdAndUpdate(newBaggage._id, {
    //                 $set: {
    //                     paymentStatus: "Pending",
    //                     bookingStatus: "Pending",
    //                     orderId: InvoiceId,
    //                     paymentUrl: PaymentURL
    //                 }
    //             });
    //             return res.status(200).json({
    //                 message: "Order created successfully.",
    //                 baggage: newBaggage,
    //                 orderId: InvoiceId,
    //                 price: invoiceValue,
    //                 paymentUrl: PaymentURL
    //             });
    //         } else {
    //             console.error("Unexpected response format:", response?.data);
    //             return res.status(400).json({ message: "Payment processing failed.", error: response?.data });
    //         }
    //     } catch (error) {
    //         console.error("Error creating order:", error.message);
    //         return res.status(500).json({ message: 'Internal server error', error: error.message });
    //     }
    // },