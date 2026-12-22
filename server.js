const express = require('express');
const dotenv = require('dotenv').config();
const cors = require('cors');
const hbs = require('hbs');
const expressSession = require('express-session');
const mongoDBSession = require('connect-mongodb-session')(expressSession);
const flash = require('connect-flash');
const path = require('path');
const fs = require('fs');
const fileUpload = require('express-fileupload');

const dbConnect = require('./config/dbConnect.js');
const superAdminAuthRouter = require('./Router/superadminRouter/superAdminAuthRouter.js');
const superAdminRouter = require('./Router/superadminRouter/superAdminRouter.js');
const userAuthRouter = require('./Router/userRouter/userAuthRouter.js');
const userRouter = require('./Router/userRouter/userRouter.js');
const paymentRouter = require('./Router/paymentRouter/paymentRouter.js');
const driverRouter = require('./Router/driverRouter/driverRouter.js');
const flightRouter = require('./Router/flightRouter/flightRouter.js');
const notificationRouter = require('./Router/notificationRouter/notificationRouter.js');

dbConnect();

const store = new mongoDBSession({
    uri: process.env.MONGO_URI,
    collection: 'UserSessions'
});

const corsOptions = {
    origin: "*",
    methods: "GET, POST, PUT, PATCH, DELETE, HEAD",
    preflightContinue: false,
    optionsSuccessStatus: 204
};

const app = express();
app.use(express.json());
app.use(cors(corsOptions));
app.use(express.urlencoded({ extended: false }));
app.use(flash());
app.use(expressSession({
    secret: "thisIsSecretKeyForDayWork#1",
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 * 2
    },
    resave: false,
    saveUninitialized: false,
    store: store,
}));
app.use(fileUpload({
    limits: { fileSize: 8 * 1024 * 1024 },
}));

//directory
app.use(express.static(path.join(__dirname, "public")));
app.use('/images', express.static(path.join(__dirname, "images")));


//template engine setup
app.set("vies", path.join(__dirname, "views"));
app.set("view engine", "hbs");
app.engine("html", hbs.__express);

// Register partials
hbs.registerPartials(path.join(__dirname, "views", "partials"));

// Helpers
hbs.registerHelper("DateTime", function (value) {
    return value.toLocaleString();
});
hbs.registerHelper('inc', function (value, options) {
    return parseInt(value) + 1;
});
hbs.registerHelper('eq', function (arg1, arg2, options) {
    return arg1 === arg2 ? options.fn(this) : options.inverse(this);
});
hbs.registerHelper('ifEquals', function (arg1, arg2, options) {
    if (arg1 === undefined || arg2 === undefined) {
        return options.inverse(trebeccapurplehis);
    }
    return arg1 === arg2 ? options.fn(this) : options.inverse(this);
});
hbs.registerHelper('eql', function (arg1, arg2, options) {
    return arg1 === arg2 ? options.fn(this) : options.inverse(this);
});
hbs.registerHelper('eq', function (a, b) {
    return a === b;
});
hbs.registerHelper("DateTime2", (value) => {
    if (!value) return ""; 
    const date = new Date(value);
    if (isNaN(date)) return "";
    const formatDate = (num) => num.toString().padStart(2, "0");
    const year = date.getFullYear();
    const month = formatDate(date.getMonth() + 1);
    const day = formatDate(date.getDate());
    const hours = formatDate(date.getHours());
    const minutes = formatDate(date.getMinutes());
    return `${day}-${month}-${year}`;
});

// hbs.registerHelper("DateTime2", (value) => {
//     if (!value) return "";
//     const formatDate = (num) => num.toString().padStart(2, "0");

//     const year = value.getFullYear();
//     const month = formatDate(value.getMonth() + 1);
//     const day = formatDate(value.getDate());
//     const hours = formatDate(value.getHours());
//     const minutes = formatDate(value.getMinutes());

//     return `${year}-${month}-${day}T${hours}:${minutes}`;
// });

hbs.registerHelper("DateTime3", (value) => {
    if (!value) return "";
    const formatDate = (num) => num.toString().padStart(2, "0");

    const year = value.getFullYear();
    const month = formatDate(value.getMonth() + 1);
    const day = formatDate(value.getDate());

    return `${year}-${month}-${day}`;
});

hbs.registerHelper('formatDate', function (dateString) {
    const date = new Date(dateString);
    return date.toDateString();
});

hbs.registerHelper("eq", (arg1, arg2, options) => {
    return arg1 === arg2 ? options.fn(this) : options.inverse(this);
});

hbs.registerHelper("or", (a, b) => a || b);

hbs.registerHelper("eql", (a, b) => a === b);


hbs.registerHelper("inc", function (value) {
    return parseInt(value) + 1;
});
hbs.registerHelper("sum", function (a, b) {
    return a + b;
});
app.get('/', async (req, res) => {
    return res.render('superAdminIndex');
})

// Helper for incrementing index
hbs.registerHelper('sum', (a, b) => a + b);

// Helper for formatting date
hbs.registerHelper('DateTime2', (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', { timeZone: 'UTC' });
});

//superadmin auth logins
app.use('/auth', superAdminAuthRouter);

//user login
app.use('/user', userAuthRouter);

//push notification
app.use('/notification', notificationRouter)

//driver login
app.use('/driver', driverRouter);

//user router
app.use('/', userRouter);

//super admin dashboard
app.use('/superadmin', superAdminRouter);
// al
//flights router
app.use('/flights', flightRouter);

//payment
app.use('/payment', paymentRouter);

app.listen(process.env.PORT, () => {
    console.log(`Server running at ${process.env.PORT}`)
});