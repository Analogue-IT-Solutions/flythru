const mongoose = require('mongoose');
const driver = require('../../models/driverSchema.js');
const user = require('../../models/userRegistserSchema.js')
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const { generateToken } = require('../../middleWares/authMiddleWare.js');
const bookings = require('../../models/bookingSchema.js');
const baggages = require('../../models/baggageSchema.js')
const driverTermsAndConditions = require('../../models/driverTermsAndConditions.js');
const qrcodes = require("../../models/qrSchema.js");
const address = require('../../models/addressSchema.js');
const fireBaseAdmin = require('firebase-admin');
const notifications = require('../../models/notificationSchema.js');
const { sendPushNotification } = require('../../middleWares/pushNotifications.js')


module.exports = {
    allPayments: async (req, res) => {
        try {
            // const allPayments = await baggage.find();
            return res.render('success', {
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            console.log('error', error);
            req.flash('error', 'Internal server error')
            return res.redirect('/auth/login');
        }
    },
    allDrivers: async (req, res) => {
        try {
            const allDrivers = await driver.find().sort({ createdAt: -1 });
            return res.render("driver", {
                allDrivers: allDrivers,
                success: req.flash("success"),
                error: req.flash("error"),
            });
        } catch (error) {
            console.error(error);
            req.flash("error", "Internal server error");
            return res.redirect("/superadmin/superadmindashboard");
        }
    },
    addDrivers: async (req, res) => {
        try {
            await body('email')
                .notEmpty().withMessage('Email is required')
                .isEmail().withMessage('Valid email is required')
                .run(req);
            await body('phoneNumber')
                .notEmpty().withMessage('Phone Number is required')
                .matches(/^[6-9]\d{9}$/).withMessage('Phone Number must be a valid 10-digit Indian number starting with 6-9')
                .run(req);
            await body('password')
                .notEmpty().withMessage('Password is required')
                .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
                .matches(/[A-Z]/).withMessage('Password must include at least one uppercase letter')
                .matches(/[0-9]/).withMessage('Password must include at least one number')
                .matches(/[@$!%*?&#]/).withMessage('Password must include at least one special character')
                .run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                req.flash('error', errors.array().map(err => err.msg).join(', '));
                return res.redirect('/superadmin/alldrivers');
            }
            const { email, phoneNumber, password, driverName, driverAddress } = req.body;
            if (!email || !phoneNumber || !password) {
                req.flash('error', 'All fields are required');
                return res.redirect('/superadmin/alldrivers');
            }
            const driverExistsByEmail = await driver.findOne({ email: email });
            const driverExistsByPhoneNumber = await driver.findOne({ phoneNumber: phoneNumber });
            if (driverExistsByPhoneNumber) {
                req.flash('error', 'Phone number already exists');
                return res.redirect('/superadmin/alldrivers');
            }
            if (driverExistsByEmail) {
                req.flash('error', 'Email already exists');
                return res.redirect('/superadmin/alldrivers');
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            const driverDetails = await driver.create({ driverAddress: driverAddress, driverName: driverName, email: email, phoneNumber: phoneNumber, password: hashedPassword, role: 'driver' })
            req.flash('success', 'New driver added successfully');
            return res.redirect('/superadmin/alldrivers');
        } catch (error) {
            console.error(error);
            req.flash("error", "Internal server error");
            return res.redirect("/superadmin/superadmindashboard");
        }
    },
    udpateDrivers: async (req, res) => {
        try {
            const driverId = req.params.id;
            const { email, phoneNumber, driverName, driverAddress, status } = req.body;
            const driverExists = await driver.findById(driverId);
            if (!driverExists) {
                req.flash("error", "Driver not found");
                return res.redirect("/superadmin/alldrivers");
            }
            if (driverExists.email !== email) {
                const emailExists = await driver.findOne({ email });
                if (emailExists) {
                    req.flash("error", "Email already registered");
                    return res.redirect("/superadmin/alldrivers");
                }
                driverExists.email = email || driverExists.email;
            }
            if (driverExists.phoneNumber !== phoneNumber) {
                const phoneNumberExists = await driver.findOne({ phoneNumber });
                if (phoneNumberExists) {
                    req.flash("error", "Phone number already registered");
                    return res.redirect("/superadmin/alldrivers");
                }
                driverExists.phoneNumber = phoneNumber || driverExists.phoneNumber;
            }
            driverExists.driverName = driverName || driverExists.driverName;
            driverExists.driverAddress = driverAddress || driverExists.driverAddress;
            driverExists.status = status || driverExists.status;
            await driverExists.save();
            req.flash("success", "Driver updated successfully");
            return res.redirect("/superadmin/alldrivers");
        } catch (error) {
            console.error(error);
            req.flash("error", "Internal server error");
            return res.redirect("/superadmin/superadmindashboard");
        }
    },
    deleteDriver: async (req, res) => {
        try {
            const driverId = req.params.id;
            const driverExists = await driver.findById(driverId);
            if (!driverExists) {
                req.flash("error", "Driver Id not found");
                return res.redirect("/superadmin/alldrivers");
            }
            const finalData = await driver.findByIdAndDelete(driverId);
            if (!finalData) {
                req.flash("error", "Error while deleting the driver");
                return res.redirect("/superadmin/alldrivers");
            }
            req.flash("success", "Driver successfully deleted");
            return res.redirect("/superadmin/alldrivers");
        } catch (error) {
            console.error(error);
            req.flash("error", "Internal server error");
            return res.redirect("/superadmin/superadmindashboard");
        }
    },
    allNotifications: async (req, res) => {
        try {
            const allNotifications = await driverTermsAndConditions.findOne();
            return res.render('driversNotification', {
                allNotifications: allNotifications,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    udpateNotifications: async (req, res) => {
        try {
            const notificationId = req.params.id;
            const notificationExists = await driverTermsAndConditions.findById(notificationId);
            if (!notificationExists) {
                req.flash('error', 'Terms and conditions are not found');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const { drivertermsandcondition, driverprivacypolicy } = req.body;
            let updateFields = {
                drivertermsandcondition: drivertermsandcondition || notificationExists.drivertermsandcondition,
                driverprivacypolicy: driverprivacypolicy || notificationExists.driverprivacypolicy
            }
            const updateNotifications = await driverTermsAndConditions.findByIdAndUpdate(notificationId, updateFields, { new: true });
            if (!updateNotifications) {
                req.flash('error', 'Error while updating notifications');
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'Notifications udpated successfully');
            return res.redirect('/superadmin/notifications')
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    driverLogin: async (req, res) => {
        try {
            const email = req.body.email;
            const password = req.body.password;
            if (!email || !password) {
                return res.status(400).json({ message: 'Credentials are missing.' })
            }
            const driverExists = await driver.findOne({ email: email });
            // console.log(driverExists.driverName)
            if (!driverExists || driverExists.role !== 'driver') {
                return res.status(400).json({ message: "You don't have access to login" });
            }
            if (driverExists.status === 'Inactive') {
                return res.status(400).json({ message: 'Your account is freezed' })
            }
            const driverName = driverExists.driverName;
            const matchedPassword = await bcrypt.compare(password, driverExists.password);
            if (!matchedPassword) {
                return res.status(400).json({ message: 'Password is wrong.' })
            }
            const driverId = driverExists._id;
            const token = generateToken(driverExists._id);
            req.session.isAuth = true;
            req.session.driver = driverExists;
            return res.status(201).json({ message: 'Login successfull', token: token, driverName: driverName, driverId: driverId })
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal server error' })
        }
    },
    sendNotification: async (req, res) => {
        try {
            const { title, body, token } = req.body;
            if (!title || !body || !token) {
                return res.status(400).json({ message: 'All fields (title, body, token) are required' });
            }
            const result = await sendPushNotification(token, title, body);

            return result;
        } catch (error) {
            console.error('Internal server error:', error);
            return res.status(500).json({ message: 'Internal server error', error });
        }
    },
    driverName: async (req, res) => {
        try {
            const driverId = req.session.driver?._id;
            if (!driverId) {
                return res.status(400).json({ message: "Driver Id not found." })
            }
            const driverExists = await driver.findById(driverId);
            if (!driverExists) {
                return res.status(400).json({ message: "Driver doesn't exists" })
            }
            driverName = driverExists.driverName;
            return res.status(200).json({ message: `HELLO ${driverName}` })
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal server error' })
        }
    },
    driverTermsAndCondition: async (req, res) => {
        try {
            const allNotifications = await driverTermsAndConditions.find();
            return res.status(200).json({ allTermsAndConditions: allNotifications })
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allOrders: async (req, res) => {
        try {
            const driverId = req.session.driver?._id;
            if (!driverId) {
                return res.status(400).json({ message: "Driver ID not found." });
            }
            const driverExists = await driver.findById(driverId);
            if (!driverExists) {
                return res.status(400).json({ message: "Driver doesn't exist." });
            }
            const assignedBookings = await bookings.find()
                .populate({
                    path: 'userId',
                    select: 'email name phoneNumber address',
                    populate: {
                        path: 'address',
                        select: 'addressData city state postalCode locationName'
                    }
                })
                .sort({ createdAt: -1 });
            const allBaggages = await baggages.find()
                .populate({
                    path: 'userId',
                    select: 'email name phoneNumber address',
                    populate: {
                        path: 'address',
                        select: 'addressData city state postalCode locationName'
                    }
                })
                .sort({ createdAt: -1 });
            const baggageMap = allBaggages.reduce((map, baggage) => {
                map[baggage.orderId] = {
                    date: baggage.date,
                    pickUpTimings: baggage.pickUpTimings
                };
                return map;
            }, {});
            const bookingsWithDetails = assignedBookings.map(booking => {
                const user = booking.userId || {};
                const addressData = user.address || [];
                const baggageDetails = baggageMap[booking.orderId] || {};
                return {
                    ...booking._doc,
                    email: undefined,
                    name: undefined,
                    phoneNumber: undefined,
                    address: undefined,
                    date: baggageDetails.date || null,
                    pickUpTimings: baggageDetails.pickUpTimings || null,
                };
            });
            return res.status(200).json({ bookings: bookingsWithDetails });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    singleOrder: async (req, res) => {
        try {
            const bookingId = req.params.id;
            const bookingDetails = await bookings.findById(bookingId);
            if (!bookingDetails) {
                return res.status(404).json({ message: 'Booking not found' });
            }
            const userDetails = await user
                .findById(bookingDetails.userId)
                .populate('address', 'addressData city state postalCode locationName ');
            if (!userDetails) {
                return res.status(404).json({ message: 'User not found' });
            }
            const allQrs = await qrcodes.find({ bookings: bookingId });
            const response = {
                bookingDetails,
                user: {
                    name: userDetails.name,
                    phoneNumber: userDetails.phoneNumber,
                    address: userDetails.address,
                },
                allQrs,
            };
            return res.status(200).json(response);
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allQrs: async (req, res) => {
        try {
            const bookingId = req.params.id;
            const bookingDetails = await bookings.findById(bookingId);
            if (!bookingDetails) {
                return res.status(404).json({ message: 'Booking not found' });
            }
            const allQrs = await qrcodes.find({ bookings: bookingId });
            const response = { allQrs };
            return res.status(200).json(response);
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    completedOrders: async (req, res) => {
        try {
            const driverId = req.params.id;
            if (!driverId) {
                return res.status(400).json({ message: "Driver ID is required" });
            }
            const driverDetails = await driver.findById(driverId).populate({
                path: "completedBookings",
                populate: [
                    { path: "userId", select: "name email" },
                    { path: "driver", select: "driverName email" }
                ]
            });
            if (!driverDetails) {
                return res.status(404).json({ message: "Driver not found" });
            }
            const completedBookings = await bookings.find({
                driver: driverId,
                updateStatus: 'Checked Out',
                // bookingStatus: "order completed"
            }).populate([
                { path: "userId", select: "name email" },
                { path: "driver", select: "driverName email" }
            ]);
            driverDetails.completedBookings = completedBookings;
            const responseData = completedBookings.map(booking => ({
                userName: booking.userId?.name || "N/A",
                userEmail: booking.userId?.email || "N/A",
                date: booking.date,
                time: booking.pickUpTimings,
                pickUpLocation: booking.pickUpLocation,
                dropOffLocation: booking.dropOffLocation
            }));
            return res.status(200).json({
                message: "Completed orders fetched successfully",
                data: responseData
            });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },
    udpateStatus: async (req, res) => {
        try {
            const bookingId = req.params.id;
            const { updateStatus } = req.body;
            if (!updateStatus) {
                return res.status(400).json({ message: "updateStatus is required." });
            }
            const validStatuses = [
                "Checked In",
                "Checked Out",
                "Reached Location",
                "In Transit",
                "Order Accepted",
                "Dropped at Airport",
                "Client No Response"
            ];

            if (!validStatuses.includes(updateStatus)) {
                return res.status(400).json({
                    message: `Invalid updateStatus. Allowed values: ${validStatuses.join(", ")}.`,
                });
            }
            const updatedBooking = await bookings.findByIdAndUpdate(
                bookingId,
                { updateStatus },
                { new: true }
            );

            if (!updatedBooking) {
                return res.status(404).json({ message: "Booking not found." });
            }
            return res.status(200).json({
                message: "Booking status updated successfully.",
                bookingDetails: updatedBooking,
            });
        } catch (error) {
            console.error("Error updating booking status:", error);
            return res.status(500).json({ message: "Internal server error." });
        }
    },
    qrCheckInOut: async (req, res) => {
        try {
            const { qrId } = req.body;
            const driverId = req.session.driver?._id;
            if (!driverId) {
                return res.status(401).json({ message: "Unauthorized: Driver ID is missing from the session." });
            }
            if (!qrId) {
                return res.status(400).json({
                    message: "QR ID is required.",
                });
            }
            const qrData = await qrcodes.findById(qrId).populate("bookings");
            if (!qrData) {
                return res.status(404).json({ message: "QR code not found." });
            }
            if (qrData.status === "Active") {
                qrData.status = "Checked In";
                qrData.bookings.qrScanningStatus = "Checked In";
            } else if (qrData.status === "Checked In") {
                qrData.status = "Checked Out";
                qrData.bookings.qrScanningStatus = "Inactive";
            } else if (qrData.status === "Checked Out") {
                qrData.status = "Inactive";
            } else {
                return res.status(400).json({
                    message: "QR code is already inactive or has an invalid status."
                });
            }
            await qrData.save();
            await qrData.bookings.save();
            const driverData = await driver.findById(driverId);
            if (!driverData) {
                return res.status(404).json({ message: "Driver not found." });
            }
            driverData.isAvailable = qrData.status === "Checked Out" ? "Available" : "Not Available";
            driverData.lastAssignedTime = qrData.status === "Checked In" ? new Date() : null;
            await driverData.save();
            return res.status(200).json({
                message: `QR Code successfully ${qrData.status === "Checked In" ? "checked in" : qrData.status === "Checked Out" ? "checked out" : "deactivated"}.`,
                qrStatus: qrData.status,
            });
        } catch (error) {
            console.error("Error in QR Check-In/Out:", error);
            return res.status(500).json({ message: "Internal server error." });
        }
    },
    qrStatusCheckIn: async (req, res) => {
        try {
            const driverId = req.session.driver?._id;
            if (!driverId) {
                return res.status(401).json({ message: "Unauthorized: Driver ID is missing from the session." });
            }
            const bookingId = req.params.id;
            if (!bookingId) {
                return res.status(400).json({ message: "Booking ID is required." });
            }
            const qrList = await qrcodes.find({ bookings: bookingId });
            if (!qrList || qrList.length === 0) {
                return res.status(404).json({ message: "No QR codes found for the booking." });
            }
            const allCheckedOutOrInactive = qrList.every(qr => qr.status === "Checked Out" || qr.status === "Inactive");
            const allCheckedInOrProcessed = qrList.every(qr => qr.status === "Checked In" || qr.status === "Checked Out" || qr.status === "Inactive");
            let checkinStatus = allCheckedOutOrInactive ? "checked out" : allCheckedInOrProcessed ? "completed" : "pending";
            await bookings.findByIdAndUpdate(
                bookingId,
                { checkinStatus },
                { new: true }
            );
            if (allCheckedOutOrInactive) {
                return res.status(200).json({
                    message: "All QR codes are successfully processed (Checked Out or Inactive).",
                    checkinStatus,
                });
            } else if (allCheckedInOrProcessed) {
                return res.status(200).json({
                    message: "All QR codes are successfully processed (Checked In or Inactive).",
                    checkinStatus,
                });
            } else {
                return res.status(200).json({
                    message: "QR code scan is still pending for check-in.",
                    checkinStatus,
                });
            }
        } catch (error) {
            console.error("Error in QR Check-In/Out:", error);
            return res.status(500).json({ message: "Internal server error." });
        }
    },
    // qrStatusCheckIn: async (req, res) => {
    //     try {
    //         const driverId = req.session.driver?._id;
    //         if (!driverId) {
    //             return res.status(401).json({ message: "Unauthorized: Driver ID is missing from the session." });
    //         }
    //         const bookingId = req.params.id;
    //         if (!bookingId) {
    //             return res.status(400).json({ message: "Booking ID is required." });
    //         }
    //         const qrList = await qrcodes.find({ bookings: bookingId });
    //         if (!qrList || qrList.length === 0) {
    //             return res.status(404).json({ message: "No QR codes found for the booking." });
    //         }
    //         const allCheckedIn = qrList.every((qr) => qr.status === "Checked In" || qr.status === 'Checked Out' || qr.status === 'Inactive');
    //         let checkinStatus = allCheckedIn ? "completed" : 'pending';
    //         await bookings.findByIdAndUpdate(
    //             bookingId,
    //             { checkinStatus },
    //             { new: true }
    //         );
    //         if (allCheckedIn) {
    //             return res.status(200).json({
    //                 message: "All QR codes are successfully processed (Checked In or Inactive).",
    //                 checkinStatus,
    //             });
    //         } else {
    //             return res.status(200).json({
    //                 message: "QR code scan is still pending for check in.",
    //                 checkinStatus,
    //             });
    //         }
    //     } catch (error) {
    //         console.error("Error in QR Check-In/Out:", error);
    //         return res.status(500).json({ message: "Internal server error." });
    //     }
    // },
    qrStatusCheckOut: async (req, res) => {
        try {
            const driverId = req.session.driver?._id;
            if (!driverId) {
                return res.status(401).json({ message: "Unauthorized: Driver ID is missing from the session." });
            }
            const bookingId = req.params.id;
            if (!bookingId) {
                return res.status(400).json({ message: "Booking ID is required." });
            }
            const qrList = await qrcodes.find({ bookings: bookingId });
            if (!qrList || qrList.length === 0) {
                return res.status(404).json({ message: "No QR codes found for the booking." });
            }
            const allCheckedOut = qrList.every((qr) => qr.status === "Checked Out" || qr.status === "Inactive");
            let checkOutStatus = allCheckedOut ? "completed" : "pending";
            await bookings.findByIdAndUpdate(
                bookingId,
                { checkOutStatus },
                { new: true }
            );
            if (allCheckedOut) {
                return res.status(200).json({
                    message: "All QR codes are successfully processed (Checked Out or Inactive).",
                    checkOutStatus,
                });
            } else {
                return res.status(200).json({
                    message: "QR code scan is still pending for check out.",
                    checkOutStatus,
                });
            }
        } catch (error) {
            console.error("Error in QR Check-Out:", error);
            return res.status(500).json({ message: "Internal server error." });
        }
    },
}