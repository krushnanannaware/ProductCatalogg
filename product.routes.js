const express = require('express');
const router = express.Router();

const validate        = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { createProductSchema, updateProductSchema } = require('../validators/product.validator');
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategoryStats,
  getTopRated,
  getPriceBuckets,
} = require('../controllers/product.controller');

// ── Aggregation / Stats routes (must be before /:id to avoid conflict) ──
// GET /api/products/stats/categories
router.get('/stats/categories', getCategoryStats);

// GET /api/products/stats/top-rated?limit=10
router.get('/stats/top-rated', getTopRated);

// GET /api/products/stats/price-buckets
router.get('/stats/price-buckets', getPriceBuckets);

// ── Collection routes ──────────────────────────────────────────────────
// GET  /api/products?search=&category=&minPrice=&maxPrice=&sortBy=&order=&page=&limit=
router.get('/', getProducts);

// POST /api/products  (Admin only)
router.post('/', protect, authorize('admin'), validate(createProductSchema), createProduct);

// ── Document routes ────────────────────────────────────────────────────
// GET    /api/products/:id
router.get('/:id', getProduct);

// PUT    /api/products/:id  (Admin only)
router.put('/:id', protect, authorize('admin'), validate(updateProductSchema), updateProduct);

// DELETE /api/products/:id  (Admin only — soft delete)
router.delete('/:id', protect, authorize('admin'), deleteProduct);

module.exports = router;
