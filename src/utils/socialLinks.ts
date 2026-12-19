import type { UserSocialLinks } from '@/types/auth';

export type SocialPlatform = keyof UserSocialLinks;

export const EMPTY_SOCIAL_LINKS: UserSocialLinks = {
  linkedin: '',
  instagram: '',
  facebook: '',
  twitterX: '',
  website: '',
};

const PLATFORM_BASE_URLS: Record<Exclude<SocialPlatform, 'website'>, string> = {
  linkedin: 'https://www.linkedin.com/in/',
  instagram: 'https://www.instagram.com/',
  facebook: 'https://www.facebook.com/',
  twitterX: 'https://x.com/',
};

/**
 * Safely normalizes a social media handle or URL into a clickable HTTP/HTTPS URL.
 * Returns null if the input is empty or uses a dangerous/unsupported scheme.
 */
export function normalizeSocialUrl(platform: SocialPlatform, rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  // Reject explicit non-http schemes such as javascript: or data:
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return null;
  }

  if (platform === 'website') {
    const candidate = `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      return parsed.protocol === 'https:' ? parsed.toString() : null;
    } catch {
      return null;
    }
  }

  const handle = trimmed.replace(/^@+/, '').replace(/^\/+/, '');
  if (!handle) {
    return null;
  }

  if (
    handle.includes('.') &&
    (handle.startsWith('www.') ||
      handle.includes('linkedin.com') ||
      handle.includes('instagram.com') ||
      handle.includes('facebook.com') ||
      handle.includes('twitter.com') ||
      handle.includes('x.com'))
  ) {
    return `https://${handle}`;
  }

  return `${PLATFORM_BASE_URLS[platform]}${encodeURIComponent(handle)}`;
}
