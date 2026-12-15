import { describe, expect, it } from 'vitest';
import { canEnterBackOffice, homePathForRole } from './roles';

describe('homePathForRole', () => {
  it('sends customers to the shop', () => {
    expect(homePathForRole('CUSTOMER')).toBe('/');
  });
  it.each(['OWNER', 'COUNTER_STAFF', 'BAKER', 'SHIPPER'])('sends %s to the back office', (role) => {
    expect(homePathForRole(role)).toBe('/admin');
    expect(canEnterBackOffice(role)).toBe(true);
  });
  it('treats an unknown role like a customer', () => {
    expect(homePathForRole('MYSTERY')).toBe('/');
    expect(canEnterBackOffice('CUSTOMER')).toBe(false);
  });
});
