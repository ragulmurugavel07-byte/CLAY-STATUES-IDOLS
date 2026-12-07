from concurrent.futures import ThreadPoolExecutor
from html import unescape
import ipaddress
import re
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen


def _is_blocked_host(hostname: str) -> bool:
    lower = (hostname or '').lower().strip('[]')
    if not lower or lower == 'localhost' or lower.endswith('.local'):
        return True
    try:
        ip = ipaddress.ip_address(lower)
        if ip.is_loopback or ip.is_private or ip.is_link_local or ip.is_reserved or ip.is_unspecified:
            return True
    except ValueError:
        pass
    return False


def _extract_meta_image(html: str, base_url: str) -> str | None:
    patterns = [
        r'<meta[^>]+property=["\']og:image(?::secure_url)?["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image(?::secure_url)?["\']',
        r'<meta[^>]+name=["\']twitter:image(?::src)?["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']twitter:image(?::src)?["\']',
    ]
    for pattern in patterns:
        match = re.search(pattern, html, re.IGNORECASE)
        if match and match.group(1):
            candidate = unescape(match.group(1).strip())
            resolved = urljoin(base_url, candidate)
            if urlparse(resolved).scheme in ('http', 'https'):
                return resolved
    return None


def resolve_image_url(raw_url) -> str:
    trimmed = str(raw_url if raw_url is not None else '').strip()
    if not trimmed:
        return ''
    if trimmed.startswith('/uploads/') or trimmed.startswith('data:image/'):
        return trimmed

    try:
        parsed = urlparse(trimmed)
    except ValueError:
        return trimmed

    if parsed.scheme not in ('http', 'https') or not parsed.netloc or _is_blocked_host(parsed.hostname or ''):
        return trimmed

    drive_match = re.search(r'drive\.google\.com/file/d/([^/]+)', trimmed, re.IGNORECASE) or re.search(
        r'drive\.google\.com/open\?id=([^&]+)', trimmed, re.IGNORECASE
    )
    if drive_match and drive_match.group(1):
        return f'https://drive.google.com/uc?export=view&id={drive_match.group(1)}'

    try:
        req = Request(
            trimmed,
            headers={
                'User-Agent': 'Mozilla/5.0 (compatible; ClayIdolsImageResolver/1.0)',
                'Accept': 'image/*,text/html;q=0.9,*/*;q=0.8',
            },
        )
        with urlopen(req, timeout=5) as res:
            ct = (res.headers.get('Content-Type') or '').lower()
            final_url = res.geturl() or trimmed
            if ct.startswith('image/'):
                return final_url
            if 'text/html' in ct:
                body = res.read(262144).decode('utf-8', errors='ignore')
                extracted = _extract_meta_image(body, final_url)
                if extracted:
                    return extracted
    except Exception:
        pass

    return trimmed


def resolve_image_urls(urls) -> list[str]:
    if not isinstance(urls, list):
        return []
    cleaned = [u for u in urls if str(u if u is not None else '').strip()]
    if not cleaned:
        return []
    with ThreadPoolExecutor(max_workers=min(4, len(cleaned))) as pool:
        resolved = list(pool.map(resolve_image_url, cleaned))
    return [u for u in resolved if u]
