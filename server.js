require('dotenv').config();
const express = require('express');
const app = express();

const shorturlRoutes = require('./routes/shorturlRoutes');
const { requestLoggerMiddleware } = require('./middleware/logger');
const { errorHandler } = require('./middleware/errorHandler');

app.use(express.json());

app.use(requestLoggerMiddleware({ stack: 'backend', pkg: 'middleware' }));

app.use('/shorturls', shorturlRoutes);

const { handleRedirect } = require('./controllers/shorturlController');
app.get('/:shortcode', handleRedirect);

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`URL Shortener service running on port ${PORT}`);
});
