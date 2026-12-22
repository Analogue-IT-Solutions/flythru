const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const nodemailer = require('nodemailer');
const user = require('../../models/userRegistserSchema.js');
const feedback = require('../../models/feedBackSchema.js');
const address = require('../../models/addressSchema.js');
const { isValidPassword, generateToken, sendMailOTP } = require('../../middleWares/authMiddleWare');

const isValidEmail = async (email) => {
    const allowedDomains = [
        'gmail.com', 'gmailgmail.com', 'gmailgmail.in', 'org', 'net', 'edu', 'gov',
        'in', 'us', 'uk', 'au', 'ca', 'ea'
    ];

    const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
    const specialCharAtStartRegex = /^[!@#$%^&*()_+{}|:"<>?,./;'[\]\-=]/;
    const specialCharOnlyRegex = /^[!@#$%^&*()_+{}|:"<>?,./;'[\]\-=]+$/;
    const consecutiveDotsRegex = /\.{2,}/;

    try {
        if (email !== email.trim()) {
            throw new Error('Email should not contain leading or trailing spaces.');
        }
        email = email.trim();

        if (!emailRegex.test(email)) {
            throw new Error('Email should not start with special characters.');
        }

        if (/[A-Z]/.test(email)) {
            throw new Error('Email should not contain uppercase letters.');
        }

        if (specialCharAtStartRegex.test(email)) {
            throw new Error('Email should not start with special characters.');
        }

        const [localPart, domainPart] = email.toLowerCase().split('@');

        if (consecutiveDotsRegex.test(localPart) || consecutiveDotsRegex.test(domainPart)) {
            throw new Error('Email should not contain consecutive dots.');
        }

        if (!localPart || specialCharOnlyRegex.test(localPart)) {
            throw new Error('Email local part cannot consist only of special characters.');
        }

        if (!domainPart || domainPart.split('.').length < 2) {
            throw new Error('Invalid email format. It should be in the format example@gmail.com.');
        }

        const domainParts = domainPart.split('.');
        const domainName = domainParts.slice(0, -1).join('.');
        const domainWords = domainName.match(/[a-z0-9]+/g) || [];

        for (let i = 0; i < domainWords.length - 1; i++) {
            if (domainWords[i] === domainWords[i + 1]) {
                throw new Error('Invalid domain format. Domain name should not contain repeated words.');
            }
        }

        const topLevelDomain = domainParts[domainParts.length - 1];

        if (!allowedDomains.includes(domainPart) && !allowedDomains.includes(topLevelDomain)) {
            throw new Error('Email domain is not allowed. Please provide an email with a valid domain.');
        }

        return { isValid: true, message: 'Email is valid and accepted!' };

    } catch (error) {
        return { isValid: false, status: 400, message: error.message };
    }
};

const isGeneratedOtp = () => Math.floor(1000 + Math.random() * 9000);

module.exports = {
    userRegister: async (req, res) => {
        await body('email')
            .notEmpty().withMessage('Email is a required field.')
            .custom(value => {
                if (value !== value.trim()) {
                    throw new Error('Email contains leading or trailing spaces.');
                }
                if (/[A-Z]/.test(value)) {
                    throw new Error('Email should not contain uppercase letters.');
                }
                return true;
            })
            .run(req);
        await body('password')
            .notEmpty().withMessage('Password is a required field.')
            .bail()
            .custom(value => {
                if (value !== value.trim()) {
                    throw new Error('The password contains leading spaces.');
                }
                return true;
            })
            .isLength({ min: 8, max: 14 }).withMessage('The password must be 8-14 characters long.')
            .bail()
            .matches(/[A-Z]/).withMessage('The password must include at least 1 uppercase letter.')
            .bail()
            .matches(/[a-z]/).withMessage('The password must include at least 1 lowercase letter.')
            .bail()
            .matches(/[0-9]/).withMessage('The password must include at least 1 number.')
            .bail()
            .matches(/[!@#$%^&*()_+{}:">?]/).withMessage('The password must include at least 1 special character.')
            .run(req)
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const errorMessages = errors.array().map(error => error.msg);
            return res.status(400).json({ errors: errorMessages });
        }
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(422).json({ message: 'Credentials are missing' });
            }
            const userExists = await user.findOne({ email });
            if (userExists) {
                if (userExists.isVerified) {
                    return res.status(400).json({ message: 'Email already exists' });
                } else {
                    const generatedOtp = isGeneratedOtp();
                    const mailSent = await sendMailOTP(email, generatedOtp);

                    if (!mailSent) {
                        return res.status(400).json({ message: 'Failed to send OTP, please try again later' });
                    }
                    userExists.password = password;
                    userExists.otp = generatedOtp;
                    await userExists.save();

                    return res.status(200).json({
                        message: 'OTP sent successfully',
                        token: generateToken(userExists._id),
                        otp: generatedOtp,
                        userId: userExists._id,
                        status: userExists.status,
                        isAuthenticated: userExists.isAuthenticated
                    });
                }
            }
            const generatedOtp = isGeneratedOtp();
            const mailSent = await sendMailOTP(email, generatedOtp);
            if (!mailSent) {
                return res.status(400).json({ message: 'Failed to send OTP, please try again later' });
            }
            const newUser = await user.create({
                email,
                password,
                otp: generatedOtp,
                status: 'otpverification',
                isAuthenticated: false
            });
            return res.status(200).json({
                message: 'OTP sent successfully',
                token: generateToken(newUser._id),
                otp: generatedOtp,
                userId: newUser._id,
                status: newUser.status,
                isAuthenticated: newUser.isAuthenticated
            });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    deleteAccount: async (req, res) => {
        try {
            const userId = req.session.user?.id;
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(400).json({ message: 'User not found' })
            }
            const { reasonForDeleteAccount } = req.body;
            if (!reasonForDeleteAccount) {
                return res.status(400).json({ message: 'Reason field is mandatory' })
            }
            await user.findByIdAndDelete(userId);
            return res.status(200).json({ message: 'Account deleted successfully' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    userVerifyOtp: async (req, res) => {
        try {
            const { otp } = req.body;
            if (!otp) {
                return res.status(400).json({ message: 'OTP is required' });
            }
            const userId = req.session.user?._id;
            if (!userId) {
                return res.status(401).json({ message: 'Unauthorized: User session not found' });
            }
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(404).json({ message: 'User not found' });
            }
            if (userExists.isVerified) {
                return res.status(400).json({ message: "You've already verified, please log in" });
            }
            if (userExists.otp === null) {
                return res.status(400).json({ message: "OTP expired, please register again" });
            }
            const generatedOtp = parseInt(userExists.otp, 10);
            const providedOtp = parseInt(otp, 10);
            if (isNaN(generatedOtp) || isNaN(providedOtp)) {
                return res.status(400).json({ message: 'Invalid OTP format' });
            }
            if (providedOtp !== generatedOtp) {
                return res.status(400).json({ message: 'OTP is incorrect. Please try again' });
            }
            userExists.otp = null;
            userExists.status = 'otpverified';
            userExists.isAuthenticated = true;
            userExists.isVerified = true;
            await userExists.save();
            return res.status(200).json({
                message: 'OTP verified successfully',
                status: userExists.status,
                isAuthenticated: userExists.isAuthenticated
            });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    resendOtp: async (req, res) => {
        try {
            const userId = req.session.user._id;
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(401).json({ message: 'User not found' })
            }
            const generatedOtp = isGeneratedOtp();
            const mailSent = await sendMailOTP(userExists.email, generatedOtp);
            if (!mailSent) {
                return res.status(400).json({ message: 'Failed to send OTP, Please try again later.' })
            }
            userExists.otp = generatedOtp;
            await userExists.save();
            return res.status(200).json({ message: 'OTP resend successfully', otp: generatedOtp })
        } catch (error) {
            console.log('error', error);
            return res.status(400).json({ message: 'Internal server error' })
        }
    },
    userLogin: async (req, res) => {
        try {
            const { email, password } = req.body;

            if (!email) {
                return res.status(400).json({ message: 'Please enter your email.' });
            }
            if (!password) {
                return res.status(400).json({ message: 'Please enter your password.' });
            }
            const validEmail = await isValidEmail(email);
            if (validEmail.isValid !== true) {
                return res.status(validEmail.status || 400).json({ errors: validEmail.message });
            }
            const userExists = await user.findOne({ email });
            if (!userExists) {
                return res.status(400).json({ message: "Email doesn't exist." });
            }
            if (userExists.otp !== null) {
                return res.status(400).json({
                    message: "Please verify OTP first.",
                    status: "otpverification",
                    isAuthenticated: false
                });
            }
            const matchedPassword = await userExists.matchPassword(password);
            if (!matchedPassword) {
                return res.status(400).json({ message: 'Incorrect password.' });
            }
            const token = generateToken(userExists._id);
            req.session.user = userExists;
            req.session.isAuth = true;
            return res.status(200).json({
                message: 'Login successful',
                token,
                status: "otpverified",
                isAuthenticated: true
            });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    feedBack: async (req, res) => {
        try {
            const userId = req.session.user._id;
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(401).json({ message: 'User not found' })
            }
            const { ratingStars, comment } = req.body;
            if (!ratingStars || !comment) {
                return res.status(400).json({ message: 'Please fill required fields' });
            }
            if (ratingStars < 0 || ratingStars > 5) {
                return res.status(400).json({ message: 'Rating should be between 0 and 5 only' });
            }
            if (comment !== comment.trim()) {
                return res.status(400).json({ message: 'Comment should not have leading or trailing spaces' });
            }
            if (comment.trim().length === 0) {
                return res.status(400).json({ message: 'Comment should not be empty' });
            }
            if (comment.length < 10 || comment.length > 500) {
                return res.status(400).json({ message: 'Comment should be between 10 and 500 only' });
            }
            const feedBackExists = await feedback.create({ ratingStars, email: userExists.email, phoneNumber: userExists.phoneNumber, name: userExists.name, comment, userId: userId });
            if (!feedBackExists) {
                return res.status(400).json({ message: 'Error while giving feedback.' })
            }
            await feedBackExists.save();
            return res.status(200).json({ message: 'Your feedback sent successfully' })
        } catch (error) {
            console.log('error', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    getProfile: async (req, res) => {
        try {
            const userId = req.session.user._id;
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(401).json({ message: 'User not found' })
            }
            const userDetails = {
                email: userExists.email,
                phoneNumber: userExists.phoneNumber,
                name: userExists.name
            }
            return res.status(200).json({ userDetails })
        } catch (error) {
            console.log('error', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    editProfile: async (req, res) => {
        try {
            const userId = req.session.user._id;
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(401).json({ message: 'User not found' })
            }
            const { name, phoneNumber } = req.body;
            if (!name) {
                return res.status(400).json({ message: 'Name is required' })
            }
            if (!phoneNumber) {
                return res.status(400).json({ message: 'Phone number is required' })
            }
            if (!name || !phoneNumber) {
                return res.status(400).json({ message: 'Name and Phone number is required' })
            }
            const phoneNumberExists = await user.findOne({ phoneNumber, _id: { $ne: userId } });
            if (phoneNumberExists) {
                return res.status(400).json({ message: 'Phone number is already in use by another user.' });
            }
            const updatedUser = await user.findByIdAndUpdate(
                userId,
                { name, phoneNumber },
                { new: true, runValidators: true }
            );
            return res.status(200).json({
                message: 'Profile updated successfully.',
                user: updatedUser
            });
        } catch (error) {
            console.error('Error updating profile:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allAddress: async (req, res) => {
        try {
            const allAddresses = await address.find();
            if (!allAddresses.length) {
                return res.status(404).json({ message: "No addresses found" });
            }
            const formattedAddresses = allAddresses.map((addr) => ({
                id: addr._id,
                userId: addr.userId,
                addressData: addr.addressData,
                city: addr.city,
                state: addr.state,
                postalCode: addr.postalCode,
                locationName: addr.locationName
            }));
            return res.status(200).json({ addresses: formattedAddresses });
        } catch (error) {
            console.error('Error fetching addresses:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allAddresses: async (req, res) => {
        try {
            const userId = req.session.user._id;
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(401).json({ message: 'User not found' });
            }
            const userAddresses = await address.find({ userId });
            const formattedAddresses = userAddresses.map((addr) => ({
                userId: addr.userId,
                id: addr._id,
                addressData: addr.addressData,
                city: addr.city,
                state: addr.state,
                postalCode: addr.postalCode,
                locationName: addr.locationName
            }));
            return res.status(200).json({ addresses: formattedAddresses });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    addAddress: async (req, res) => {
        try {
            const userId = req.session.user._id;
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(401).json({ message: 'User not found' });
            }
            const { addressData, city, state, postalCode, locationName } = req.body;
            if (!addressData || !city || !state || !postalCode || !locationName) {
                return res.status(400).json({ message: 'Please fill all required fields' });
            }
            const newAddress = await address.create({
                userId,
                email: userExists.email,
                phoneNumber: userExists.phoneNumber,
                name: userExists.name,
                addressData,
                city,
                state,
                postalCode,
                locationName
            });
            if (!newAddress) {
                return res.status(400).json({ message: 'Error while creating the address.' });
            }
            await user.findByIdAndUpdate(userId, { $push: { address: newAddress._id } });
            const updatedUser = await user
                .findById(userId)
                .populate('address', '-__v')
                .select('-password -role -otp -paymentStatus -baggage -status -__v')
                .lean();
            return res.status(200).json(updatedUser);
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    deleteAddress: async (req, res) => {
        try {
            const userId = req.session.user._id;
            const userExistsById = await user.findById(userId);
            if (!userExistsById) {
                return res.status(401).json({ message: 'User not found' })
            }
            const { addressId } = req.body;
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                return res.status(400).json({ message: 'Invalid User ID' });
            }
            if (!mongoose.Types.ObjectId.isValid(addressId)) {
                return res.status(400).json({ message: 'Invalid Address ID' });
            }
            const userExists = await user.findById(userId);
            if (!userExists) {
                return res.status(404).json({ message: 'User not found' });
            }
            const addressExists = await address.findOne({ _id: addressId, userId: userId });
            if (!addressExists) {
                return res.status(404).json({ message: 'Address not found.' });
            }
            userExists.address.pull(addressId);
            await userExists.save();
            await address.findByIdAndDelete(addressId);
            return res.status(200).json({ message: 'Address deleted successfully' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    }
}