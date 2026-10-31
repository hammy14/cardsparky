const express = require('express');
const router = express.Router();
const LiveChatService = require('../src/services/liveChatService');

let liveChatService;

// Initialize service
router.use((req, res, next) => {
  if (!liveChatService) {
    liveChatService = new LiveChatService();
    liveChatService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/live-chat/session
 * Create a new chat session
 */
router.post('/session', async (req, res) => {
  try {
    const { userId, visitorName, visitorEmail } = req.body;

    const session = await liveChatService.createChatSession(
      userId,
      visitorName,
      visitorEmail
    );
    
    res.status(201).json(session);
  } catch (error) {
    console.error('Error creating chat session:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/live-chat/session/:sessionId
 * Get chat session details
 */
router.get('/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await liveChatService.getChatSession(sessionId);
    
    if (!session) {
      return res.status(404).json({ error: 'Chat session not found' });
    }

    res.json(session);
  } catch (error) {
    console.error('Error fetching chat session:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/live-chat/message
 * Send a message in chat session
 */
router.post('/message', async (req, res) => {
  try {
    const { sessionId, senderId, senderType, message } = req.body;
    
    if (!sessionId || !senderId || !message) {
      return res.status(400).json({ 
        error: 'Session ID, sender ID, and message are required' 
      });
    }

    const msg = await liveChatService.sendMessage(
      sessionId,
      senderId,
      senderType || 'visitor',
      message
    );
    
    res.status(201).json(msg);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/live-chat/messages/:sessionId
 * Get messages from a chat session
 */
router.get('/messages/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const messages = await liveChatService.getMessages(
      sessionId,
      limit,
      offset
    );
    
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/live-chat/assign-agent
 * Assign an agent to a chat session
 */
router.post('/assign-agent', async (req, res) => {
  try {
    const { sessionId, agentId } = req.body;
    
    if (!sessionId || !agentId) {
      return res.status(400).json({ 
        error: 'Session ID and agent ID are required' 
      });
    }

    const assignment = await liveChatService.assignAgent(sessionId, agentId);
    res.json(assignment);
  } catch (error) {
    console.error('Error assigning agent:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/live-chat/close-session
 * Close a chat session
 */
router.post('/close-session', async (req, res) => {
  try {
    const { sessionId, reason } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    const closed = await liveChatService.closeSession(sessionId, reason);
    res.json(closed);
  } catch (error) {
    console.error('Error closing session:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/live-chat/agent-stats/:agentId
 * Get agent statistics
 */
router.get('/agent-stats/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { startDate, endDate } = req.query;

    const stats = await liveChatService.getAgentStats(agentId, startDate, endDate);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching agent stats:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/live-chat/queue-status
 * Get current chat queue status
 */
router.get('/queue-status', async (req, res) => {
  try {
    const status = await liveChatService.getQueueStatus();
    res.json(status);
  } catch (error) {
    console.error('Error fetching queue status:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/live-chat/rating
 * Submit chat session rating
 */
router.post('/rating', async (req, res) => {
  try {
    const { sessionId, rating, feedback } = req.body;
    
    if (!sessionId || !rating) {
      return res.status(400).json({ 
        error: 'Session ID and rating are required' 
      });
    }

    const result = await liveChatService.submitRating(sessionId, rating, feedback);
    res.json(result);
  } catch (error) {
    console.error('Error submitting rating:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
