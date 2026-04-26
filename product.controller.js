const mongoose = require('mongoose');
const Product = require('../models/Product');

// ─────────────────────────────────────────────────────────────
// Helper: Build the aggregation pipeline for listing products
// ─────────────────────────────────────────────────────────────
const buildListPipeline = (query) => {
  const {
    search, category, minPrice, maxPrice,
    sortBy = 'createdAt', order = 'desc',
    page = 1, limit = 10,
  } = query;

  const pageNum  = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
  const skip     = (pageNum - 1) * limitNum;
  const sortDir  = order === 'asc' ? 1 : -1;

  const allowedSortFields = ['price', 'rating.average', 'createdAt', 'name', 'stock'];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

  // ── Match Stage ───────────────────────────────────────────
  const matchStage = { isActive: true };

  if (search) {
    // Use text index when search term is present
    matchStage.$text = { $search: search };
  }
  if (category) {
    matchStage.category = category.toLowerCase();
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    matchStage.price = {};
    if (minPrice !== undefined) matchStage.price.$gte = parseFloat(minPrice);
    if (maxPrice !== undefined) matchStage.price.$lte = parseFloat(maxPrice);
  }

  // ── Sort Stage ────────────────────────────────────────────
  const sortStage = {};
  if (search) {
    // When using text search, include relevance score sort
    sortStage.score = { $meta: 'textScore' };
  }
  sortStage[sortField] = sortDir;

  // ── Facet: results + total count in one round-trip ────────
  return [
    { $match: matchStage },
    ...(search ? [{ $addFields: { score: { $meta: 'textScore' } } }] : []),
    { $sort: sortStage },
    {
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [
          { $skip: skip },
          { $limit: limitNum },
          {
            $lookup: {
              from: 'users',
              localField: 'createdBy',
              foreignField: '_id',
              as: 'createdBy',
              pipeline: [{ $project: { name: 1, email: 1 } }],
            },
          },
          { $unwind: { path: '$createdBy', preserveNullAndEmptyArrays: true } },
        ],
      },
    },
    {
      $project: {
        data: 1,
        total: { $ifNull: [{ $arrayElemAt: ['$metadata.total', 0] }, 0] },
      },
    },
  ];
};

// ─────────────────────────────────────────────────────────────
// GET /api/products — List with search, filter, pagination
// ─────────────────────────────────────────────────────────────
exports.getProducts = async (req, res, next) => {
  try {
    const pageNum  = Math.max(1, parseInt(req.query.page || 1, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(req.query.limit || 10, 10)));

    const pipeline = buildListPipeline(req.query);
    const [result] = await Product.aggregate(pipeline);

    const total = result?.total ?? 0;
    const data  = result?.data  ?? [];
    const totalPages = Math.ceil(total / limitNum);

    res.status(200).json({
      success: true,
      data: {
        products: data,
        pagination: {
          total,
          page:       pageNum,
          limit:      limitNum,
          totalPages,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/products/:id — Single product
// ─────────────────────────────────────────────────────────────
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('createdBy', 'name email');

    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({ success: true, data: { product } });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/products — Create (Admin)
// ─────────────────────────────────────────────────────────────
exports.createProduct = async (req, res, next) => {
  try {
    const product = await Product.create({
      ...req.body,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: { product },
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/products/:id — Update (Admin)
// ─────────────────────────────────────────────────────────────
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: { product },
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/products/:id — Soft delete (Admin)
// ─────────────────────────────────────────────────────────────
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({ success: true, message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/products/stats/categories — Aggregation: per-category stats
// ─────────────────────────────────────────────────────────────
exports.getCategoryStats = async (req, res, next) => {
  try {
    const stats = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          productCount: { $sum: 1 },
          avgPrice:     { $avg: '$price' },
          minPrice:     { $min: '$price' },
          maxPrice:     { $max: '$price' },
          avgRating:    { $avg: '$rating.average' },
          totalStock:   { $sum: '$stock' },
        },
      },
      {
        $project: {
          _id: 0,
          category:     '$_id',
          productCount: 1,
          avgPrice:     { $round: ['$avgPrice', 2] },
          minPrice:     1,
          maxPrice:     1,
          avgRating:    { $round: ['$avgRating', 2] },
          totalStock:   1,
        },
      },
      { $sort: { productCount: -1 } },
    ]);

    res.status(200).json({ success: true, data: { stats } });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/products/stats/top-rated — Aggregation: top-rated products
// ─────────────────────────────────────────────────────────────
exports.getTopRated = async (req, res, next) => {
  try {
    const limit = Math.min(50, parseInt(req.query.limit || 10, 10));

    const products = await Product.aggregate([
      { $match: { isActive: true, 'rating.count': { $gte: 1 } } },
      { $sort: { 'rating.average': -1, 'rating.count': -1 } },
      { $limit: limit },
      {
        $project: {
          name: 1, category: 1, price: 1,
          rating: 1, images: { $slice: ['$images', 1] },
        },
      },
    ]);

    res.status(200).json({ success: true, data: { products } });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/products/stats/price-buckets — Aggregation: price distribution
// ─────────────────────────────────────────────────────────────
exports.getPriceBuckets = async (req, res, next) => {
  try {
    const buckets = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $bucket: {
          groupBy: '$price',
          boundaries: [0, 25, 50, 100, 250, 500, 1000, Infinity],
          default: 'Other',
          output: {
            count:     { $sum: 1 },
            avgPrice:  { $avg: '$price' },
            products:  { $push: '$name' },
          },
        },
      },
      {
        $project: {
          _id: 0,
          priceRange: {
            $switch: {
              branches: [
                { case: { $eq: ['$_id', 0]    }, then: '$0–$24' },
                { case: { $eq: ['$_id', 25]   }, then: '$25–$49' },
                { case: { $eq: ['$_id', 50]   }, then: '$50–$99' },
                { case: { $eq: ['$_id', 100]  }, then: '$100–$249' },
                { case: { $eq: ['$_id', 250]  }, then: '$250–$499' },
                { case: { $eq: ['$_id', 500]  }, then: '$500–$999' },
                { case: { $eq: ['$_id', 1000] }, then: '$1000+' },
              ],
              default: 'Other',
            },
          },
          count: 1,
          avgPrice: { $round: ['$avgPrice', 2] },
        },
      },
    ]);

    res.status(200).json({ success: true, data: { buckets } });
  } catch (err) {
    next(err);
  }
};
