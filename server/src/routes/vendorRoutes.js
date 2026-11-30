const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/vendorController');
const { z }    = require('zod');
const validate = require('../middleware/validate');

const vendorSchema = z.object({
  name         : z.string().min(1, 'Vendor name is required'),
  contactPerson: z.string().optional(),
  email        : z.string().email().optional().or(z.literal('')),
  phone        : z.string().optional(),
  address      : z.string().optional(),
  isActive     : z.boolean().optional(),
});

router.get ('/',                  ctrl.listVendors);
router.get ('/:id',               ctrl.getVendor);
router.post('/',                  validate(vendorSchema), ctrl.createVendor);
router.put ('/:id',               validate(vendorSchema.partial()), ctrl.updateVendor);
router.patch('/:id/status',       ctrl.setVendorStatus);
router.get ('/:id/purchases',     ctrl.getVendorPurchases);
router.get ('/:id/products',      ctrl.getVendorProducts);

module.exports = router;
