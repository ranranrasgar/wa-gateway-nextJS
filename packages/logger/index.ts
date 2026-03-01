import pino from 'pino';

const transport = pino.transport({
  targets: [
    {
      target: 'pino-pretty',
      options: { destination: 1 }, // monitor
      level: process.env.LOG_LEVEL || 'info',
    },
    {
      target: 'pino/file',
      options: { destination: './logs/app.log', mkdir: true },
      level: 'error',
    },
  ],
});

export const logger = pino(
  {
    level: process.env.LOG_LEVEL || 'info',
    base: {
      env: process.env.NODE_ENV,
      node_id: process.env.NODE_ID || 'master',
    },
  },
  transport
);

export default logger;
