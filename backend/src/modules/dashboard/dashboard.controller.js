const { success } = require('../../utils/response');
const dashboardService = require('./dashboard.service');

async function summary(req, res, next) {
  try {
    const data = await dashboardService.getSummary();
    return success(res, data, 'Dashboard summary');
  } catch (err) {
    next(err);
  }
}

async function trends(req, res, next) {
  try {
    const period = req.query.period;
    const data = await dashboardService.getTrends(period);
    return success(res, data, 'Dashboard trends');
  } catch (err) {
    next(err);
  }
}

async function aiSummary(req, res, next) {
  try {
    const data = await dashboardService.getAiSummary();
    return success(res, data, 'AI summary generated');
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('AI summary endpoint error:', err);
    return res.status(503).json({
      success: false,
      error: 'AI summary unavailable',
      details: err.details || err.message || String(err),
    });
  }
}

async function chatWithAssistant(req, res, next) {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: { messages: ['messages must be an array'] },
      });
    }
    const reply = await dashboardService.chatWithAssistant(messages, req.user.id);
    return success(res, { reply }, 'OK');
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Chat endpoint error:', err);
    return res.status(err.statusCode || 503).json({
      success: false,
      error: err.message || 'Chat unavailable',
      details: err.details || err.message || String(err),
    });
  }
}

module.exports = {
  summary,
  trends,
  aiSummary,
  chatWithAssistant,
};
