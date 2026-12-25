// Uniform auto-update check — see updates/UPDATES_SPEC.md.
// Fetches the latest GitHub Release for this repo and compares semver.
export const GITHUB_REPO = 'marcusdhaynes/Seneternal';
export const CURRENT_VERSION = '0.1.0';
export function isNativeApp(): boolean {
  // Web apps never show update prompts; native shells only (Tauri/Capacitor).
  if (typeof window === 'undefined') return false;
  const w = window as any;
  return '__TAURI_INTERNALS__' in w || '__TAURI__' in w || w.Capacitor?.isNativePlatform?.() === true;
}

export const LATEST_RELEASE_URL =
  `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
// Dismissal is persisted PER VERSION: localStorage key
// `updates:dismissed:<version>` — that version's ribbon never reappears.
const dismissedKey = (version: string) => `updates:dismissed:${version}`;

export interface ReleaseInfo {
  version: string;
  tag: string;
  notes: string;
  url: string;
  downloadUrl: string | null;
}

export function parseSemver(v: string): number[] {
  // Preview/factory/container release tags are not versions of this native app.
  const parts = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/i.exec(v);
  return parts ? parts.slice(1).map(Number).filter(Number.isSafeInteger) : [];
}

export function isNewer(candidate: string, current: string): boolean {
  const a = parseSemver(candidate);
  const b = parseSemver(current);
  if (a.length !== 3 || b.length !== 3) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

type NativePlatform = 'android' | 'ios' | 'windows' | 'macos' | 'linux';

function nativePlatform(): NativePlatform | null {
  if (!isNativeApp()) return null;
  const w = window as any;
  const cap = w.Capacitor?.getPlatform?.();
  if (cap === 'android' || cap === 'ios') return cap;
  const ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '';
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Windows/i.test(ua)) return 'windows';
  if (/Macintosh|Mac OS/i.test(ua)) return 'macos';
  if (/Linux|X11/i.test(ua)) return 'linux';
  return null;
}

export async function getInstalledVersion(): Promise<string> {
  if (!isNativeApp()) return CURRENT_VERSION;
  try {
    // Tauri exposes its actual package version via the core app permission.
    // Keep the build-stamped version when an older host has no bridge.
    const w = window as any;
    const actual = await w.__TAURI_INTERNALS__?.invoke?.('plugin:app|version');
    if (typeof actual === 'string' && parseSemver(actual).length === 3)
      return isNewer(CURRENT_VERSION, actual) ? CURRENT_VERSION : actual;
  } catch { /* stamped native build is the fallback */ }
  return CURRENT_VERSION;
}

const platformAsset: Record<NativePlatform, RegExp> = {
  android: /\.apk$/i,
  ios: /\.ipa$/i,
  windows: /\.(?:msi|exe)$/i,
  macos: /\.dmg$/i,
  linux: /\.(?:appimage|deb|rpm)$/i,
};

function compatibleRelease(data: any, platform: NativePlatform): ReleaseInfo | null {
  const tag = String(data?.tag_name || '');
  if (parseSemver(tag).length !== 3 || data?.draft || data?.prerelease) return null;
  // An Android-only release is not a desktop update, even if its version
  // is higher. Never surface incompatible assets or a generic release page.
  const assets: any[] = Array.isArray(data?.assets) ? data.assets : [];
  const asset = assets.find(a => {
    const name = String(a?.name || '');
    const url = String(a?.browser_download_url || '');
    return platformAsset[platform].test(name) &&
      !/(?:unsigned|preview|debug|sur[-_])/i.test(name) &&
      url.startsWith(`https://github.com/${GITHUB_REPO}/releases/download/${tag}/`);
  });
  if (!asset) return null;
  return {
    version: tag.replace(/^v/i, ''),
    tag,
    notes: String(data?.body || ''),
    url: String(data?.html_url || ''),
    downloadUrl: asset.browser_download_url,
  };
}

export async function checkForUpdate(): Promise<ReleaseInfo | null> {
  const platform = nativePlatform();
  if (!platform) return null;
  const current = await getInstalledVersion();
  const res = await fetch(LATEST_RELEASE_URL, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const latest = compatibleRelease(await res.json(), platform);
  if (latest) return isNewer(latest.version, current) ? latest : null;
  // A newer release for a different OS must not hide a valid older release
  // for this OS. One bounded page only; let normal HTTP caching/ETags apply.
  const list = await fetch(LATEST_RELEASE_URL.replace(/\/latest$/, '?per_page=20'), {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'default',
  });
  if (!list.ok) return null;
  const data: unknown = await list.json();
  if (!Array.isArray(data)) return null;
  let best: ReleaseInfo | null = null;
  for (const item of data.slice(0,20)) {
    const candidate = compatibleRelease(item, platform);
    if (candidate && isNewer(candidate.version, current) &&
      (!best || isNewer(candidate.version, best.version))) best = candidate;
  }
  return best;
}

// Dismissal is permanent for a given version (spec 1.0).
export function isDismissed(version: string): boolean {
  try { return localStorage.getItem(dismissedKey(version)) !== null; } catch { return false; }
}
export function dismissVersion(version: string): void {
  try { localStorage.setItem(dismissedKey(version), '1'); } catch { /* ignore */ }
}

export function applyUpdate(info: ReleaseInfo): void {
  if (!isNativeApp()) return;
  // Web: open the release asset/page, then refresh to pick up the new
  // deployed version. Native (Tauri/APK) builds hand the download URL to
  // the platform installer; Android still requires the user's install tap.
  if (info.downloadUrl) window.open(info.downloadUrl, '_blank', 'noopener');
}
