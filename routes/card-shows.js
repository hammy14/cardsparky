/**
 * Card Show Routes
 * Handles card show calendar, submissions, attendance, and notifications
 * Tasks: 1268-1275
 */

const express = require('express');
const router = express.Router();
const CardShowService = require('../src/services/cardShowService');
const { authenticate } = require('../middleware/auth');

// Create show (admin only)
router.post('/', authenticate, async (req, res) => {
  try {
    const show = await CardShowService.createShow(req.body);
    res.status(201).json(show);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get upcoming shows
router.get('/upcoming', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const shows = await CardShowService.getUpcomingShows(limit, offset);
    res.json(shows);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get shows by location
router.get('/location/:city/:state', async (req, res) => {
  try {
    const shows = await CardShowService.getShowsByLocation(req.params.city, req.params.state);
    res.json(shows);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get show by ID
router.get('/:showId', async (req, res) => {
  try {
    const show = await CardShowService.getShow(req.params.showId);
    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }
    res.json(show);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update show
router.put('/:showId', authenticate, async (req, res) => {
  try {
    const show = await CardShowService.updateShow(req.params.showId, req.body);
    res.json(show);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete show
router.delete('/:showId', authenticate, async (req, res) => {
  try {
    await CardShowService.deleteShow(req.params.showId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Submit user show
router.post('/submit', authenticate, async (req, res) => {
  try {
    const submission = await CardShowService.submitUserShow(req.user.id, req.body);
    res.status(201).json(submission);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Mark as attending
router.post('/:showId/attend', authenticate, async (req, res) => {
  try {
    const attendance = await CardShowService.markAsAttending(req.user.id, req.params.showId);
    res.status(201).json(attendance);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user's attended shows
router.get('/user/attended', authenticate, async (req, res) => {
  try {
    const shows = await CardShowService.getUserAttendedShows(req.user.id);
    res.json(shows);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get show attendance count
router.get('/:showId/attendance-count', async (req, res) => {
  try {
    const count = await CardShowService.getShowAttendanceCount(req.params.showId);
    res.json({ count });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get calendar view
router.get('/calendar/:year/:month', async (req, res) => {
  try {
    const calendar = await CardShowService.getCalendarView(req.params.year, req.params.month);
    res.json(calendar);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get shows for date range
router.get('/date-range', async (req, res) => {
  try {
    const shows = await CardShowService.getShowsForDateRange(req.query.startDate, req.query.endDate);
    res.json(shows);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create show notification
router.post('/:showId/notify', authenticate, async (req, res) => {
  try {
    const notification = await CardShowService.createShowNotification(
      req.user.id,
      req.params.showId,
      req.body.notificationType
    );
    res.status(201).json(notification);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get pending notifications
router.get('/notifications/pending', async (req, res) => {
  try {
    const notifications = await CardShowService.getPendingNotifications();
    res.json(notifications);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Mark notification as sent
router.put('/notifications/:notificationId/sent', async (req, res) => {
  try {
    await CardShowService.markNotificationAsSent(req.params.notificationId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Search shows
router.get('/search', async (req, res) => {
  try {
    const shows = await CardShowService.searchShows(req.query.q, req.query);
    res.json(shows);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
