const Redis = require('ioredis');
const redis = new Redis('redis://localhost:6379');

async function main() {
    const sessionId = 'cmm8v6s5t00045dxilynf5f0c';
    const keys = await redis.keys(`session:${sessionId}:*`);
    console.log(`Found ${keys.length} keys for session ${sessionId}`);
    if (keys.length > 0) {
        await redis.del(...keys);
        console.log('Keys deleted.');
    }
    await redis.del(`qr:${sessionId}`);
    await redis.del(`lock:session:${sessionId}`);
    console.log('Cleanup complete.');
    process.exit(0);
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
