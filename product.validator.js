const Joi = require('joi');

const createProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required().messages({
    'any.required': 'Product name is required',
    'string.max': 'Name cannot exceed 120 characters',
  }),
  description: Joi.string().trim().min(10).max(2000).required().messages({
    'any.required': 'Description is required',
    'string.min': 'Description must be at least 10 characters',
  }),
  category: Joi.string().trim().lowercase().min(2).max(60).required().messages({
    'any.required': 'Category is required',
  }),
  price: Joi.number().positive().precision(2).required().messages({
    'any.required': 'Price is required',
    'number.positive': 'Price must be a positive number',
  }),
  stock: Joi.number().integer().min(0).default(0),
  sku: Joi.string().trim().uppercase().max(40).optional(),
  images: Joi.array().items(Joi.string().uri()).max(10).default([]),
  tags: Joi.array().items(Joi.string().trim().lowercase()).max(20).default([]),
  isActive: Joi.boolean().default(true),
});

const updateProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120),
  description: Joi.string().trim().min(10).max(2000),
  category: Joi.string().trim().lowercase().min(2).max(60),
  price: Joi.number().positive().precision(2),
  stock: Joi.number().integer().min(0),
  sku: Joi.string().trim().uppercase().max(40).optional().allow(''),
  images: Joi.array().items(Joi.string().uri()).max(10),
  tags: Joi.array().items(Joi.string().trim().lowercase()).max(20),
  isActive: Joi.boolean(),
}).min(1).messages({
  'object.min': 'At least one field must be provided to update',
});

module.exports = { createProductSchema, updateProductSchema };
