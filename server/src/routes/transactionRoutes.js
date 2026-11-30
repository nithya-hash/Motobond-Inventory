const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/transactionController');

router.get('/', ctrl.listTransactions);

module.exports = router;
