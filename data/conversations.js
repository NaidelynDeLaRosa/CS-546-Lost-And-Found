import {conversations} from '../config/mongoCollections.js';
import {items} from '../config/mongoCollections.js';
import {ObjectId} from 'mongodb';
import validation from '../validation.js';
import { getUserById } from './users.js';

// Takes id of user, id of their claim, and id of the item
// Returns startedConversation (boolean) and conversationId (string)
export const startConversation = async (itemId, claimId, userId) => {
    // Input validation
    itemId = validation.checkObjectId(itemId, "itemId");
    claimId = validation.checkObjectId(claimId, "claimId");
    userId = validation.checkObjectId(userId, "userId");
    // Verify Item Exists
    const itemCollection = await items();
    const item = await itemCollection.findOne({_id: new ObjectId(itemId)});
    if (!item) throw new Error('Item not found!')
    // Verify Claim Exists
    const claim = item.claims.find(claim => claim._id.toString() === claimId);
    if (!claim) throw new Error('Claim not found.')
    // Verify User is Participant
    if (userId !== item.userId.toString() && userId !== claim.userId.toString()) throw new Error('User cannot start this conversation');
    // Check for Existing Conversation
    const conversationCollection = await conversations();
    const existingConversation = await conversationCollection.findOne({
        itemId: new ObjectId(itemId),
        claimId: new ObjectId(claimId)
    });
    if (existingConversation) {
        return {
            conversationStarted: true,
            conversationId: existingConversation._id.toString()
        }
    }
    // Create Conversation
    const newConversation = {
        itemId: new ObjectId(itemId),
        claimId: new ObjectId(claimId),
        participants: [claim.userId, item.userId],
        messages: []
    };
    const insertInfo = await conversationCollection.insertOne(newConversation);
    if (!insertInfo) throw new Error('Could not start conversation');
    return { conversationStarted: true, conversationId: insertInfo.insertedId.toString() };
}

// takes conversationId, sender id, and text of message
// returns messageSent (boolean) and the whole message (object)
export const sendMessage = async (conversationId, userId, text) => {
    // Input validation
    conversationId = validation.checkObjectId(conversationId, "conversationId");
    userId = validation.checkObjectId(userId, "userId");
    text = validation.checkMessageText(text, "text")
    // Verify Conversation Exists
    const conversationCollection = await conversations();
    const conversation = await conversationCollection.findOne({_id: new ObjectId(conversationId)});
    if (!conversation) throw new Error('Conversation not found')
    // Verify user belongs to conversation
    if(!conversation.participants.some(id => id.toString() === userId)) throw new Error('User not in conversation')
    // Create Message
    const message = {
        _id: new ObjectId(),
        senderId: new ObjectId(userId),
        text,
        sentAt: new Date()
    }
    // Push to conversation
    const updateInfo = await conversationCollection.updateOne(
        {
            _id: new ObjectId(conversationId),
            participants: new ObjectId(userId)
        },
        {$push: {messages: message}}
    );
    if (updateInfo.matchedCount === 0) throw new Error('Could not send message');
    return { messageSent: true, message};
}

// Gets all messages from conversationId, also userId to verify ownership
// Returns array of messages
export const getMessages = async (conversationId, userId) => {
    // Input validation
    conversationId = validation.checkObjectId(conversationId, "conversationId");
    userId = validation.checkObjectId(userId, "userId");
    // Verify Conversation Exists
    const conversationCollection = await conversations();
    const conversation = await conversationCollection.findOne({_id: new ObjectId(conversationId)});
    if (!conversation) throw new Error('Conversation not found')
    // Verify user belongs to conversation
    if(!conversation.participants.some(id => id.toString() === userId)) throw new Error('User not in conversation')
    // Return messages
    return conversation.messages
}

// Get all conversation objects that a userId is a participant in.
// Returns an array of conversation objects.
export const getConversationsByUserId = async (userId) => {
    // Input validation
    userId = validation.checkObjectId(userId, "userId");
    // Verify User Exists
    await getUserById(userId);
    // Find Conversations User is in
    const conversationCollection = await conversations();
    const userConversations = await conversationCollection.find({participants: new ObjectId(userId)}).toArray();
    // Return conversations
    return userConversations
}