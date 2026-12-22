export const MOBILE_TAP_MOVEMENT_THRESHOLD = 10;
const MOBILE_TAP_MAX_DURATION_MS = 500;
const MOBILE_DOUBLE_TAP_DELAY_MS = 350;

export interface MobileProductTap {
  productId: string;
  timestamp: number;
}

export function isIntentionalMobileTap(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  durationMs: number,
): boolean {
  const movement = Math.hypot(endX - startX, endY - startY);
  return movement <= MOBILE_TAP_MOVEMENT_THRESHOLD
    && durationMs >= 0
    && durationMs <= MOBILE_TAP_MAX_DURATION_MS;
}

export function registerMobileProductTap(
  previousTap: MobileProductTap | null,
  productId: string,
  timestamp: number,
): { shouldAdd: boolean; nextTap: MobileProductTap | null } {
  if (
    previousTap?.productId === productId
    && timestamp >= previousTap.timestamp
    && timestamp - previousTap.timestamp <= MOBILE_DOUBLE_TAP_DELAY_MS
  ) {
    return { shouldAdd: true, nextTap: null };
  }

  return { shouldAdd: false, nextTap: { productId, timestamp } };
}