import { Router } from "express";
import {
  sendMessage,
  getMessages,
  getConversationsByUserId,
} from "../data/conversations.js";
import { requireLogin, requireLoginJson } from "../middlewares.js";
import { getUserById } from "../data/users.js";
import { getItemById } from "../data/items.js";

const router = Router();

const buildConversationView = async (convo, me) => {
  const otherId = convo.participants.find((p) => p.toString() !== me);
  let otherName = "Unknown user";
  try {
    const other = await getUserById(otherId.toString());
    otherName = other.username;
  } catch (e) {
    // User was not found. otherName stays the same
  }

  let itemTitle = "Deleted post";
  try {
    const item = await getItemById(convo.itemId.toString());
    itemTitle = item.title;
  } catch (e) {
    // The post was deleted. Keeps it as "Deleted post"
  }

  const messages = (convo.messages || []).map((m) => {
    const isMine = m.senderId.toString() === me;
    return {
      text: m.text,
      isMine,
      senderName: isMine ? "You" : otherName,
      timeText: new Date(m.sentAt).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    };
  });

  return {
    _id: convo._id.toString(),
    itemId: convo.itemId.toString(),
    itemTitle,
    otherName,
    messages,
    lastMessage: messages.length > 0 ? messages[messages.length - 1] : null,
  };
};

router.get("/", requireLogin, async (req, res) => {
  try {
    const list = await getConversationsByUserId(req.session.user._id);
    const views = [];
    for (const c of list) {
      views.push(await buildConversationView(c, req.session.user._id));
    }
    return res.render("conversations/list", {
      title: "Messages",
      conversations: views,
    });
  } catch (e) {
    return res.status(500).render("error", {
      title: "Error",
      error: "Could not load your messages.",
    });
  }
});

router.get("/:id", requireLogin, async (req, res) => {
  try {
    const me = req.session.user._id;
    const list = await getConversationsByUserId(me);
    const convo = list.find((c) => c._id.toString() === req.params.id);

    if (!convo) {
      return res.status(404).render("error", {
        title: "Not Found",
        error: "Conversation not found.",
      });
    }

    const view = await buildConversationView(convo, me);
    return res.render("conversations/chat", {
      title: `Chat with ${view.otherName}`,
      convo: view,
    });
  } catch (e) {
    return res.status(500).render("error", {
      title: "Error",
      error: "Could not load this conversation.",
    });
  }
});

router.get("/:id/messages", requireLoginJson, async (req, res) => {
  const me = req.session.user._id;
  try {
    const messages = await getMessages(req.params.id, me);
    return res.json(
      messages.map((m) => ({
        _id: m._id.toString(),
        text: m.text,
        isMine: m.senderId.toString() === me,
        sentAt: m.sentAt,
      }))
    );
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
