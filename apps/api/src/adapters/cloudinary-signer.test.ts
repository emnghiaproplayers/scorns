import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createCloudinarySigner } from './cloudinary-signer';

const config = { cloudName: 'demo', apiKey: 'key-123', apiSecret: 'secret-xyz' };

describe('createCloudinarySigner', () => {
  it('signs the folder and the time, and never returns the secret', () => {
    const sign = createCloudinarySigner(config, () => 1_700_000_000_000);
    const result = sign();
    const expected = createHash('sha1')
      .update('folder=scorns/products&timestamp=1700000000secret-xyz')
      .digest('hex');
    expect(result).toEqual({
      cloudName: 'demo',
      apiKey: 'key-123',
      timestamp: 1_700_000_000,
      folder: 'scorns/products',
      signature: expected,
    });
    expect(JSON.stringify(result)).not.toContain('secret-xyz');
  });

  it('refuses when Cloudinary is not configured', () => {
    expect(() => createCloudinarySigner({ cloudName: 'demo' })()).toThrow('not configured');
  });
});
