const mongoose = require('mongoose');

let mongoServer = null;

const connectDB = async () => {
  // ── Try local MongoDB first ──────────────────────────────────
  if (process.env.MONGO_URI) {
    try {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 3000, // fail fast if local Mongo not running
      });
      console.log(`✅ MongoDB Connected: ${mongoose.connection.host}`);
      return;
    } catch {
      console.log('⚠️  Local MongoDB not found — switching to in-memory MongoDB…');
    }
  }

  // ── Fallback: in-memory MongoDB (no installation required) ───
  const { MongoMemoryServer } = require('mongodb-memory-server');
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  console.log('✅ In-memory MongoDB started (data resets on restart)');

  // Auto-seed demo data so the app works immediately
  await autoSeed();
};

// ── Auto-seed demo data into memory MongoDB ──────────────────────
const autoSeed = async () => {
  try {
    const bcrypt  = require('bcryptjs');
    const User    = require('../models/User');
    const Product = require('../models/Product');

    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) return; // already seeded

    // Create users
    const users = await User.create([
      { name: 'Admin User',  email: 'admin@catalog.dev', password: 'Admin@1234', role: 'admin' },
      { name: 'John Doe',    email: 'john@catalog.dev',  password: 'John@1234',  role: 'user'  },
    ]);
    const admin = users.find(u => u.role === 'admin');

    // Create products
    await Product.create([
      { name: 'Sony WH-1000XM5 Headphones',   description: 'Industry-leading noise canceling wireless headphones with exceptional sound quality and 30-hour battery life.', category: 'electronics', price: 349.99, stock: 42,  rating: { average: 4.8, count: 1250 }, tags: ['headphones','wireless','noise-canceling'], sku: 'SONY-WH1000XM5', createdBy: admin._id },
      { name: 'Apple MacBook Pro 14"',          description: 'Supercharged by M3 Pro chip. Up to 18 hours battery. Stunning Liquid Retina XDR display.', category: 'electronics', price: 1999.00, stock: 15, rating: { average: 4.9, count: 876 },  tags: ['laptop','apple','macbook'], sku: 'APPLE-MBP14-M3', createdBy: admin._id },
      { name: 'Samsung 65" OLED TV',            description: '65-inch 4K OLED TV with AI picture enhancement, Dolby Atmos, and smart TV features.', category: 'electronics', price: 1499.99, stock: 8,  rating: { average: 4.7, count: 432 },  tags: ['tv','oled','samsung','4k'], sku: 'SAM-OLED65-4K', createdBy: admin._id },
      { name: 'Logitech MX Master 3S Mouse',    description: 'Advanced wireless mouse with ultra-fast scrolling, 8K DPI tracking and near-silent clicks.', category: 'electronics', price: 99.99,  stock: 120, rating: { average: 4.6, count: 2340 }, tags: ['mouse','wireless','logitech'], sku: 'LOG-MXM3S', createdBy: admin._id },
      { name: 'iPad Pro 12.9" M2',              description: 'Supercharged by the M2 chip. Featuring a stunning Liquid Retina XDR display and Wi-Fi 6E.', category: 'electronics', price: 1099.00, stock: 25, rating: { average: 4.8, count: 654 },  tags: ['ipad','apple','tablet'], sku: 'APPLE-IPADPRO-M2', createdBy: admin._id },
      { name: 'Nike Air Max 270',               description: 'Lifestyle shoe featuring an Air unit for all-day comfort. Breathable mesh upper and rubber outsole.', category: 'clothing', price: 159.99, stock: 200, rating: { average: 4.5, count: 3200 }, tags: ['shoes','nike','sneakers'], sku: 'NIKE-AM270', createdBy: admin._id },
      { name: "Levi's 501 Original Jeans",      description: 'The original straight-fit jean. Made with 100% cotton denim, button fly. A timeless classic.', category: 'clothing', price: 69.99,  stock: 350, rating: { average: 4.4, count: 5600 }, tags: ['jeans','levis','denim'], sku: 'LEVIS-501-BLK', createdBy: admin._id },
      { name: 'The North Face Puffer Jacket',   description: 'Premium insulated puffer jacket with 550-fill goose down, wind and water resistant shell.', category: 'clothing', price: 299.00, stock: 80,  rating: { average: 4.7, count: 890 },  tags: ['jacket','north-face','winter'], sku: 'TNF-PUFFER-L', createdBy: admin._id },
      { name: 'Adidas Ultraboost 23',           description: 'Running shoes with responsive Boost cushioning, Primeknit upper, and Continental rubber outsole.', category: 'clothing', price: 190.00, stock: 160, rating: { average: 4.6, count: 1780 }, tags: ['shoes','adidas','running'], sku: 'ADI-UB23', createdBy: admin._id },
      { name: 'Atomic Habits by James Clear',   description: 'An easy and proven way to build good habits and break bad ones. #1 NYT bestseller.', category: 'books', price: 19.99, stock: 500, rating: { average: 4.9, count: 45000 }, tags: ['habits','self-help','productivity'], sku: 'BOOK-ATOMICHAB', createdBy: admin._id },
      { name: 'The Pragmatic Programmer',       description: 'Your journey to mastery. A must-read covering tips, tricks, and techniques for modern programming.', category: 'books', price: 44.99, stock: 180, rating: { average: 4.8, count: 8700 },  tags: ['programming','software','engineering'], sku: 'BOOK-PRAGPROG', createdBy: admin._id },
      { name: 'Clean Code by Robert Martin',    description: 'A handbook of agile software craftsmanship. Learn to write readable, maintainable code.', category: 'books', price: 39.99, stock: 210, rating: { average: 4.6, count: 12400 }, tags: ['programming','clean-code','agile'], sku: 'BOOK-CLEANCODE', createdBy: admin._id },
      { name: 'Dyson V15 Detect Vacuum',        description: 'Laser reveals invisible dust. Automatically optimizes suction. Up to 60 minutes of power.', category: 'home', price: 749.99, stock: 35, rating: { average: 4.8, count: 2100 }, tags: ['vacuum','dyson','cordless'], sku: 'DYSON-V15', createdBy: admin._id },
      { name: 'Instant Pot Duo 7-in-1',         description: '7-in-1 electric pressure cooker: pressure cooker, slow cooker, rice cooker, steamer and more.', category: 'home', price: 99.95, stock: 250, rating: { average: 4.7, count: 76000 }, tags: ['kitchen','pressure-cooker','cooking'], sku: 'INSTPOT-DUO7', createdBy: admin._id },
      { name: 'Nest Learning Thermostat',       description: 'Smart thermostat that programs itself. Learns your schedule and saves energy automatically.', category: 'home', price: 249.99, stock: 60, rating: { average: 4.6, count: 9800 },  tags: ['smart-home','thermostat','nest'], sku: 'NEST-THERM-4G', createdBy: admin._id },
      { name: 'Peloton Bike+',                  description: 'The ultimate home cycling experience. 24" HD touchscreen and access to thousands of classes.', category: 'sports', price: 2495.00, stock: 12, rating: { average: 4.7, count: 3400 }, tags: ['cycling','fitness','peloton'], sku: 'PELO-BIKE-PLUS', createdBy: admin._id },
      { name: 'Fitbit Charge 6',                description: 'Advanced fitness tracker with built-in GPS, 24/7 heart rate monitoring and 7-day battery.', category: 'sports', price: 159.99, stock: 90, rating: { average: 4.5, count: 5200 }, tags: ['fitness','tracker','fitbit'], sku: 'FITBIT-CH6', createdBy: admin._id },
      { name: 'TRX All-in-One Suspension Trainer', description: 'Professional full body workout system. Develops strength, balance, flexibility and core stability.', category: 'sports', price: 199.95, stock: 75, rating: { average: 4.6, count: 4100 }, tags: ['fitness','trx','strength'], sku: 'TRX-ALLIN1', createdBy: admin._id },
    ]);

    console.log('🌱 Auto-seeded 2 users and 18 demo products');
    console.log('─────────────────────────────────────────');
    console.log('  👑 Admin: admin@catalog.dev / Admin@1234');
    console.log('  👤 User:  john@catalog.dev  / John@1234');
    console.log('─────────────────────────────────────────');
  } catch (err) {
    console.error('Seed error:', err.message);
  }
};

module.exports = connectDB;
