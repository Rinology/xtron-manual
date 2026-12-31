import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

function localFeedbackApiPlugin(env) {
  return {
    name: 'local-feedback-api',
    configureServer(server) {
      server.middlewares.use('/api/feedback', async (req, res) => {
        const envKeys = [
          'FEEDBACK_APPS_SCRIPT_URL',
          'FEEDBACK_WEBHOOK_SECRET',
          'GOOGLE_CHAT_WEBHOOK_URL',
          'FEEDBACK_SHEET_URL',
        ];
        for (const key of envKeys) {
          if (!process.env[key] && env[key]) {
            process.env[key] = env[key];
          }
        }

        const chunks = [];
        for await (const chunk of req) {
          chunks.push(chunk);
        }
        const rawBody = Buffer.concat(chunks).toString('utf8');
        try {
          req.body = rawBody ? JSON.parse(rawBody) : {};
        } catch {
          req.body = rawBody;
        }

        const vercelRes = {
          statusCode: 200,
          setHeader: (k, v) => res.setHeader(k, v),
          status(code) {
            this.statusCode = code;
            res.statusCode = code;
            return this;
          },
          json(obj) {
            res.setHeader('Content-Type', 'application/json; charset=UTF-8');
            res.end(JSON.stringify(obj));
            return this;
          },
        };

        try {
          const { default: handler } = await import('./api/feedback.js');
          await handler(req, vercelRes);
        } catch (err) {
          vercelRes.status(500).json({ ok: false, error: '로컬 의견함 API 실행 오류가 발생했습니다.' });
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    define: {
      '__VERCEL_ENV__': JSON.stringify(process.env.VERCEL_ENV || ''),
      '__GIT_BRANCH__': JSON.stringify(process.env.VERCEL_GIT_COMMIT_REF || ''),
    },
    plugins: [
      react(),
      localFeedbackApiPlugin(env),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: false, // 단순히 캐싱 목적이므로 앱 설치 관련 매니페스트는 비활성화
        devOptions: {
          enabled: false, // 로컬 개발 환경에서는 MD 파일 실시간 반영을 위해 캐싱 끄기
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB
          // 기본 캐싱 설정만 사용 (네이티브 브라우저 캐시 활용)
          runtimeCaching: [
            {
              urlPattern: /\.pdf$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'pdf-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ]
        }
      })
    ],
    base: '/',
  };
})
