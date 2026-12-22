const express = require('express');
const mongoose = require('mongoose');
const admin = require('../../models/adminUserModel.js')
const { isValidPassword, generateToken } = require('../../middleWares/authMiddleWare.js');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');

const user = require('../../models/userRegistserSchema.js');

const isValidEmail = async (email) => {
    const allowedDomains = ['gmail.com', 'yahoo.com', 'domain.com', 'domain.org', 'domain.ac.in', 'edu.in', 'gov.in', 'nic.in'];
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const specialCharAtStartRegex = /^[!@#$%^&*()_+{}|:"<>?,./;'[\]\-=]/;
    const specialCharOnlyRegex = /^[!@#$%^&*()_+{}|:"<>?,./;'[\]\-=]+$/;

    try {
        email = email.trim();
        if (email !== email.trim()) {
            throw new Error('Email contains leading or trailing spaces');
        }
        if (specialCharAtStartRegex.test(email)) {
            throw new Error('Email should not start with special characters.');
        }
        const [localPart, domainPart] = email.split('@');
        if (specialCharOnlyRegex.test(localPart)) {
            throw new Error('Email local part cannot consist only of special characters.');
        }
        if (!emailRegex.test(email)) {
            throw new Error('Invalid email format.');
        }
        if (!domainPart || domainPart.split('.').length < 2) {
            throw new Error('Invalid email format. It should be in domain@gmail.com format.');
        }
        const domainParts = domainPart.split('.');
        if (domainParts.length < 2) {
            throw new Error('Invalid email format. It should be in domain@gmail.com format.');
        }
        const isAllowedDomain = allowedDomains.some(domain => domainPart.toLowerCase().endsWith(domain));
        if (!isAllowedDomain) {
            throw new Error('Email domain is not allowed. Please provide an email with a valid domain.');
        }
        return { isValid: true, message: 'Email is valid and accepted!' };
    } catch (error) {
        return { isValid: false, status: 400, message: error.message };
    }
};

function isValidPasswords(password) {
    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])[A-Za-z\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]{8,14}$/;
    return passwordPattern.test(password);
}

isGeneratedOtp = () => {
    return Math.floor(1000 + Math.random() * 9000);
}
let otpStore = {}

module.exports = {
    index: async (req, res) => {
        try {
            return res.render('superAdminIndex', {
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', 'Internal server error');
            return res.redirect('/auth/login')
        }
    },
    register: async (req, res) => {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ message: 'Fields are missing' });
            }
            const validEmail = await isValidEmail(email);
            if (validEmail.isValid !== true) {
                return res.status(validEmail.status || 400).json({ errors: validEmail.message });
            }
            const userExistsByEmail = await admin.findOne({ email });
            if (userExistsByEmail) {
                return res.status(409).json({ message: "This email address is already registered." });
            }
            const matchPassword = isValidPassword(password);
            if (!matchPassword) {
                return res.status(400).json({ message: 'The password must be 8-14 characters long and include at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character. Please adjust your password accordingly.' })
            }
            const userExists = await admin.create({ email, password });
            if (!userExists) {
                return res.status(400).json({ message: 'Error while creating the user' })
            }
            return res.status(201).json({ message: 'Account created successfully' });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: 'Internal server error' })
        }
    },
    login1: async (req, res) => {
        try {
            const { email, password } = req.body;
            const emailRegex = /^(?!.*\.\.)(?!\.)[a-zA-Z0-9._%+-]+(?<!\.)@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ message: 'Invalid email format' });
            }
            if (!email) {
                return res.status(400).json({ message: 'Please enter email.' });
            }
            let userExists = await admin.findOne({ email: email });
            if (!userExists) {
                userExists = await user.findOne({ email: email });
            }
            if (!userExists) {
                return res.status(400).json({ message: 'Account doesn\'t exist.' });
            }
            if (userExists.role !== "admin") {
                return res.status(400).json({ message: 'You don\'t have admin access.' });
            }
            const matchedPassword = await userExists.matchPassword(password);
            if (!matchedPassword) {
                return res.status(400).json({ message: 'Password is wrong.' });
            }
            req.session.save(err => {
                if (err) {
                    return next(err);
                }
                req.session.isAuth = true;
                req.session.admin = userExists;
                req.flash('success', 'Login successfull');
                return res.status(200).json({ message: '' });
            });
        } catch (error) {
            req.flash('error', "Internal server error");
            return res.redirect('/auth/login');
        }
    },
    forgotPassword: async (req, res) => {
        try {
            return res.render('superAdminForgotPassword', {
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', "Internal server error");
            return res.redirect('/auth/login');
        }
    },
    sendOtp: async (req, res) => {
        try {
            const { email } = req.body;
            // if (!isValidEmail(email)) {
            //     req.flash('error', 'Invalid email format');
            //     return res.redirect('/auth/forgotpassword')
            // }
            const mailDetails = await isValidEmail(email);
            if (!mailDetails.isValid) {
                req.flash('error', 'Invalid email format');
                return res.redirect('/auth/forgotpassword');
            }
            const adminExists = await admin.findOne({ email: email });
            if (!adminExists || adminExists.role !== "Super Admin") {
                req.flash("error", "Email doesn't have admin access");
                return res.redirect('/auth/forgotpassword');
            }
            const generatedOtp = isGeneratedOtp();
            otpStore['otp'] = generatedOtp;
            otpStore['email'] = email;
            otpStore['time'] = Date.now();
            // console.log(otpStore);
            let mailSent = false;
            const transporter = nodemailer.createTransport({
                service: "gmail",
                auth: {
                    user: "maheswarreddykanala@gmail.com",
                    pass: "loqi qstt hjoj nhzj"
                }
            });
            const mailOptions = {
                from: "maheswarreddykanala@gmail.com",
                to: email,
                subject: "VERIFICATION MAIL",
                html: `
                <h2 style="color: #333;">OTP Verification</h2>
                <p>Dear User,</p>
                <p>Your one-time password (OTP) is:</p>
                <p style="font-size: 24px; background-color: #ffffff; color: #000000; padding: 10px; border-radius: 5px; text-align: center;">
                    ${generatedOtp}
                </p>
                <p>Please, Don't share your OTP with anyone. It is valid for only 10 minutes.</p>
                <p>Thank you for using EduConnect.</p>
                <p>Best regards,</p>
                <p><strong>The EduConnect Team</strong></p>
                `};
            // <p>If you did not request this OTP, please contact support immediately.</p>
            try {
                await transporter.sendMail(mailOptions);
                mailSent = true;
            } catch (error) {
                console.log(error);
                mailSent = false;
            }
            if (!mailSent) {
                return res.status(429).json({ message: "Failed to send otp" });
            }
            req.flash("success", "Otp Sent Successfully");
            return res.redirect(`/auth/otp?email=${email}`);
        } catch (error) {
            req.flash('error', "Internal server error");
            return res.redirect('/auth/login');
        }
    },
    otpGet: async (req, res) => {
        try {
            const email = otpStore['email'];
            return res.render('superAdminOtpScreen', {
                Email: email,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/auth/forgotpassword");
        }
    },
    verifyOtp: async (req, res) => {
        try {
            const referer = req.headers.referer;
            const email = otpStore['email'];
            const time = otpStore['time'];
            const userOtp = req.body.otp;
            const timeExpiry = Date.now();
            const expirationTime = 10 * 60 * 1000;
            const generatedOtp = otpStore['otp'];
            if (!generatedOtp) {
                req.flash('error', 'Invalid OTP');
                return res.redirect(referer || '/');
            }

            if (timeExpiry - time > expirationTime) {
                req.flash('error', 'OTP has expired');
                return res.redirect(referer || '/');
            }

            if (generatedOtp != userOtp) {
                req.flash('error', "OTP doesn't match");
                return res.redirect(referer || '/');
            } else {
                req.flash("success", "OTP verified successfully you are able to change your password");
                return res.redirect(`/auth/updatepassword?email=${email}`);
            }
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/auth/forgotpassword")
        }
    },
    updatePasswordGet: async (req, res) => {
        try {
            const referer = req.header('referer');
            const User = await admin.findOne({ email: req.query.email });
            if (!User) {
                req.flash('error', 'Internal server error');
                return res.redirect(referer || '/');
            } else {
                return res.render('superAdminUpdatePassword', {
                    success: req.flash('success'),
                    error: req.flash('error'),
                    Email: User.email
                });
            }
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/auth/forgotpassword");
        }
    },
    updatePasswordPost: async (req, res) => {
        try {
            const email = otpStore['email'];
            const password = req.body.password;
            const confirmPassword = req.body.confirm_password;
            if (!email || !password || !confirmPassword) {
                req.flash("error", "Email, password, and confirm password are required");
                return res.redirect("/auth/forgotpassword");
            }
            if (!confirmPassword) {
                req.flash('error', 'Confirm password is a required field.');
                return res.redirect('/auth/forgotpassword')
            }
            if (password !== confirmPassword) {
                req.flash("error", "Passwords do not match");
                return res.redirect(`/auth/updatepassword?email=${email}`);
            }
            const matchPassword = isValidPasswords(password);
            if (!matchPassword) {
                req.flash("error", 'The password must be 8-14 characters long and include at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character. Please adjust your password accordingly.');
                return res.redirect(`/auth/updatepassword?email=${email}`);
            }
            const adminExists = await admin.findOne({ email });
            if (!adminExists || adminExists.role !== "Super Admin") {
                req.flash("error", "Admin not found");
                return res.redirect("/auth/forgotpassword");
            }
            const passwordMatch = await bcrypt.compare(password, adminExists.password);
            if (passwordMatch) {
                req.flash("error", "This password has already been used. Please choose a different one.");
                return res.redirect(`/auth/updatepassword?email=${email}`);
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            const updatedPassword = await adminExists.updateOne({ $set: { password: hashedPassword } });
            if (!updatedPassword) {
                return res.status(400).json({ message: 'Password update failed.' });
            }
            delete otpStore['email'];
            delete otpStore['otp'];
            req.flash("success", "Password updated successfully");
            return res.redirect("/auth/login");
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/auth/forgotpassword");
        }
    },
    logOut: async (req, res) => {
        try {
            req.session.destroy();
            return res.redirect('/auth/login')
        } catch (error) {
            req.flash('error', "Internal server error");
            return res.redirect('/superadmin/superadmindashboard');
        }
    }
}