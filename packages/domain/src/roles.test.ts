import { describe, expect, it } from 'vitest';
import { canEnterBackOffice, homePathForRole, redirectForAccess } from './roles';

describe('homePathForRole', () => {
  it('sends customers to the shop', () => {
    expect(homePathForRole('CUSTOMER')).toBe('/');
  });
  it('sends a shipper to their own pages', () => {
    expect(homePathForRole('SHIPPER')).toBe('/shipper');
  });

  it.each(['ADMIN', 'COUNTER_STAFF', 'BAKER'])('sends %s to the back office', (role) => {
    expect(homePathForRole(role)).toBe('/admin');
    expect(canEnterBackOffice(role)).toBe(true);
  });
  it('treats an unknown role like a customer', () => {
    expect(homePathForRole('MYSTERY')).toBe('/');
    expect(canEnterBackOffice('CUSTOMER')).toBe(false);
  });
});

describe('redirectForAccess', () => {
  const staff = ['ADMIN', 'COUNTER_STAFF', 'BAKER', 'SHIPPER'];
  it('sends a visitor without a session to the sign-in page', () => {
    expect(redirectForAccess(null, staff)).toBe('/login');
  });
  it('sends a customer to the shop', () => {
    expect(redirectForAccess('CUSTOMER', staff)).toBe('/');
  });
  it('sends staff without the right role to the back office home', () => {
    expect(redirectForAccess('BAKER', ['ADMIN'])).toBe('/admin');
  });
  it('lets an allowed role in', () => {
    expect(redirectForAccess('ADMIN', ['ADMIN'])).toBeNull();
    expect(redirectForAccess('BAKER', staff)).toBeNull();
  });
});
