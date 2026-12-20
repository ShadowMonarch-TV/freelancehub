const { computeReputationScore } = require('../src/utils/scoring');
const { parsePagination, buildMeta } = require('../src/utils/pagination');
const { hashToken, generateRandomToken, generateReferralCode, toSlug } = require('../src/utils/crypto');
const ApiError = require('../src/utils/ApiError');
const { authorize } = require('../src/middleware/auth');
const validate = require('../src/middleware/validate');
const { z } = require('zod');

describe('WHITE-BOX TESTING — Internal Logic, Branches & Boundary Conditions', () => {
  describe('utils/scoring.js (computeReputationScore)', () => {
    test('WB-01: Default arguments return score 0 and zeroed breakdown', () => {
      const res = computeReputationScore({});
      expect(res.total).toBe(0);
      expect(res.breakdown).toEqual({
        ratingComponent: 0,
        contractComponent: 0,
        onTimeComponent: 0,
        arenaComponent: 0,
        bountyComponent: 0,
        learningComponent: 0,
        disputePenalty: 0,
      });
    });

    test('WB-02: Upper caps applied (rating capped at 5, contracts at 100 pts, onTime at 1)', () => {
      const res = computeReputationScore({
        avgRating: 99,
        completedContracts: 100,
        onTimeMilestoneRate: 5,
      });
      expect(res.breakdown.ratingComponent).toBe(100);
      expect(res.breakdown.contractComponent).toBe(100);
      expect(res.breakdown.onTimeComponent).toBe(50);
      expect(res.total).toBe(250);
    });

    test('WB-03: Negative inputs clamped to 0 and dispute penalty floors total at 0', () => {
      const res = computeReputationScore({
        avgRating: -2,
        completedContracts: -5,
        onTimeMilestoneRate: -1,
        verifiedChallengesWon: -3,
        completedBounties: -2,
        completedCourses: -1,
        resolvedDisputesAgainst: 10,
      });
      expect(res.total).toBe(0);
      expect(res.breakdown.disputePenalty).toBe(200);
    });
  });

  describe('utils/pagination.js', () => {
    test('WB-04: Clamps invalid/negative page to 1 and caps limit at 100', () => {
      expect(parsePagination({ page: '-5', limit: '999', sortOrder: 'asc', sortBy: 'budgetMin' })).toEqual({
        page: 1,
        limit: 100,
        skip: 0,
        sortBy: 'budgetMin',
        sortOrder: 'asc',
      });
    });

    test('WB-05: Defaults when query is empty or non-numeric', () => {
      expect(parsePagination({ page: 'abc', limit: '0', sortOrder: 'invalid' })).toEqual({
        page: 1,
        limit: 20,
        skip: 0,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
    });

    test('WB-06: buildMeta computes totalPages correctly including zero total', () => {
      expect(buildMeta(1, 20, 0)).toEqual({ page: 1, limit: 20, total: 0, totalPages: 1 });
      expect(buildMeta(2, 10, 25)).toEqual({ page: 2, limit: 10, total: 25, totalPages: 3 });
    });
  });

  describe('utils/crypto.js', () => {
    test('WB-07: hashToken produces deterministic 64-char SHA-256 hex digest', () => {
      const h1 = hashToken('sample-secret-token');
      const h2 = hashToken('sample-secret-token');
      expect(h1).toBe(h2);
      expect(h1).toMatch(/^[a-f0-9]{64}$/);
    });

    test('WB-08: generateRandomToken returns unique hex strings of expected length', () => {
      const t1 = generateRandomToken(16);
      const t2 = generateRandomToken(16);
      expect(t1).toHaveLength(32);
      expect(t1).not.toBe(t2);
    });

    test('WB-09: generateReferralCode handles special characters and empty prefix fallback', () => {
      expect(generateReferralCode('!!@@')).toMatch(/^FH-[A-F0-9]{6}$/);
      expect(generateReferralCode('Arjun')).toMatch(/^ARJU-[A-F0-9]{6}$/);
    });

    test('WB-10: toSlug normalizes spaces, casing, punctuation, and duplicate dashes', () => {
      expect(toSlug('  Build Angular + Node.js API!!  ')).toBe('build-angular-nodejs-api');
    });
  });

  describe('utils/ApiError.js & middleware/auth.js & middleware/validate.js', () => {
    test('WB-11: ApiError sets statusCode, message, errors, and isOperational', () => {
      const err = new ApiError(422, 'Unprocessable', [{ field: 'email', message: 'Invalid' }]);
      expect(err).toBeInstanceOf(Error);
      expect(err.statusCode).toBe(422);
      expect(err.isOperational).toBe(true);
      expect(err.errors).toHaveLength(1);
    });

    test('WB-12: authorize RBAC rejects unauthenticated (401), forbidden (403), allows valid role', () => {
      const mw = authorize('ADMIN', 'CLIENT');
      const nextUnauth = jest.fn();
      mw({}, {}, nextUnauth);
      expect(nextUnauth.mock.calls[0][0].statusCode).toBe(401);

      const nextForbidden = jest.fn();
      mw({ user: { role: 'FREELANCER' } }, {}, nextForbidden);
      expect(nextForbidden.mock.calls[0][0].statusCode).toBe(403);

      const nextAllowed = jest.fn();
      mw({ user: { role: 'CLIENT' } }, {}, nextAllowed);
      expect(nextAllowed).toHaveBeenCalledWith();
    });

    test('WB-13: validate middleware passes transformed data or forwards ApiError(400)', () => {
      const schema = z.object({ age: z.coerce.number().int().min(18) });
      const mw = validate(schema);

      const okReq = { body: { age: '25' } };
      const okNext = jest.fn();
      mw(okReq, {}, okNext);
      expect(okNext).toHaveBeenCalledWith();
      expect(okReq.body.age).toBe(25);

      const badReq = { body: { age: '12' } };
      const badNext = jest.fn();
      mw(badReq, {}, badNext);
      expect(badNext.mock.calls[0][0].statusCode).toBe(400);
      expect(badNext.mock.calls[0][0].errors[0].field).toBe('age');
    });
  });
});
