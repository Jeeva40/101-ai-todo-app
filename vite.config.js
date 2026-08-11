import { defineConfig } from 'vitest/config';
import { parseTaskHandler } from './api/parse-task.js';

export default defineConfig({
  plugins: [
    {
      name: 'api-parse-task-plugin',
      configureServer(server) {
        server.middlewares.use('/api/parse-task', async (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end(JSON.stringify({ error: 'Method Not Allowed' }));
            return;
          }

          let bodyStr = '';
          req.on('data', chunk => { bodyStr += chunk; });
          req.on('end', async () => {
            try {
              req.body = JSON.parse(bodyStr);
            } catch (e) {
              req.body = {};
            }

            res.status = (code) => {
              res.statusCode = code;
              return res;
            };
            res.json = (data) => {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
            };

            await parseTaskHandler(req, res);
          });
        });
      }
    }
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.test.js'],
  },
});
