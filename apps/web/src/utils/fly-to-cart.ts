import { photoUrl } from '@/utils/image';

/** The header's cart link carries this attribute, so anything can fly to it. */
export const CART_TARGET = 'data-cart-target';

/**
 * A small copy of the product travels from the pressed button to the cart. Purely decoration: it is
 * hidden from screen readers and skipped when the visitor asks for reduced motion.
 */
export function flyToCart(from: Element, imageUrl: string | null | undefined) {
  const target = document.querySelector(`[${CART_TARGET}]`);
  if (!target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const size = 72;
  const start = from.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const dot = document.createElement(imageUrl ? 'img' : 'span');
  if (imageUrl) (dot as HTMLImageElement).src = photoUrl(imageUrl, 160);
  dot.setAttribute('aria-hidden', 'true');
  dot.className =
    'pointer-events-none fixed z-50 rounded-full border-2 border-card bg-primary object-cover shadow-soft';
  dot.style.width = dot.style.height = `${size}px`;
  dot.style.left = `${start.left + start.width / 2 - size / 2}px`;
  dot.style.top = `${start.top + start.height / 2 - size / 2}px`;
  document.body.append(dot);

  const x = end.left + end.width / 2 - (start.left + start.width / 2);
  const y = end.top + end.height / 2 - (start.top + start.height / 2);
  // Up first, then across: an arc reads as "thrown into the bag".
  const flight = dot.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${x * 0.45}px, ${y * 0.45 - 70}px) scale(0.85)`, opacity: 1 },
      { transform: `translate(${x}px, ${y}px) scale(0.2)`, opacity: 0.4 },
    ],
    { duration: 850, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  );
  flight.onfinish = flight.oncancel = () => dot.remove();
}
