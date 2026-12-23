import { describe, expect, it } from 'vitest';
import {
  buildZones,
  circleRing,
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

describe('circleRing', () => {
  it('draws a closed outline at the asked distance', () => {
    const centre = { lat: 16.0544, lng: 108.2022 };
    const ring = circleRing(centre, 7, 16);
    expect(ring).toHaveLength(17);
    expect(ring[0]).toEqual(ring[16]);
    for (const [lng, lat] of ring) expect(haversineKm(centre, { lat, lng })).toBeCloseTo(7, 1);
  });
});

describe('buildZones', () => {
  it('turns "up to" lines into rings with no gap', () => {
    expect(
      buildZones([
        { toKm: 4, feeVnd: 10_000 },
        { toKm: 9, feeVnd: 30_000 },
      ]),
    ).toEqual([
      { fromKm: 0, toKm: 4, feeVnd: 10_000 },
      { fromKm: 4, toKm: 9, feeVnd: 30_000 },
    ]);
  });

  it.each([
    [[]],
    [[{ toKm: 0, feeVnd: 1 }]],
    [
      [
        { toKm: 5, feeVnd: 1 },
        { toKm: 5, feeVnd: 2 },
      ],
    ],
    [[{ toKm: 500, feeVnd: 1 }]],
    [[{ toKm: 3, feeVnd: -1 }]],
    [[{ toKm: 3, feeVnd: 10.5 }]],
  ])('refuses %j', (lines) => {
    expect(buildZones(lines)).toBeNull();
  });
});
