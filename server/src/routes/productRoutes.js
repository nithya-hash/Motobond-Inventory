const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/productController');
const { z }    = require('zod');
const validate = require('../middleware/validate');

const productSchema = z.object({
  name              : z.string().min(1, 'Name is required'),
  sku               : z.string().min(1, 'SKU is required'),
  category          : z.string().min(1, 'Category is required'),
  brand             : z.string().min(1, 'Brand is required'),
  width             : z.number().positive().optional(),
  thickness         : z.number().positive().optional(),
  standardRollLength: z.number().min(1).optional(),
  purchasePrice     : z.number().min(0).optional(),
  sellingPrice      : z.number().min(0).optional(),
  minStockLevel     : z.number().min(0).optional(),
  isActive          : z.boolean().optional(),
});

router.get ('/',          ctrl.listProducts);
router.get ('/filters',   ctrl.getFilters);
router.get ('/:id',       ctrl.getProduct);
router.post('/',          validate(productSchema), ctrl.createProduct);
router.put ('/:id',       validate(productSchema.partial()), ctrl.updateProduct);
router.patch('/:id/status', ctrl.setProductStatus);

module.exports = router;
