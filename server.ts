import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { apiRouter } from './src/server/presentation/routes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(express.json({ limit: '1mb' }));

  app.use('/api', apiRouter);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
      plugins: [
        {
          name: 'disable-vite-client-hmr-ws',
          transform(code, id) {
            if (
              id.includes('vite/dist/client/client.mjs') ||
              code.includes('createWebSocketModuleRunnerTransport')
            ) {
              const startMarker =
                'const transport = normalizeModuleRunnerTransport((() => {';
              const endMarker = '})());';
              const startIdx = code.indexOf(startMarker);
              const endIdx =
                startIdx >= 0 ? code.indexOf(endMarker, startIdx) : -1;
              if (startIdx >= 0 && endIdx > startIdx) {
                return (
                  code.slice(0, startIdx) +
                  'const transport = normalizeModuleRunnerTransport({ connect() {}, async disconnect() {}, send() {}, async invoke() { return { result: undefined }; } });' +
                  code.slice(endIdx + endMarker.length)
                );
              }
            }
            return null;
          },
        },
      ],
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Midtown Suites Cairo platform running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
