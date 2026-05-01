const express = require('express');
const router = express.Router();
const distributionController = require('../controllers/distributionController');

// Make sure all controller functions exist
router.get('/', distributionController.getAllDistributions);
router.get('/:id', distributionController.getDistributionById);
router.post('/', distributionController.createDistribution);
router.get('/reports/ngo-wise', distributionController.getNgoWiseDistribution);
router.get('/reports/total-distributed', distributionController.getTotalDistributed);
router.get('/reports/combined-details', distributionController.getCombinedDetails);
router.get('/reports/food-subquery', distributionController.getFoodWithSubquery);
router.get('/functions/total-distributed', distributionController.callTotalFoodDistributedFunction);

module.exports = router;