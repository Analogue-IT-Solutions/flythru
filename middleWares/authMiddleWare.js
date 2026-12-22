const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require("path");
// const fs = require('fs').promises;
const nodemailer = require('nodemailer');
const user = require('../models/userRegistserSchema.js');
const driver = require('../models/driverSchema.js');
const fs = require('fs');

exports.sendMailOTP = async (email, otp) => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: "yarishhh340@gmail.com",
            pass: "wrir jahb wcbj uvlz"
        }
    });
    const mailOptions = {
        from: "yarishhh340@gmail.com",
        to: email,
        subject: "Otp verification",
        html: `
            <div style="background-color:#f4f4f4; padding:20px; font-family:Arial, sans-serif;">
                <div style="max-width:600px; margin:auto; background-color:white; padding:20px; border-radius:10px; box-shadow:0px 0px 10px rgba(0, 0, 0, 0.1);">
                    <h2 style="color:#333; text-align:center;">OTP Verification</h2>
                    <p style="font-size:16px; color:#555;">
                        Dear User,
                    </p>
                    <p style="font-size:16px; color:#555;">
                        Please use the following OTP to verify your account:
                    </p>
                    <div style="background-color:#f9f9f9; padding:15px; text-align:center; font-size:20px; font-weight:bold; border-radius:5px; margin:20px 0;">
                        ${otp}
                    </div>
                    <p style="font-size:14px; color:#777;">
                        If you did not request this OTP, please ignore this email.
                    </p>
                    <p style="font-size:14px; color:#777;">
                        Best regards,<br>Yaarishhh
                    </p>
                </div>
            </div>`,
    }
    await transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.log(`Error while sending email to ${email}`, error);
            return false
        }
    });
    return true;
}

//email isvalidemail
exports.isValidEmail = async (email) => {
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
        return { isValid: true, message: 'Email is valid and accepted!' }; // Success message
    } catch (error) {
        return { isValid: false, status: 400, message: error.message }; // Return only the first error message
    }
};

//PASSWORD VALIDATIONS
exports.isValidPassword = function (password) {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,14}$/;

    if (!passwordRegex.test(password)) {
        return {
            isValid: false,
            message: "Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, 1 special character, and be 8-14 characters long."
        };
    }

    return { isValid: true };
};

//valid phone number
exports.validPhoneNumber = (phoneNumber) => {
    if (!phoneNumber) {
        return { status: false, error: "Invalid Phone Number", message: "Phone number is required." };
    }
    const phoneNumberString = phoneNumber.toString().trim();
    if (phoneNumberString.length !== 10) {
        return { status: 400, error: "Invalid Phone Number", message: "The Phone number must be 10-digit numerical value only. Please enter a valid phone number." };
    }
    if (!/^\d+$/.test(phoneNumberString)) {
        return { status: 400, error: "Invalid Phone Number Format", message: "The Phone number must only be a 10-digit numerical value. Please enter a valid Phone number." };
    }
    if (!/^[6789]/.test(phoneNumberString)) {
        return { status: 400, error: "Invalid Phone Number", message: "The phone number must only be a 10-digit numerical value. Phone numbers in India should start with 6,7,8 or 9." };
    }
    return { status: true };
};

//EMAIL VALIDATIONS
exports.validEmail = async (email) => {
    if (email.trim().length === 0) {
        return { status: 400, error: "Empty email address", message: "Email address is required and cannot be empty. Please provide a valid email address" };
    }
    if (!email || email.length === 0) {
        return { status: 422, message: "Invalid email" };
    }
    if (email !== email.trim()) {
        return { status: 400, error: "Invalid email", message: "Email contains leading or trailing spaces" };
    }
    // const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z][A-Za-z0-9-](?:\.[A-Za-z0-9-]+)\.[A-Za-z]{2,4}$/;
    if (!emailRegex.test(email)) {
        return { status: 400, error: "Invalid email", message: "Please provide a valid email" };
    }
    if (!emailRegex.test(email)) {
        const domain = email.split('@')[1];
        if (domain && /^\d/.test(domain)) {
            return { status: 400, error: "Invalid email", message: "Domain part of the email should not start with a number." };
        }
        return { status: 400, error: "Invalid email", message: "Please provide a valid email address." };
    }
    // return { status: 200, error: false, message: "Valid email" };
    return true;
};

//FILE DELETING
exports.deleteFile = async (filePath) => {// filePath = winnerExists.winnerPicture == images/winners/1717223132312.png
    const FilePath = path.join(__dirname, "..", filePath); //  FilePath = C:\Users\Lahari\Desktop\ANALOGUE\Projects\NodeJs Projects\buyKeys\buyKeysBackend\images\winners\1722353829278.jpg
    // console.log(FilePath)  // check the path if necessary
    try {
        await fs.access(FilePath);
        await fs.unlink(FilePath);
    } catch (err) {
        if (err.code === 'ENOENT') {
            console.log(`File not found: ${FilePath}`)
        } else {
            console.error(`Error deleting file: ${err}`);
        }
        return true;
    }
    return true;
};

//FILE UPLOADING
exports.handleFileUpload = async (file, destination) => { //file = winnerPicture, destination = winners
    if (!file) return null;
    const extension = path.extname(file.name);  // extension = .png
    const filename = `${Date.now()}${extension}`;  // filename = 1717223132312.png
    await file.mv(`./images/${destination}/${filename}`); //  winnerPicture.mv("images/winners/1717223132312.png")
    return `images/${destination}/${filename}`; //images/winners/1717223132312.png
};

//file uploading multiple
exports.handleFileUploads = async (files, folder) => {
    const filePaths = [];
    const uploadPath = `./uploads/${folder}`; // Replace with your actual upload directory

    try {
        // Ensure the upload directory exists
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true }); // Ensure parent folders are created
        }
    } catch (error) {
        console.error("Error checking/creating upload directory:", error.message);
        throw new Error("File system error: Unable to create upload directory.");
    }

    // Normalize files to an array
    const fileArray = Array.isArray(files) ? files : [files];

    for (const file of fileArray) {
        const filePath = `${uploadPath}/${Date.now()}_${file.name}`;
        try {
            await file.mv(filePath); // Use the `mv` method to move the file
            filePaths.push(filePath);
        } catch (error) {
            console.error(`Error moving file ${file.name}:`, error.message);
            throw new Error(`File upload failed for ${file.name}`);
        }
    }

    return filePaths; // Return an array of file paths
};


//generate Token
exports.generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET_KEY, {
        expiresIn: '5d'
    })
};

//token Validation
exports.isValidToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ message: 'Bearer token required' })
        }
        const token = authHeader.split(' ')[1];
        if (!token) {
            return res.status(402).json({ message: 'Token not found' })
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
        if (!decoded) {
            return res.status(402).json({ message: 'Invalid token' })
        }
        const decodedId = decoded.id;
        const userExists = await user.findById(decodedId);
        if (!userExists) {
            return res.status(401).json({ message: 'User not found' })
        }
        req.session.user = userExists;
        next();
    } catch (error) {
        console.log(error);
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(402).json({ message: 'Token expired' })
        }
        else {
            if (error instanceof jwt.JsonWebTokenError) {
                return res.status(402).json({ message: 'Invalid Token' })
            }
        }
    }
};

//token faculty
exports.driverValidToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ message: 'Bearer token required' })
        }
        const token = authHeader.split(' ')[1];
        if (!token) {
            return res.status(402).json({ message: 'Token not found' })
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
        if (!decoded) {
            return res.status(402).json({ message: 'Invalid token' })
        }
        const decodedId = decoded.id;
        const driverExists = await driver.findById(decodedId);
        if (!driverExists) {
            return res.status(401).json({ message: 'Driver not found' })
        }
        req.session.driver = driverExists;
        next();
    } catch (error) {
        console.log(error);
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(402).json({ message: 'Token expired' })
        }
        else {
            if (error instanceof jwt.JsonWebTokenError) {
                return res.status(402).json({ message: 'Invalid Token' })
            }
        }
    }
};


exports.isInstitute = async (req, res, next) => {
    if (!req.session.isAuth) {
        return res.redirect('/auth/login')
    }
    const loggedInInstitute = req.session.institute;
    if (loggedInInstitute && loggedInInstitute.isInstitute === 'Institute') {
        req.app.set("views", path.join(__dirname, "..", "views", "institute"));
        console.log(path.join(__dirname, "..", "views", "institute"))
        next();
    }
    else {
        req.flash('error', 'Unauthorized user');
        return res.redirect('/auth/login')
    }
};

//admin login or not
exports.isAdmin = async (req, res, next) => {
    if (!req.session.isAuth) {
        return res.redirect("/auth/login");
    }
    const loggedInAdmin = req.session.admin;
    if (loggedInAdmin && loggedInAdmin.role === "admin") {
        req.app.set("views", path.join(__dirname, "..", "views", "admin"));
        next();
    } else {
        req.flash("error", "Unauthorized user");
        return res.redirect("/api/login");
    }
};

//driver or not
exports.isDriver = async (req, res, next) => {
    if (!req.session.isAuth) {
        return res.redirect("/auth/login");
    }
    const driver = await user.findOne({ _id: req.session.driver._id, role: "driver" });
    if (!driver) {
        req.flash("error", "You don't have admin access...");
        return res.redirect("/auth/login");
    }
    if (allDrivers.status === "Inactive") {
        req.flash("error", "Your account is freezed");
        return res.redirect(("/auth/login"));
    }
    req.session.driver = driver;
    next();
};

//superadmin or not
exports.isSuperAdmin = async (req, res, next) => {
    if (!req.session.isAuth) {
        return res.redirect("/auth/login");
    }
    const loggedInSuperAdmin = req.session.superAdmin;
    if (loggedInSuperAdmin && b.role === "Super Admin") {
        // console.log("role", loggedInSuperAdmin.role)
        req.app.set("views", path.join(__dirname, "..", "views", "superAdmin"));
        next();
    }
    else {
        req.flash("error", "Unauthorized user");
        return res.redirect("/auth/login");
    }
};