require('dotenv').config();

const app       = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5001;

// Connect to MongoDB first, then start the HTTP server.
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀  Server listening on http://localhost:${PORT}`);
    console.log(`🏥  Health: http://localhost:${PORT}/api/health`);
  });
});
