import { Router } from "express";
import {
  sendMessage,
  getMessages,
  getConversationsByUserId,
} from "../data/conversations.js";
import { requireLogin, requireLoginJson } from "../middlewares.js";

const router = Router();

router.get("/", requireLoginJson, async (req, res) => {
  try {
    const list = await getConversationsByUserId(req.session.user._id);
    return res.json(list);
  } catch (e) {
    return res.status(400).json({ errors: [e.message] });
  }
});

router.get("/:id/messages", requireLoginJson, async (req, res) => {
  try {
    const messages = await getMessages(req.params.id, req.session.user._id);
    return res.json(messages);
  } catch (e) {
    return res.status(403).json({ errors: [e.message] });
  }
});

router.post("/:id/messages", requireLoginJson, async (req, res) => {
  const body = req.body || {};

  const conversationId = req.params.id;
  const userId = req.session.user._id;
  const text = body.text;

  try {
    await sendMessage(conversationId, userId, text);
    return res.json({ ok: true });
  } catch (e) {
    return res.status(400).json({ errors: [e.message] });
  }
});

export default router;
