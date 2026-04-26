require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');
const Product = require('./src/models/Product');

// ──────────────────────────────────────────────
// Demo Data
// ──────────────────────────────────────────────
const users = [
  {
    name: 'Admin User',
    email: 'admin@catalog.dev',
    password: 'Admin@1234',
    role: 'admin',
  },
  {
    name: 'John Doe',
    email: 'john@catalog.dev',
    password: 'John@1234',
    role: 'user',
  },
];

const productTemplates = [
  // Electronics
  { name: 'Sony WH-1000XM5 Headphones', description: 'Industry-leading noise canceling wireless headphones with exceptional sound quality and 30-hour battery life.', category: 'electronics', price: 349.99, stock: 42, rating: { average: 4.8, count: 1250 }, tags: ['headphones', 'wireless', 'noise-canceling', 'sony'], sku: 'SONY-WH1000XM5' },
  { name: 'Apple MacBook Pro 14"', description: 'Supercharged by M3 Pro chip. Up to 18 hours battery. Stunning Liquid Retina XDR display. Perfect for professionals.', category: 'electronics', price: 1999.00, stock: 15, rating: { average: 4.9, count: 876 }, tags: ['laptop', 'apple', 'macbook', 'pro'], sku: 'APPLE-MBP14-M3' },
  { name: 'Samsung 65" OLED TV', description: '65-inch 4K OLED TV with AI picture enhancement, Dolby Atmos, and smart TV features including Netflix and Prime Video.', category: 'electronics', price: 1499.99, stock: 8, rating: { average: 4.7, count: 432 }, tags: ['tv', 'oled', 'samsung', '4k'], sku: 'SAM-OLED65-4K' },
  { name: 'Logitech MX Master 3S Mouse', description: 'Advanced wireless mouse with ultra-fast scrolling, 8K DPI tracking and near-silent clicks. Works on any surface.', category: 'electronics', price: 99.99, stock: 120, rating: { average: 4.6, count: 2340 }, tags: ['mouse', 'wireless', 'logitech'], sku: 'LOG-MXM3S' },
  { name: 'iPad Pro 12.9" M2', description: 'Supercharged by the M2 chip. Featuring a stunning Liquid Retina XDR display, ProRes video, and Wi-Fi 6E.', category: 'electronics', price: 1099.00, stock: 25, rating: { average: 4.8, count: 654 }, tags: ['ipad', 'apple', 'tablet', 'pro'], sku: 'APPLE-IPADPRO-M2' },

  // Clothing
  { name: 'Nike Air Max 270', description: 'Lifestyle shoe featuring an Air unit for all-day comfort. Breathable mesh upper and rubber outsole for durability.', category: 'clothing', price: 159.99, stock: 200, rating: { average: 4.5, count: 3200 }, tags: ['shoes', 'nike', 'sneakers', 'air max'], sku: 'NIKE-AM270' },
  { name: 'Levi\'s 501 Original Jeans', description: 'The original straight-fit jean. Made with 100% cotton denim, button fly, and sits at the waist. A timeless classic.', category: 'clothing', price: 69.99, stock: 350, rating: { average: 4.4, count: 5600 }, tags: ['jeans', 'levis', 'denim', 'straight-fit'], sku: 'LEVIS-501-BLK' },
  { name: 'The North Face Puffer Jacket', description: 'Premium insulated puffer jacket with 550-fill goose down, wind and water resistant shell, and packable design.', category: 'clothing', price: 299.00, stock: 80, rating: { average: 4.7, count: 890 }, tags: ['jacket', 'north-face', 'winter', 'puffer'], sku: 'TNF-PUFFER-L' },
  { name: 'Adidas Ultraboost 23', description: 'Running shoes with responsive Boost cushioning, Primeknit upper, and Continental rubber outsole for superior grip.', category: 'clothing', price: 190.00, stock: 160, rating: { average: 4.6, count: 1780 }, tags: ['shoes', 'adidas', 'running', 'boost'], sku: 'ADI-UB23' },
  { name: 'Patagonia Fleece Pullover', description: 'Classic fleece pullover made from recycled polyester. Warm, lightweight, and perfect for layering outdoors.', category: 'clothing', price: 139.00, stock: 110, rating: { average: 4.5, count: 740 }, tags: ['fleece', 'patagonia', 'outdoor', 'pullover'], sku: 'PAT-FLEECE-M' },

  // Books
  { name: 'Atomic Habits by James Clear', description: 'An easy and proven way to build good habits and break bad ones. A #1 New York Times bestseller with over 15 million copies sold.', category: 'books', price: 19.99, stock: 500, rating: { average: 4.9, count: 45000 }, tags: ['habits', 'self-help', 'productivity', 'bestseller'], sku: 'BOOK-ATOMICHAB' },
  { name: 'The Pragmatic Programmer', description: 'Your journey to mastery as a software developer. A must-read classic covering tips, tricks, and techniques for modern programming.', category: 'books', price: 44.99, stock: 180, rating: { average: 4.8, count: 8700 }, tags: ['programming', 'software', 'engineering', 'career'], sku: 'BOOK-PRAGPROG' },
  { name: 'Dune by Frank Herbert', description: 'Set in the distant future amidst a feudal interstellar society, Dune tells the story of young Paul Atreides. A sci-fi masterpiece.', category: 'books', price: 16.99, stock: 320, rating: { average: 4.7, count: 22000 }, tags: ['sci-fi', 'fantasy', 'dune', 'herbert'], sku: 'BOOK-DUNE-PB' },
  { name: 'Clean Code by Robert Martin', description: 'A handbook of agile software craftsmanship. Learn to write readable, maintainable code that any developer can understand.', category: 'books', price: 39.99, stock: 210, rating: { average: 4.6, count: 12400 }, tags: ['programming', 'clean-code', 'software', 'agile'], sku: 'BOOK-CLEANCODE' },

  // Home & Garden
  { name: 'Dyson V15 Detect Vacuum', description: 'Laser reveals invisible dust. Automatically optimizes suction and run time. Up to 60 minutes of fade-free power.', category: 'home', price: 749.99, stock: 35, rating: { average: 4.8, count: 2100 }, tags: ['vacuum', 'dyson', 'cordless', 'home'], sku: 'DYSON-V15' },
  { name: 'Instant Pot Duo 7-in-1', description: '7-in-1 electric pressure cooker: pressure cooker, slow cooker, rice cooker, steamer, sauté, yogurt maker, and warmer.', category: 'home', price: 99.95, stock: 250, rating: { average: 4.7, count: 76000 }, tags: ['kitchen', 'pressure-cooker', 'instant-pot', 'cooking'], sku: 'INSTPOT-DUO7' },
  { name: 'Nest Learning Thermostat', description: 'Smart thermostat that programs itself. Learns your schedule and preferences, saves energy, and controls from anywhere.', category: 'home', price: 249.99, stock: 60, rating: { average: 4.6, count: 9800 }, tags: ['smart-home', 'thermostat', 'nest', 'energy'], sku: 'NEST-THERM-4G' },

  // Sports
  { name: 'Peloton Bike+', description: 'The ultimate home cycling experience. 24" HD touchscreen, auto-resistance, and access to thousands of live and on-demand classes.', category: 'sports', price: 2495.00, stock: 12, rating: { average: 4.7, count: 3400 }, tags: ['cycling', 'fitness', 'peloton', 'indoor-bike'], sku: 'PELO-BIKE-PLUS' },
  { name: 'Fitbit Charge 6', description: 'Advanced fitness tracker with built-in GPS, 24/7 heart rate monitoring, sleep tracking, and 7-day battery life.', category: 'sports', price: 159.99, stock: 90, rating: { average: 4.5, count: 5200 }, tags: ['fitness', 'tracker', 'fitbit', 'health'], sku: 'FITBIT-CH6' },
  { name: 'TRX All-in-One Suspension Trainer', description: 'Professional grade full body workout system. Develops strength, balance, flexibility, and core stability simultaneously.', category: 'sports', price: 199.95, stock: 75, rating: { average: 4.6, count: 4100 }, tags: ['fitness', 'trx', 'suspension', 'strength'], sku: 'TRX-ALLIN1' },
];

// ──────────────────────────────────────────────
// Seed Function
// ──────────────────────────────────────────────
const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Clear existing data
    await User.deleteMany({});
    await Product.deleteMany({});
    console.log('🗑  Cleared existing data');

    // Create users (password hashing is handled by pre-save hook)
    const createdUsers = await User.create(users);
    const adminUser = createdUsers.find((u) => u.role === 'admin');
    console.log(`👤 Created ${createdUsers.length} users`);

    // Create products
    const productsWithCreator = productTemplates.map((p) => ({
      ...p,
      createdBy: adminUser._id,
    }));
    const createdProducts = await Product.create(productsWithCreator);
    console.log(`📦 Created ${createdProducts.length} products`);

    console.log('\n✨ Database seeded successfully!\n');
    console.log('─────────────────────────────────────────');
    console.log('  Test Credentials');
    console.log('─────────────────────────────────────────');
    console.log('  Admin: admin@catalog.dev  /  Admin@1234');
    console.log('  User:  john@catalog.dev   /  John@1234');
    console.log('─────────────────────────────────────────\n');
  } catch (err) {
    console.error('❌ Seed error:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

seed();
