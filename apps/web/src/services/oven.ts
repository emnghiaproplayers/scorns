import { type OvenBoard, ovenBoardSchema } from '@scorns/shared/bakes';

/** The live board, asked from the browser. Never cached: the numbers change as people hold. */
export async function fetchOvenBoard(): Promise<OvenBoard> {
  const response = await fetch('/api/oven', { cache: 'no-store' });
  if (!response.ok) throw new Error(`/oven answered ${response.status}`);
  return ovenBoardSchema.parse(await response.json());
}
