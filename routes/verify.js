import { Router } from 'express';
import { requireLogin, requireLoginJson } from '../middlewares.js';
import {
  verifyUser,
  regenerateVerificationCode,
  formatCode
} from '../data/verification.js';

const router = Router();

const MAX_FAILS = 10;
const WINDOW_MS = 10 * 60 * 1000;

const tooManyAttempts = (session) => {
  const record = session.verifyFails;
  if (!record || Date.now() > record.resetAt) return false;
  return record.count >= MAX_FAILS;
};

const recordFail = (session) => {
  if (!session.verifyFails || Date.now() > session.verifyFails.resetAt) {
    session.verifyFails = { count: 0, resetAt: Date.now() + WINDOW_MS };
  }
  session.verifyFails.count += 1;
};

router.get('/', requireLogin, (req, res) => {
  res.render('verify', {
    title: 'Verify a User',
    username: typeof req.query.username === 'string' ? req.query.username : ''
  });
});

router.post('/', requireLoginJson, async (req, res) => {
  const body = req.body || {};

  if (tooManyAttempts(req.session)) {
    return res.status(429).json({ errors: ['Too many failed attempts. Please wait 10 minutes and try again.'] });
  }

  try {
    const result = await verifyUser(body.username, body.code);
    if (!result.verified) {
      recordFail(req.session);
      return res.json({ verified: false });
    }
    return res.json({
      verified: true,
      username: result.username,
      displayName: result.displayName,
      isSelf: result.userId === req.session.user._id
    });
  } catch (e) {
    return res.status(400).json({ errors: [e.message] });
  }
});

router.post('/regenerate', requireLoginJson, async (req, res) => {
  try {
    const code = await regenerateVerificationCode(req.session.user._id);
    return res.json({ code: formatCode(code) });
  } catch (e) {
    return res.status(500).json({ errors: ['Could not generate a new code. Please try again.'] });
  }
});

export default router;