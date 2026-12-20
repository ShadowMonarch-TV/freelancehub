const crypto = require('crypto');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const generateRandomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

const generateReferralCode = (firstName = 'FH') => {
  const prefix = firstName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'FH';
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${suffix}`;
};

const toSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

module.exports = { hashToken, generateRandomToken, generateReferralCode, toSlug };
