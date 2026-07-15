const express = require('express');
const auth = require('../middleware/auth');
const { overview, upcoming } = require('../controllers/analyticsController');

const router = express.Router();
router.use(auth);

router.get('/overview', overview);
router.get('/upcoming', upcoming);

module.exports = router;
