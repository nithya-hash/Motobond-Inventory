const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/rollController');

// List and detail.
router.get('/',          ctrl.listRolls);
router.get('/:rollId',   ctrl.getRoll);

// Stock operations.
router.post('/:rollId/cut',    ctrl.cutRoll);
router.post('/:rollId/adjust', ctrl.adjustRoll);
router.post('/:rollId/damage', ctrl.markDamaged);

module.exports = router;
