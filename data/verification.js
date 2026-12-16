import crypto from 'crypto';
import { ObjectId } from 'mongodb';
import { users } from '../config/mongoCollections.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

const randomCode = () => {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
};

export const normalizeCode = (input) =>
  typeof input === 'string' ? input.replace(/[\s-]/g, '').toUpperCase() : '';

export const formatCode = (code) =>
  code ? `${code.slice(0, 3)}-${code.slice(3)}` : '';

const checkUserId = (userId) => {
  if (typeof userId !== 'string' || !ObjectId.isValid(userId)) {
    throw new Error('Invalid user id');
  }
  return new ObjectId(userId);
};

const uniqueCode = async (userCollection) => {
  for (let i = 0; i < 10; i++) {
    const code = randomCode();
    const taken = await userCollection.findOne({ verificationCode: code }, { projection: { _id: 1 } });
    if (!taken) return code;
  }
  throw new Error('Could not generate a verification code, please try again');
};

export const getOrCreateVerificationCode = async (userId) => {
  const _id = checkUserId(userId);
  const userCollection = await users();
  const user = await userCollection.findOne({ _id }, { projection: { verificationCode: 1 } });
  if (!user) throw new Error('User not found');
  if (user.verificationCode) return user.verificationCode;

  const code = await uniqueCode(userCollection);
  await userCollection.updateOne({ _id }, { $set: { verificationCode: code } });
  return code;
};

export const regenerateVerificationCode = async (userId) => {
  const _id = checkUserId(userId);
  const userCollection = await users();
  const code = await uniqueCode(userCollection);
  const result = await userCollection.updateOne({ _id }, { $set: { verificationCode: code } });
  if (result.matchedCount === 0) throw new Error('User not found');
  return code;
};

export const verifyUser = async (username, code) => {
  if (typeof username !== 'string' || username.trim().length === 0) {
    throw new Error('Please enter a username.');
  }
  const cleanCode = normalizeCode(code);
  if (cleanCode.length !== CODE_LENGTH) {
    throw new Error(`The verification code must be ${CODE_LENGTH} characters.`);
  }

  const userCollection = await users();
  const user = await userCollection.findOne(
    { username: username.trim().toLowerCase() },
    { projection: { firstName: 1, lastName: 1, username: 1, verificationCode: 1 } }
  );

  if (!user || !user.verificationCode || user.verificationCode !== cleanCode) {
    return { verified: false };
  }
  return {
    verified: true,
    userId: user._id.toString(),
    username: user.username,
    displayName: `${user.firstName} ${user.lastName.charAt(0)}.`
  };
};