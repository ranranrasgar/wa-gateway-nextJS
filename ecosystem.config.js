module.exports = {
    apps: [
        {
            name: 'wa-api',
            cwd: './apps/api-gateway',
            script: 'npm',
            args: 'run start -- -p 8100',
            env_file: '../../.env',
            env: {
                NODE_ENV: 'production',
                PORT: 8100
            }
        },
        {
            name: 'wa-session',
            cwd: './apps/session-service',
            script: 'npm',
            args: 'start',
            env_file: '../../.env',
            env: {
                NODE_ENV: 'production'
            }
        },
        {
            name: 'wa-scheduler',
            cwd: './apps/scheduler',
            script: 'npm',
            args: 'start',
            env_file: '../../.env',
            env: {
                NODE_ENV: 'production'
            }
        },
        {
            name: 'wa-webhook',
            cwd: './apps/webhook-service',
            script: 'npm',
            args: 'start',
            env_file: '../../.env',
            env: {
                NODE_ENV: 'production'
            }
        }
    ]
};
