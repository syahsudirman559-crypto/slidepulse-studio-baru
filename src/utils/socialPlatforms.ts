import type {PlatformRegion, SocialPlatform} from '../types/studio';

export function sanitizeHttpsUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getPlatformRegion(platform: SocialPlatform): PlatformRegion {
  return platform.region ?? 'Global';
}

export function getPlatformUploadUrl(platform: SocialPlatform, defaultsMap?: Map<string, SocialPlatform>): string | null {
  const own = sanitizeHttpsUrl(platform.uploadUrl);
  if (own) return own;
  const fallback = defaultsMap?.get(platform.id);
  return sanitizeHttpsUrl(fallback?.uploadUrl);
}

export function getPlatformLiveUrl(platform: SocialPlatform, defaultsMap?: Map<string, SocialPlatform>): string | null {
  const own = sanitizeHttpsUrl(platform.liveUrl);
  if (own) return own;
  const fallback = defaultsMap?.get(platform.id);
  return sanitizeHttpsUrl(fallback?.liveUrl);
}

export function buildWebShareUrl(
  platformId: string,
  text: string,
  shareUrl?: string,
): string | null {
  const safeText = encodeURIComponent(text.trim());
  const validUrl = sanitizeHttpsUrl(shareUrl);
  const safeUrl = validUrl ? encodeURIComponent(validUrl) : '';

  switch (platformId) {
    case 'x-twitter':
      return `https://x.com/intent/post?text=${safeText}${safeUrl ? `&url=${safeUrl}` : ''}`;
    case 'threads':
      return `https://www.threads.net/intent/post?text=${safeText}${safeUrl ? `&url=${safeUrl}` : ''}`;
    case 'fb-reels':
      return validUrl
        ? `https://www.facebook.com/sharer/sharer.php?u=${safeUrl}&quote=${safeText}`
        : `https://www.facebook.com/`;
    case 'whatsapp':
      return `https://api.whatsapp.com/send?text=${encodeURIComponent(
        validUrl ? `${text.trim()}\n${validUrl}` : text.trim(),
      )}`;
    case 'telegram':
      return validUrl
        ? `https://t.me/share/url?url=${safeUrl}&text=${safeText}`
        : `https://t.me/share/url?text=${safeText}`;
    case 'linkedin':
      return validUrl
        ? `https://www.linkedin.com/sharing/share-offsite/?url=${safeUrl}`
        : 'https://www.linkedin.com/feed/';
    case 'reddit':
      return `https://www.reddit.com/submit?title=${safeText}${safeUrl ? `&url=${safeUrl}` : ''}`;
    case 'bluesky':
      return `https://bsky.app/intent/compose?text=${encodeURIComponent(
        validUrl ? `${text.trim()} ${validUrl}` : text.trim(),
      )}`;
    case 'tumblr':
      return `https://www.tumblr.com/widgets/share/tool?posttype=link&caption=${safeText}${safeUrl ? `&canonicalUrl=${safeUrl}&content=${safeUrl}` : ''}`;
    case 'pinterest':
      return validUrl
        ? `https://www.pinterest.com/pin/create/button/?url=${safeUrl}&description=${safeText}`
        : 'https://www.pinterest.com/pin-creation-tool/';
    default:
      return null;
  }
}

export function mergeGlobalPlatforms(
  saved: SocialPlatform[],
  defaults: SocialPlatform[],
): SocialPlatform[] {
  const defaultMap = new Map(defaults.map((p) => [p.id, p]));
  const seen = new Set<string>();

  const enriched = saved.map((item) => {
    seen.add(item.id);
    const def = defaultMap.get(item.id);
    if (!def) return item;
    return {
      ...def,
      ...item,
      region: item.region ?? def.region,
      uploadUrl: item.uploadUrl ?? def.uploadUrl,
      liveUrl: item.liveUrl ?? def.liveUrl,
      supportsLive: item.supportsLive ?? def.supportsLive,
      liveEnabled: item.liveEnabled ?? def.liveEnabled,
    };
  });

  const missing = defaults.filter((d) => !seen.has(d.id));
  return [...enriched, ...missing];
}

export async function shareViaDevice(payload: {
  title: string;
  text: string;
  url?: string;
  file?: File | null;
}): Promise<'shared' | 'unsupported' | 'cancelled'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }

  const validUrl = sanitizeHttpsUrl(payload.url);
  const shareData: ShareData = {
    title: payload.title,
    text: payload.text,
    ...(validUrl ? {url: validUrl} : {}),
  };

  try {
    if (
      payload.file &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({files: [payload.file]})
    ) {
      await navigator.share({...shareData, files: [payload.file]});
      return 'shared';
    }
    await navigator.share(shareData);
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}
