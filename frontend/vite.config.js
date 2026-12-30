// Modified for BlockNest Store — Stage 1, owner and customer access.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = { '/api': { target: 'http://127.0.0.1:4000', changeOrigin: false } };

// Old builder bookmarks lead back to the editor. Each storefront owns its /admin route.
function guard(server) {
  server.middlewares.use((req,res,next)=>{
    if(/^\/admin(?:[/?]|$)/i.test(req.url))return res.writeHead(302,{Location:'/'}).end();
    next();
  });
}

export default defineConfig({
  optimizeDeps: { include: ["@babel/parser"] },
  plugins: [react(), {name:'owner-gate',configureServer:guard,configurePreviewServer:guard}],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const group = id.match(/\/markup\/sections\/([^/]+)\.json$/)?.[1];
          if (!group) return;
          if (['navigation', 'footer'].includes(group)) return 'sections-navigation';
          if (['team', 'features', 'pricing-table', 'services'].includes(group)) return 'sections-business';
          return 'sections-content';
        }
      }
    }
  },
  server: { proxy },
  preview: { proxy }
});
