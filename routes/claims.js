import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { items, users, conversations } from '../config/mongoCollections.js';
import {
  makeClaim,
  withdrawClaim,
  acceptClaim,
  rejectClaim,
  confirmReturn
} from '../data/items.js';
import { requireLoginJson } from '../middlewares.js';


const router = Router();

const CHAT_READY = false;

const ACTIVE = ['pending', 'accepted', 'on hold'];
const CLAIM_MIN = 10;
const CLAIM_MAX = 500;

export const claimStatusText = (status) =>
  ({
    pending: 'Pending review',
    'on hold': 'On hold',
    accepted: 'Approved',
    rejected: 'Rejected',
    withdrawn: 'Withdrawn',
    closed: 'Closed'
  }[status] || status);

export const labelFor = (status, itemStatus) =>
  status === 'accepted' && itemStatus === 'returned' ? 'Returned' : claimStatusText(status);

const dateText = (d) => (d ? new Date(d).toLocaleDateString('en-US') : '');

const findItem = async (id) => {
  if (typeof id !== 'string' || !ObjectId.isValid(id)) return null;
  const itemCollection = await items();
  return itemCollection.findOne({ _id: new ObjectId(id) });
};

const conversationIdFor = async (itemId, claimId) => {
  if (!CHAT_READY) return null;
  const conversationCollection = await conversations();
  const convo = await conversationCollection.findOne(
    { itemId: new ObjectId(itemId), claimId: new ObjectId(claimId) },
    { projection: { _id: 1 } }
  );
  return convo ? convo._id.toString() : null;
};

export const buildClaimView = async (item, currentUser) => {
  const itemId = item._id.toString();
  const ownerId = item.userId.toString();
  const me = currentUser ? currentUser._id : null;
  const isOwner = me === ownerId;
  const claims = [...(item.claims || [])].sort((a, b) => new Date(b.claimDate) - new Date(a.claimDate));
  const isReturned = item.status === 'returned';

  if (isOwner) {
    const ids = [...new Set(claims.map((c) => c.userId.toString()))].map((id) => new ObjectId(id));
    const userCollection = await users();
    const people = ids.length
      ? await userCollection
          .find({ _id: { $in: ids } }, { projection: { username: 1, firstName: 1, lastName: 1 } })
          .toArray()
      : [];
    const byId = Object.fromEntries(people.map((u) => [u._id.toString(), u]));

    const ownerClaims = [];
    for (const c of claims) {
      const u = byId[c.userId.toString()] || {};
      ownerClaims.push({
        _id: c._id.toString(),
        username: u.username || 'unknown',
        displayName: u.firstName ? `${u.firstName} ${(u.lastName || '').charAt(0)}.` : 'Unknown user',
        dateText: dateText(c.claimDate),
        text: c.claimText,
        status: c.status,
        statusLabel: labelFor(c.status, item.status),
        statusClass: c.status.replace(' ', '-'),
        isPending: c.status === 'pending' && item.status === 'lost',
        isAccepted: c.status === 'accepted',
        canConfirmReturn: c.status === 'accepted' && item.status === 'claim pending',
        conversationId: ACTIVE.includes(c.status) && !isReturned
          ? await conversationIdFor(itemId, c._id.toString())
          : null
      });
    }
    return {
      showPanel: item.type === 'found',
      isOwner: true,
      isReturned,
      ownerClaims,
      activeCount: claims.filter((c) => ACTIVE.includes(c.status)).length
    };
  }

  const latest = me ? claims.find((c) => c.userId.toString() === me) : null;
  const myClaim = latest
    ? {
        _id: latest._id.toString(),
        text: latest.claimText,
        dateText: dateText(latest.claimDate),
        status: latest.status,
        statusLabel: labelFor(latest.status, item.status),
        statusClass: latest.status.replace(' ', '-'),
        // 帖子已归还后，认领流程结束，不能再撤回
        isActive: ACTIVE.includes(latest.status) && !isReturned,
        isPending: latest.status === 'pending',
        isOnHold: latest.status === 'on hold',
        isAccepted: latest.status === 'accepted' && !isReturned,
        isReturnedToMe: latest.status === 'accepted' && isReturned,
        isRejected: latest.status === 'rejected',
        isClosed: latest.status === 'closed',
        conversationId: ACTIVE.includes(latest.status) && !isReturned
          ? await conversationIdFor(itemId, latest._id.toString())
          : null
      }
    : null;

  const canClaim =
    !!me &&
    item.type === 'found' &&
    !isReturned &&
    !(myClaim && (myClaim.isActive || myClaim.isRejected));

  return {
    showPanel: item.type === 'found',
    isOwner: false,
    isReturned,
    isLoggedIn: !!me,
    isFoundPost: item.type === 'found',
    canClaim,
    myClaim,
    claimMin: CLAIM_MIN,
    claimMax: CLAIM_MAX
  };
};

const sendError = (res, status, message) => res.status(status).json({ errors: [message] });

router.post('/:id/claims', requireLoginJson, async (req, res) => {
  const me = req.session.user._id;
  const text = typeof (req.body || {}).claimText === 'string' ? req.body.claimText.trim() : '';

  if (text.length < CLAIM_MIN) return sendError(res, 400, `Please describe your proof in at least ${CLAIM_MIN} characters.`);
  if (text.length > CLAIM_MAX) return sendError(res, 400, `Your proof must be at most ${CLAIM_MAX} characters.`);

  const item = await findItem(req.params.id);
  if (!item) return sendError(res, 404, 'This post does not exist.');
  if (item.userId.toString() === me) return sendError(res, 400, 'You cannot claim your own post.');
  if (item.type !== 'found') return sendError(res, 400, 'Only "Found" posts can be claimed.');
  if (item.status === 'returned') return sendError(res, 400, 'This item has already been returned.');
  const mine = [...(item.claims || [])]
    .sort((a, b) => new Date(b.claimDate) - new Date(a.claimDate))
    .find((c) => c.userId.toString() === me);
  if (mine && mine.status === 'rejected') return sendError(res, 400, 'Your claim on this item was rejected.');

  try {
    await makeClaim(item._id.toString(), me, text);
    return res.json({ ok: true });
  } catch (e) {
    return sendError(res, 400, e.message);
  }
});

router.post('/:id/claims/withdraw', requireLoginJson, async (req, res) => {
  const item = await findItem(req.params.id);
  if (!item) return sendError(res, 404, 'This post does not exist.');
  if (item.status === 'returned') return sendError(res, 400, 'This item has already been returned.');
  try {
    await withdrawClaim(item._id.toString(), req.session.user._id);
    return res.json({ ok: true });
  } catch (e) {
    return sendError(res, 400, e.message);
  }
});

const ownerOnly = async (req, res) => {
  const item = await findItem(req.params.id);
  if (!item) {
    sendError(res, 404, 'This post does not exist.');
    return null;
  }
  if (item.userId.toString() !== req.session.user._id) {
    sendError(res, 403, 'Only the person who posted this item can do that.');
    return null;
  }
  if (req.params.claimId !== undefined && !ObjectId.isValid(req.params.claimId)) {
    sendError(res, 400, 'Invalid claim.');
    return null;
  }
  return item;
};

router.post('/:id/claims/:claimId/accept', requireLoginJson, async (req, res) => {
  const item = await ownerOnly(req, res);
  if (!item) return;
  try {
    await acceptClaim(item._id.toString(), req.session.user._id, req.params.claimId);
    return res.json({ ok: true });
  } catch (e) {
    return sendError(res, 400, e.message);
  }
});

router.post('/:id/claims/:claimId/reject', requireLoginJson, async (req, res) => {
  const item = await ownerOnly(req, res);
  if (!item) return;
  try {
    await rejectClaim(item._id.toString(), req.session.user._id, req.params.claimId);
    return res.json({ ok: true });
  } catch (e) {
    return sendError(res, 400, e.message);
  }
});

router.post('/:id/return', requireLoginJson, async (req, res) => {
  const item = await ownerOnly(req, res);
  if (!item) return;
  try {
    await confirmReturn(item._id.toString(), req.session.user._id);
    return res.json({ ok: true });
  } catch (e) {
    return sendError(res, 400, e.message);
  }
});

export default router;