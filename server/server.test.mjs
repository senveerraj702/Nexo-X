import assert from 'node:assert/strict';
import test from 'node:test';
import {
  enquirySchema,
  escapeHtml,
  sanitizeSearch,
  signSessionToken,
  statusUpdateSchema,
  verifyPasswordTimingSafe,
  verifySessionToken,
} from './index.js';

test('enquirySchema accepts valid payload', () => {
  const result = enquirySchema.safeParse({
    fullName: 'Aarav Mehta',
    company: 'Mehta Studio',
    email: 'aarav@mehta.example',
    whatsapp: '+91 98765 43210',
    service: 'Website Design & Development',
    budget: '₹1,50,000 – ₹5,00,000 / $1,800 – $6,000',
    timeline: '1 – 2 months',
    description: 'Looking to build a modern responsive hospitality website.',
    idempotencyKey: 'enq-test-key-12345',
  });
  assert.equal(result.success, true);
});

test('enquirySchema rejects invalid email, phone, service, and short description', () => {
  const result = enquirySchema.safeParse({
    fullName: 'A',
    company: '',
    email: 'not-an-email',
    whatsapp: '123',
    service: 'Invalid Service',
    timeline: '',
    description: 'Too short',
  });
  assert.equal(result.success, false);
  const errors = result.error.flatten().fieldErrors;
  assert.ok(errors.fullName);
  assert.ok(errors.company);
  assert.ok(errors.email);
  assert.ok(errors.whatsapp);
  assert.ok(errors.service);
  assert.ok(errors.timeline);
  assert.ok(errors.description);
});

test('statusUpdateSchema permits only exact allowed statuses', () => {
  for (const s of ['New', 'Contacted', 'In Progress', 'Completed']) {
    assert.equal(statusUpdateSchema.safeParse({ status: s }).success, true);
  }
  assert.equal(statusUpdateSchema.safeParse({ status: 'Archived' }).success, false);
});

test('verifyPasswordTimingSafe checks exact match securely', () => {
  assert.equal(verifyPasswordTimingSafe('s3cr3t-pass!', 's3cr3t-pass!'), true);
  assert.equal(verifyPasswordTimingSafe('wrong-pass', 's3cr3t-pass!'), false);
  assert.equal(verifyPasswordTimingSafe('', 's3cr3t-pass!'), false);
});

test('HMAC session tokens validate and reject tampering', () => {
  const secret = 'test-secret-key-at-least-32-characters-long';
  const token = signSessionToken(secret);
  assert.equal(verifySessionToken(token, secret), true);
  assert.equal(verifySessionToken(token + 'x', secret), false);
  assert.equal(verifySessionToken(token, 'different-secret-key-1234567890'), false);
  assert.equal(verifySessionToken('malformed', secret), false);
});

test('escapeHtml neutralizes HTML injection in notification emails', () => {
  assert.equal(
    escapeHtml('<script>alert("xss")</script>'),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
  );
});

test('sanitizeSearch strips PostgREST filter delimiters', () => {
  assert.equal(sanitizeSearch('test,email.eq.foo%_(bar)'), 'test email.eq.foo bar');
});

