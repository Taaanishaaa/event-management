require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// ✅ Models (keep at top)
const User = require('./models/User');
const Event = require('./models/Event');
const Registration = require('./models/Registration');

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(cors());

// ✅ MongoDB Connection
mongoose.connect('mongodb://127.0.0.1:27017/eventDB')
.then(() => console.log('MongoDB Connected'))
.catch(err => console.log(err));

// ✅ Test route
app.get('/', (req, res) => {
    res.send('API Running');
});


// =======================
// AUTH ROUTES
// =======================

// Register
app.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const hashed = await bcrypt.hash(password, 10);
        const user = new User({ name, email, password: hashed });

        await user.save();
        res.json(user);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// Login
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(400).send('User not found');

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.status(400).send('Invalid password');

        const token = jwt.sign({ id: user._id, role: user.role }, 'secret');
        res.json({ token });

    } catch (err) {
        res.status(500).send(err.message);
    }
});


// =======================
// EVENT ROUTES
// =======================

// Create Event
app.post('/events', async (req, res) => {
    try {
        const event = new Event(req.body);
        await event.save();
        res.json(event);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// Get All Events (with filters)
app.get('/events', async (req, res) => {
    try {
        const { date, location } = req.query;

        let filter = {};
        if (date) filter.date = date;
        if (location) filter.location = location;

        const events = await Event.find(filter);
        res.json(events);

    } catch (err) {
        res.status(500).send(err.message);
    }
});


// =======================
// REGISTRATION ROUTES
// =======================

// Register for Event
app.post('/register-event/:id', async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) return res.status(404).send('Event not found');

        if (event.registeredCount >= event.capacity) {
            return res.status(400).send('Event Full');
        }

        const registration = new Registration({
            event: event._id
        });

        await registration.save();

        event.registeredCount += 1;
        await event.save();

        res.json(registration);

    } catch (err) {
        res.status(500).send(err.message);
    }
});


// =======================
// START SERVER
// =======================
app.listen(5000, () => {
    console.log('Server running on port 5000');
});