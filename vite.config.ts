import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {execFileSync} from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {defineConfig} from 'vite';

const rootDir = import.meta.dirname;
const mediapipePoseShim = path.resolve(rootDir, 'src/shims/mediapipe-pose.ts');

function ensureLocalHttpsCert(): {key: Buffer; cert: Buffer} | undefined {
  if (
    process.env.DISABLE_HTTPS === 'true' ||
    process.env.DISABLE_HMR === 'true' ||
    Boolean(process.env.APP_URL) ||
    Boolean(process.env.K_SERVICE)
  ) {
    return undefined;
  }

  const certDir = path.resolve(rootDir, '.cert');
  const keyPath = path.join(certDir, 'key.pem');
  const certPath = path.join(certDir, 'cert.pem');
  const sanPath = path.join(certDir, 'san.txt');

  const lanIps = new Set<string>();
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        lanIps.add(addr.address);
      }
    }
  }

  const sanValue = [
    'DNS:localhost',
    'IP:127.0.0.1',
    ...[...lanIps].sort().map((ip) => `IP:${ip}`),
  ].join(',');

  const maxAgeMs = 300 * 24 * 60 * 60 * 1000;
  const hasValidCachedCert =
    fs.existsSync(keyPath) &&
    fs.existsSync(certPath) &&
    fs.existsSync(sanPath) &&
    fs.readFileSync(sanPath, 'utf8').trim() === sanValue &&
    Date.now() - fs.statSync(certPath).mtimeMs < maxAgeMs;

  if (!hasValidCachedCert) {
    try {
      fs.mkdirSync(certDir, {recursive: true});
      execFileSync(
        'openssl',
        [
          'req',
          '-x509',
          '-newkey',
          'rsa:2048',
          '-nodes',
          '-keyout',
          keyPath,
          '-out',
          certPath,
          '-days',
          '365',
          '-subj',
          '/CN=localhost',
          '-addext',
          `subjectAltName=${sanValue}`,
          '-addext',
          'basicConstraints=CA:FALSE',
          '-addext',
          'keyUsage=digitalSignature,keyEncipherment',
          '-addext',
          'extendedKeyUsage=serverAuth',
        ],
        {stdio: 'pipe'},
      );
      fs.writeFileSync(sanPath, `${sanValue}\n`, 'utf8');
    } catch (err) {
      console.warn(
        '[vite] 自动生成本地 HTTPS 证书失败，将回退到 HTTP（局域网设备将无法开启摄像头）：',
        err instanceof Error ? err.message : err,
      );
      return undefined;
    }
  }

  return {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
  };
}

export default defineConfig(({command}) => {
  const httpsConfig = command === 'serve' ? ensureLocalHttpsCert() : undefined;

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Workaround for Node.js v22.21 bug where Http2SecureServer (used by Vite 8 HTTPS
      // with allowHTTP1: true) lacks `shouldUpgradeCallback`, crashing on WS upgrades.
      {
        name: 'fix-node22-http2-upgrade',
        configureServer(server) {
          const httpServer = server.httpServer as
            | (NonNullable<typeof server.httpServer> & {
                shouldUpgradeCallback?: () => boolean;
              })
            | null;
          if (httpServer && typeof httpServer.shouldUpgradeCallback !== 'function') {
            httpServer.shouldUpgradeCallback = function () {
              return this.listenerCount('upgrade') > 0;
            };
          }
        },
        configurePreviewServer(server) {
          const httpServer = server.httpServer as
            | (NonNullable<typeof server.httpServer> & {
                shouldUpgradeCallback?: () => boolean;
              })
            | null;
          if (httpServer && typeof httpServer.shouldUpgradeCallback !== 'function') {
            httpServer.shouldUpgradeCallback = function () {
              return this.listenerCount('upgrade') > 0;
            };
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
      rolldownOptions: {
        resolve: {
          alias: {
            '@mediapipe/pose': mediapipePoseShim,
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
        '@mediapipe/pose': mediapipePoseShim,
      },
    },
    server: {
      https: httpsConfig,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      host: '0.0.0.0',
      https: httpsConfig,
    },
  };
});
