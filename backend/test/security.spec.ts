import { describe, expect, it } from 'vitest';
import { passwordProblem } from '../src/modules/sessions/passwords.policy.js';
import { can } from '../src/modules/sessions/permissions.js';
import { ipAllowed } from '../src/security/ip-allowlist.js';
import { RequestLimiter } from '../src/security/request-limiter.js';

describe('roles', () => {
  it('keeps review, publishing and user management apart', () => {
    expect(can('author', 'posts.write')).toBe(true);
    expect(can('author', 'posts.publish')).toBe(false);
    expect(can('editor', 'posts.review')).toBe(true);
    expect(can('editor', 'posts.publish')).toBe(false);
    expect(can('publisher', 'posts.publish')).toBe(true);
    expect(can('hr', 'inbox.read')).toBe(false);
    expect(can('marketing', 'users.manage')).toBe(false);
    expect(can('admin', 'users.manage')).toBe(true);
  });
});

describe('password policy', () => {
  it('rejects short, common, personal and weak passwords', () => {
    expect(passwordProblem('short1A!', 'a@b.co')).toMatch(/12/);
    expect(passwordProblem('Lime-Table-92x', 'a@b.co')).toBeNull();
    expect(passwordProblem('password12345', 'a@b.co')).toMatch(/common/);
    expect(passwordProblem('kaif.khurshid-Lime9', 'kaif.khurshid@x.co')).toMatch(/email/);
    expect(passwordProblem('alllowercaseletters', 'a@b.co')).toBeNull();
    expect(passwordProblem('alllowercase', 'a@b.co')).toMatch(/Mix/);
  });
});

describe('ip allow-list', () => {
  it('matches exact addresses and ranges only', () => {
    const list = ['203.0.113.7', '198.51.100.0/24'];
    expect(ipAllowed('203.0.113.7', list)).toBe(true);
    expect(ipAllowed('::ffff:198.51.100.200', list)).toBe(true);
    expect(ipAllowed('198.51.101.1', list)).toBe(false);
    expect(ipAllowed('203.0.113.8', list)).toBe(false);
    expect(ipAllowed('not-an-ip', ['1.2.3.0/24'])).toBe(false);
  });
});

describe('request limiter', () => {
  it('allows a burst up to the limit and then refuses until the window passes', () => {
    const limiter = new RequestLimiter(3, 1000);
    expect([1, 2, 3, 4].map(() => limiter.hit('a', 100))).toEqual([true, true, true, false]);
    expect(limiter.hit('b', 100)).toBe(true);
    expect(limiter.hit('a', 2000)).toBe(true);
  });
});
