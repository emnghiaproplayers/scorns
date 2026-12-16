import type { ContentfulStatusCode } from 'hono/utils/http-status';

export class AppError extends Error {
  constructor(
    readonly code: string,
    readonly httpStatus: ContentfulStatusCode,
    message: string = code,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
