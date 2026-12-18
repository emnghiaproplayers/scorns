// Sends a signed fake SePay delivery to the local API, to try payments without SePay or the internet.
//   pnpm webhook:simulate <order code> <amount in VND> [transaction id]
// Sending the same transaction id twice shows that the second delivery changes nothing.
import { signSepayBody, transferNote } from '../src/adapters/sepay-provider';

const secret = process.env.SEPAY_WEBHOOK_SECRET;
if (!secret) throw new Error('Set SEPAY_WEBHOOK_SECRET in .env first');

const [code, amount, id] = process.argv.slice(2);
if (!code || !Number.isInteger(Number(amount))) {
  throw new Error('Usage: pnpm webhook:simulate <order code> <amount> [transaction id]');
}

const target = process.env.WEBHOOK_TARGET ?? 'http://localhost:4000/webhooks/sepay';
const body = JSON.stringify({
  id: Number(id ?? Math.floor(Date.now() / 1000)),
  gateway: 'MBBank',
  content: `${transferNote(code)} chuyen tien`,
  transferType: 'in',
  transferAmount: Number(amount),
});
const timestamp = Math.floor(Date.now() / 1000);

const response = await fetch(target, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    'x-sepay-timestamp': String(timestamp),
    'x-sepay-signature': signSepayBody(secret, timestamp, body),
  },
  body,
});
console.log(response.status, await response.text());
