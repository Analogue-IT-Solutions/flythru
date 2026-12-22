const axios = require('axios');
const dotenv = require('dotenv').config();
const NodeCache = require("node-cache");
const flightCache = new NodeCache({ stdTTL: 600 });

module.exports = {
    allFlight: async (req, res) => {
        try {
            const apiKey = process.env.access_key;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key required.' })
            }
            const allFlights = await axios.get(`https://api.aviationstack.com/v1/flights?access_key=${apiKey}`);
            if (allFlights.status === 200) {
                return res.status(200).json({ allFlights: allFlights.data });
            }
            return res.status(400).json({ message: 'Error while fetching the data.' })
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    flightHistory: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const flightDate = req.params.flightDate;
            if (!flightDate) {
                return res.status(400).json({ message: 'Flight date is required.' });
            }
            const allFlightHistory = await axios.get(
                `https://api.aviationstack.com/v1/flights?access_key=${apiKey}&flight_date=${flightDate}`
            );
            if (allFlightHistory.status === 200) {
                return res.status(200).json({ allFlightHistory: allFlightHistory.data });
            }
            return res.status(400).json({ message: 'Error while fetching the data.' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    flightRoutes: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const allFlightRoutes = await axios.get(`https://api.aviationstack.com/v1/routes?access_key=${apiKey}`);
            if (allFlightRoutes.status === 200) {
                return res.status(200).json({ allFlightRoutes: allFlightRoutes.data })
            }
            return res.status(400).json({ message: 'Error while fetching the data.' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allAirPorts: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const allAirPorts = await axios.get(`https://api.aviationstack.com/v1/airports?access_key=${apiKey}`);
            if (allAirPorts.status === 200) {
                return res.status(200).json({ allAirPorts: allAirPorts.data })
            }
            return res.status(400).json({ message: 'Error while fetching the data.' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allAirLines: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const allAirLines = await axios.get(`https://api.aviationstack.com/v1/airlines?access_key=${apiKey}`);
            if (allAirLines.status === 200) {
                return res.status(200).json({ allAirLines: allAirLines.data })
            }
            return res.status(400).json({ message: 'Error while fetching the data.' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    airCraftTypes: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const allAirCraftTypes = await axios.get(`https://api.aviationstack.com/v1/aircraft_types?access_key=${apiKey}`);
            if (allAirCraftTypes.status === 200) {
                return res.status(200).json({ allAirCraftTypes: allAirCraftTypes.data })
            }
            return res.status(400).json({ message: 'Error while fetching the data.' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allTaxes: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const allTaxes = await axios.get(`https://api.aviationstack.com/v1/taxes?access_key=${apiKey}`);
            if (allTaxes.status === 200) {
                return res.status(200).json({ allTaxes: allTaxes.data })
            }
            return res.status(400).json({ message: 'Error while fetching the data.' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allCities: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const allCities = await axios.get(`https://api.aviationstack.com/v1/cities?access_key=${apiKey}`);
            if (allCities.status === 200) {
                return res.status(200).json({ allCities: allCities.data })
            }
            return res.status(400).json({ message: 'Error while fetching the data.' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    allCountries: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const allCountries = await axios.get(`https://api.aviationstack.com/v1/countries?access_key=${apiKey}`);
            if (allCountries.status === 200) {
                return res.status(200).json({ allCountries: allCountries.data })
            }
            return res.status(400).json({ message: 'Error while fetching the data.' });
        } catch (error) {
            console.error('Error:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    flightSchedules: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const { type, iataCode } = req.params;
            if (!['departure', 'arrival'].includes(type)) {
                return res.status(400).json({ message: "Invalid type. Use 'departure' or 'arrival'." });
            }
            if (!iataCode || iataCode.length !== 3) {
                return res.status(400).json({ message: "Invalid IATA code." });
            }
            const apiUrl = `https://api.aviationstack.com/v1/timetable?access_key=${apiKey}&iataCode=${iataCode}&type=${type}`;
            const response = await axios.get(apiUrl);
            if (!response.data || !response.data.data) {
                return res.status(404).json({ message: 'No flight data found.' });
            }
            return res.json(response.data);
        } catch (error) {
            if (error.response) {
                if (error.response.status === 429) {
                    return res.status(429).json({
                        error: {
                            code: "rate_limit_reached",
                            message: "You have exceeded the maximum rate limitation allowed on your subscription plan. Please refer to the 'Rate Limits' section of the API Documentation for details."
                        }
                    });
                }
                return res.status(error.response.status).json({ message: error.response.data?.error?.message || 'An error occurred' });
            }
            return res.status(500).json({ message: 'Internal server error' });
        }
    },
    flightFutureSchedules: async (req, res) => {
        try {
            const apiKey = process.env.ACCESS_KEY;
            if (!apiKey) {
                return res.status(400).json({ message: 'Access key is required.' });
            }
            const { type, iataCode, date } = req.params;
            if (!['departure', 'arrival'].includes(type)) {
                return res.status(400).json({ message: "Invalid type. Use 'departure' or 'arrival'." });
            }
            if (!iataCode) {
                return res.status(400).json({ message: "Invalid IATA code." });
            }
            const allFutureSchedules = `https://api.aviationstack.com/v1/timetable?access_key=${apiKey}&iataCode=${iataCode}&type=${type}&date=${date}`;
            const response = await axios.get(allFutureSchedules);
            if (!response.data || !response.data.data) {
                return res.status(404).json({ message: 'No flight data found.' });
            }
            return res.json(response.data);
        } catch (error) {
            if (error.response) {
                if (error.response.status === 429) {
                    return res.status(429).json({
                        error: {
                            code: "rate_limit_reached",
                            message: "You have exceeded the maximum rate limitation allowed on your subscription plan. Please refer to the 'Rate Limits' section of the API Documentation for details."
                        }
                    });
                }
                return res.status(error.response.status).json({ message: error.response.data?.error?.message || 'An error occurred' });
            }
            return res.status(500).json({ message: 'Internal server error' });
        }
    }
}