/** Days a published plate stays public before it is removed automatically. */
export const PUBLIC_RESULT_DAYS = Math.max(1, Number(process.env.NEXT_PUBLIC_RESULT_DAYS) || 90);

/** Optional Facebook app id. With one, Meta's documented Share Dialog is used. */
export const FB_APP_ID = process.env.NEXT_PUBLIC_FB_APP_ID || "";

/** Address that opens Facebook's share window for a public plate URL. */
export function facebookShareUrl(url: string): string {
  const u = encodeURIComponent(url);
  return FB_APP_ID
    ? `https://www.facebook.com/dialog/share?app_id=${encodeURIComponent(FB_APP_ID)}&display=popup&href=${u}&redirect_uri=${u}`
    : `https://www.facebook.com/sharer/sharer.php?u=${u}`;
}

export const MAX_PUBLISH_DISHES = 400;
export const MAX_NAME_LENGTH = 40;
