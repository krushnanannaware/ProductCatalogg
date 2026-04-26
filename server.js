require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB, then start the server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    console.log(`📦 Product Catalog API → http://localhost:${PORT}/api`);
    console.log(`❤️  Health check      → http://localhost:${PORT}/api/health\n`);
  });
});
