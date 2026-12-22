const flightRouter = require('express').Router();

const flightController = require('../../Controller/flightController/flightController.js');

//flights
flightRouter.get('/allfights', flightController.allFlight);
flightRouter.get('/flighthistory/:flightDate', flightController.flightHistory);

//flight routes
flightRouter.get('/flightrouter', flightController.flightRoutes);

//airports
flightRouter.get('/allairports', flightController.allAirPorts);

//airlines
flightRouter.get('/airlines', flightController.allAirLines);

//aircraft types
flightRouter.get('/aircrafttypes', flightController.airCraftTypes);

//taxes
flightRouter.get('/alltaxes', flightController.allTaxes);

//allcities
flightRouter.get('/allcities', flightController.allCities);

//allcountries
flightRouter.get('/allcountries', flightController.allCountries);

//flight schedules
flightRouter.get('/flightschedules/:type/:iataCode', flightController.flightSchedules);

//future flight schedules
flightRouter.get('/flightfutureschedules/:type/:iataCode/:date', flightController.flightFutureSchedules)

module.exports = flightRouter;