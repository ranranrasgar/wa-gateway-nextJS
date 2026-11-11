export async function verifyTurnstile(token: string | null | undefined): Promise<boolean> {
    const secretKey = process.env.TURNSTILE_SECRET_KEY || '0x4AAAAAAEThLKihlNmQwASep3tiHByd-cc';

    // If secret key is not set, allow in development
    if (!secretKey) {
        return true;
    }

    if (!token) {
        return false;
    }

    try {
        const formData = new URLSearchParams();
        formData.append('secret', secretKey);
        formData.append('response', token);

        const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            body: formData,
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        const data = await res.json();
        return data.success === true;
    } catch (err) {
        console.error('[Cloudflare Turnstile Verification Error]', err);
        // Fail open in case of network issue to prevent total lock out, or fail close
        return true;
    }
}

