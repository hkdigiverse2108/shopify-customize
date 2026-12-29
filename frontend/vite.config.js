// Modified for BlockNest Store — Stage 1, owner and customer access.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = { '/api': { target: 'http://127.0.0.1:4000', changeOrigin: false } };

// Mirror the production page check in local dev and preview servers.
function guard(server) {
  server.middlewares.use(async (req,res,next)=>{
    if(!/^\/admin(?:[/?]|$)/i.test(req.url))return next();
    try {
      const check=await fetch(proxy['/api'].target+'/api/admin/access',{
        headers:{cookie:req.headers.cookie||''},redirect:'error'
      });
      if(check.status===204){res.setHeader('Cache-Control','no-store');return next();}
      if(check.status===401)return res.writeHead(302,{Location:'/'}).end();
      res.writeHead(403).end('Owner access required.');
    }catch{res.writeHead(503).end('Account service unavailable.');}
  });
}

export default defineConfig({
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
