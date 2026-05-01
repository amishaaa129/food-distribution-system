const express = require('express');
const router = express.Router();
const foodController = require('../controllers/foodController');

router.get('/', foodController.getAllFood);
router.get('/available', foodController.getAvailableFood);
router.get('/:id', foodController.getFoodById);
router.post('/', foodController.createFood);
router.put('/:id', foodController.updateFood);
router.delete('/:id', foodController.deleteFood);
router.put('/:id/update-quantity', foodController.updateQuantity);
router.delete('/expired/delete', foodController.deleteExpired);

module.exports = router;