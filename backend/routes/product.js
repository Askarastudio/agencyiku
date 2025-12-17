const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProduct,
  getProductByProductId,
  createProduct,
  updateProduct,
  deleteProduct,
  getActiveProducts,
  getProductsByCategory,
  getTopPerformingProducts,
  getProductStats
} = require('../controllers/productController');

const { protect, authorize } = require('../middleware/auth');

// Apply authentication to all routes
router.use(protect);

// Product CRUD routes
router.route('/')
  .get(authorize('admin', 'finance', 'manager'), getProducts)
  .post(authorize('admin', 'manager'), createProduct);

router.route('/:id')
  .get(authorize('admin', 'finance', 'manager'), getProduct)
  .put(authorize('admin', 'manager'), updateProduct)
  .delete(authorize('admin', 'manager'), deleteProduct);

// Special product routes
router.get('/active', authorize('admin', 'finance', 'manager'), getActiveProducts);
router.get('/top-performing', authorize('admin', 'finance', 'manager'), getTopPerformingProducts);
router.get('/category/:category', authorize('admin', 'finance', 'manager'), getProductsByCategory);
router.get('/by-product-id/:productId', authorize('admin', 'finance', 'manager'), getProductByProductId);

// Product statistics
router.get('/:id/stats', authorize('admin', 'finance', 'manager'), getProductStats);

module.exports = router;