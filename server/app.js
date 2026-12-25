const express = require('express');
const applicationRoutes = require('./src/routes/applicationRoutes');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

app.use(express.json());
app.use('/api/applications', applicationRoutes);
app.use((req, res, next) => {
  const error = new Error('Route not found');
  error.status = 404;
  next(error);
});
app.use(errorHandler);

module.exports = app;
