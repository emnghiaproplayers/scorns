import { describe, expect, it } from 'vitest';
import {
  canDeliverBatches,
  DEFAULT_DELIVERY_ZONES,
  haversineKm,
  quoteDelivery,
  zoneFor,
} from './delivery';

// The shop is in the middle of Da Nang; the sample places are real spots around it.
const shop = { lat: 16.0544, lng: 108.2022 };
const dragonBridge = { lat: 16.0611, lng: 108.2278 };
const lienChieu = { lat: 16.075, lng: 108.147 };
const nguHanhSon = { lat: 16.003, lng: 108.263 };
const hoiAn = { lat: 15.8801, lng: 108.338 };

describe('haversineKm', () => {
  it('is zero for the same point and symmetric', () => {
    expect(haversineKm(shop, shop)).toBe(0);
    expect(haversineKm(shop, hoiAn)).toBeCloseTo(haversineKm(hoiAn, shop), 9);
  });

  it('matches known distances around Da Nang', () => {
    expect(haversineKm(shop, dragonBridge)).toBeCloseTo(2.835, 2);
    expect(haversineKm(shop, lienChieu)).toBeCloseTo(6.327, 2);
    expect(haversineKm(shop, nguHanhSon)).toBeCloseTo(8.654, 2);
    expect(haversineKm(shop, hoiAn)).toBeCloseTo(24.216, 2);
  });
});

describe('zoneFor', () => {
  it('puts the borders in the outer ring and refuses 12 km exactly', () => {
    expect(zoneFor(0, DEFAULT_DELIVERY_ZONES)?.feeVnd).toBe(15_000);
    expect(zoneFor(2.99, DEFAULT_DELIVERY_ZONES)?.feeVnd).toBe(15_000);
    expect(zoneFor(3, DEFAULT_DELIVERY_ZONES)?.feeVnd).toBe(25_000);
    expect(zoneFor(11.99, DEFAULT_DELIVERY_ZONES)?.feeVnd).toBe(40_000);
    expect(zoneFor(12, DEFAULT_DELIVERY_ZONES)).toBeNull();
  });
});

describe('quoteDelivery', () => {
  it('prices the near, middle and far rings', () => {
    expect(quoteDelivery(shop, dragonBridge, DEFAULT_DELIVERY_ZONES)).toMatchObject({
      deliverable: true,
      feeVnd: 15_000,
      distanceKm: 2.8,
    });
    expect(quoteDelivery(shop, lienChieu, DEFAULT_DELIVERY_ZONES).feeVnd).toBe(25_000);
    expect(quoteDelivery(shop, nguHanhSon, DEFAULT_DELIVERY_ZONES).feeVnd).toBe(40_000);
  });

  it('does not deliver to Hoi An, beyond 12 km', () => {
    expect(quoteDelivery(shop, hoiAn, DEFAULT_DELIVERY_ZONES)).toMatchObject({
      deliverable: false,
      feeVnd: null,
      zone: null,
      distanceKm: 24.2,
    });
  });
});

describe('canDeliverBatches', () => {
  const now = new Date('2026-12-21T10:00:00Z');
  const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000);

  it('allows batches that are out or out within 30 minutes', () => {
    expect(canDeliverBatches([at(-20), at(30)], now)).toBe(true);
  });
  it('refuses when any batch is still further away', () => {
    expect(canDeliverBatches([at(10), at(31)], now)).toBe(false);
  });
});
