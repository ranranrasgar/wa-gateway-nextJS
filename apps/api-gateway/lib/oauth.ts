export function getOAuthBaseUrl(request: Request): string {
    const url = new URL(request.url);

    // 1. Prioritize explicit APP_URL from env if set
    if (process.env.APP_URL) {
        return process.env.APP_URL.replace(/\/$/, '');
    }

    // 2. Check X-Forwarded-Host & X-Forwarded-Proto from Nginx / Reverse Proxy
    const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
    const forwardedProto = request.headers.get('x-forwarded-proto') || (forwardedHost?.includes('localhost') ? 'http' : 'https');

    if (forwardedHost) {
        return `${forwardedProto}://${forwardedHost}`;
    }

    return url.origin;
}

