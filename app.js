const express = require('express');
const path = require('path');
const cors = require('cors');

const apiRoutes = require('./routes/api.routes');
const { sanitizeOnStartup } = require('./services/data-sanitizer');

// sanitize data folder on startup
sanitizeOnStartup();

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', apiRoutes);

app.get('/', (req, res) => res.redirect('/dashboard'));
app.get('/dashboard', (req, res) => res.render('dashboard'));

module.exports = app;
