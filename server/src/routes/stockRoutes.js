const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/rollController');

// receive stock is logically a "stock" action but creates rolls.
router.post('/receive', ctrl.receiveStock);

module.exports = router;
