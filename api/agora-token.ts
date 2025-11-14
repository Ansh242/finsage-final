import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// FIX: Add the .ts extension to the import path
import agoraTokenHandler from './api/agora-token.ts';

// Vite plugin to run our serverless function in development
const agoraTokenServerPlugin = () => ({
    name: 'agora-token-server',
    configureServer(server) {
        // Intercept any request to /api/agora-token
        server.middlewares.use('/api/agora-token', (req, res, next) => {
            try {
                // Pass the request to our handler
                agoraTokenHandler(req, res);
            } catch (error) {
                console.error("Token server error:", error);
                res.statusCode = 500;
                res.end("Internal Server Error");
            }
        });
    }
});

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    
    // Load all env variables with VITE_ prefix for our plugin
    process.env.VITE_AGORA_APP_ID = env.AGORA_APP_ID;
    process.env.VITE_AGORA_APP_CERTIFICATE = env.AGORA_APP_CERTIFICATE;

    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      // Add our custom plugin AND the react plugin
      plugins: [react(), agoraTokenServerPlugin()],
      define: {
        // Client-side env variables (NEVER include the certificate here)
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.AGORA_APP_ID': JSON.stringify(env.AGORA_APP_ID)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});