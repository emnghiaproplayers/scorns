import { type Clock, now } from '@scorns/domain/clock';
import { orderCodeIn, type PaymentProvider } from '../adapters/sepay-provider';
import type { PaymentRepository, Settlement } from '../repositories/payment-repository';
import { AppError } from '../utils/errors';

export type PaymentWebhook = (headers: Headers, rawBody: string) => Promise<Settlement>;

/** Handles one delivery from the payment provider. `onPaid` runs only after the database committed. */
export function createPaymentWebhook(
  provider: PaymentProvider,
  repository: PaymentRepository,
  onPaid: (orderId: string) => void,
  clock: Clock = now,
): PaymentWebhook {
  return async (headers, rawBody) => {
    const at = clock();
    if (!provider.verify(headers, rawBody, at)) {
      throw new AppError('UNAUTHENTICATED', 401, 'The signature is not valid');
    }
    const payment = provider.parse(rawBody);
    if (!payment) throw new AppError('INVALID_INPUT', 400, 'The body is not a transaction');

    const { outcome, orderId } = await repository.settle({
      provider: provider.name,
      externalId: payment.externalId,
      payload: JSON.parse(rawBody),
      orderCode: payment.incoming ? orderCodeIn(payment.content) : null,
      amountVnd: payment.amountVnd,
      now: at,
    });
    if (outcome === 'paid' && orderId) onPaid(orderId);
    return outcome;
  };
}
