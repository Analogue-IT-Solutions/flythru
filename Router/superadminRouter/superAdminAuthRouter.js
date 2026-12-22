const superAdminAuthRouter = require('express').Router();

const superAdminAuthController = require('../../Controller/superadminController/superAdminAuthController.js');

superAdminAuthRouter.post('/register', superAdminAuthController.register);
superAdminAuthRouter.get('/login', superAdminAuthController.index);
superAdminAuthRouter.post('/loginpost1', superAdminAuthController.login1);
superAdminAuthRouter.get('/forgotpassword', superAdminAuthController.forgotPassword);
superAdminAuthRouter.post('/sendotp', superAdminAuthController.sendOtp)
superAdminAuthRouter.get("/otp", superAdminAuthController.otpGet);
superAdminAuthRouter.post('/verifyotp', superAdminAuthController.verifyOtp);
superAdminAuthRouter.get('/updatePassword', superAdminAuthController.updatePasswordGet);
superAdminAuthRouter.post('/updatepassword', superAdminAuthController.updatePasswordPost);
superAdminAuthRouter.get('/logout', superAdminAuthController.logOut);

module.exports = superAdminAuthRouter;