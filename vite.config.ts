import path from 'path';
// Import PluginOption to type the plugins array
import { defineConfig, loadEnv, PluginOption } from 'vite';
import react from '@vitejs/plugin-react';

// DO NOT import agoraTokenHandler here

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    
    // Load all env variables with VITE_ prefix for our plugin
    process.env.VITE_AGORA_APP_ID = env.AGORA_APP_ID;
    process.env.VITE_AGORA_APP_CERTIFICATE = env.AGORA_APP_CERTIFICATE;

    // Create a base plugins array
    const plugins: PluginOption[] = [react()];

    // --- THIS IS THE FIX ---
    // Only add the dev server plugin when in 'development' mode
    if (mode === 'development') {
        // We must use require here for dynamic, conditional import in Node
        const agoraTokenHandler = require('./api/agora-token.ts').default;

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

        // Add the plugin to our array
        plugins.push(agoraTokenServerPlugin());
    }
    // --- END OF FIX ---

    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      // Use the conditional plugins array
      plugins: plugins,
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