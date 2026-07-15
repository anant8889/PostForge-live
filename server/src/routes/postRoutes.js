const express = require('express');
const { body, param, query } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { PLATFORMS } = require('../utils/platformRules');
const ctrl = require('../controllers/postController');

const router = express.Router();
router.use(auth);

const variantValidators = [
  body('variants').isArray({ min: 1 }).withMessage('At least one variant is required'),
  body('variants.*.platform').isIn(PLATFORMS).withMessage('Invalid platform'),
  body('variants.*.content').isString().notEmpty().withMessage('Variant content is required'),
];

router.get(
  '/',
  [
    query('status').optional().isIn(['draft', 'scheduled', 'published', 'failed']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  ctrl.listPosts
);

router.get(
  '/calendar',
  [query('from').isISO8601(), query('to').isISO8601()],
  validate,
  ctrl.calendarPosts
);

router.get('/:id', [param('id').isMongoId()], validate, ctrl.getPost);

router.post(
  '/',
  [
    body('title').optional().isString().isLength({ max: 200 }),
    body('status').optional().isIn(['draft', 'scheduled', 'published']),
    body('scheduledDate').optional().isISO8601(),
    ...variantValidators,
  ],
  validate,
  ctrl.createPost
);

router.put(
  '/:id',
  [
    param('id').isMongoId(),
    body('status').optional().isIn(['draft', 'scheduled', 'published']),
    body('scheduledDate').optional().isISO8601(),
    body('variants').optional().isArray({ min: 1 }),
  ],
  validate,
  ctrl.updatePost
);

router.patch('/:id/autosave', [param('id').isMongoId()], validate, ctrl.autosavePost);

router.patch(
  '/:id/reschedule',
  [param('id').isMongoId(), body('scheduledDate').isISO8601()],
  validate,
  ctrl.reschedulePost
);

router.post('/:id/publish', [param('id').isMongoId()], validate, ctrl.publishPost);

router.delete('/:id', [param('id').isMongoId()], validate, ctrl.deletePost);

module.exports = router;
