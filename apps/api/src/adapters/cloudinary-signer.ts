import { createHash } from 'node:crypto';
import type { UploadSignature } from '@scorns/shared/catalog';
import { AppError } from '../utils/errors';

export type CloudinaryConfig = { cloudName: string; apiKey: string; apiSecret: string };

/** Product photos all go to one folder, so the account stays easy to browse. */
export const PRODUCT_IMAGE_FOLDER = 'scorns/products';

/**
 * Signs one upload so the browser can send the photo straight to Cloudinary. The signature is a SHA-1
 * of the sorted parameters followed by the API secret; the secret itself is never returned.
 */
export function createCloudinarySigner(config: Partial<CloudinaryConfig>, now = () => Date.now()) {
  return (): UploadSignature => {
    const { cloudName, apiKey, apiSecret } = config;
    if (!cloudName || !apiKey || !apiSecret) {
      throw new AppError('UPLOAD_UNAVAILABLE', 503, 'Image upload is not configured');
    }
    const timestamp = Math.floor(now() / 1000);
    const folder = PRODUCT_IMAGE_FOLDER;
    const signature = createHash('sha1')
      .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
      .digest('hex');
    return { cloudName, apiKey, timestamp, folder, signature };
  };
}
