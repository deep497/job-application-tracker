const express = require('express');
const {
  createApplication,
  deleteApplication,
  getApplication,
  getApplications,
  getStats,
  updateApplication,
} = require('../controllers/applicationController');

const router = express.Router();

router.get('/stats', getStats);
router.route('/').get(getApplications).post(createApplication);
router
  .route('/:id')
  .get(getApplication)
  .put(updateApplication)
  .delete(deleteApplication);

module.exports = router;
