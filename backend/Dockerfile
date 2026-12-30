FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && mkdir -p /app/uploads && chown node:node /app/uploads
COPY server.js ./
COPY src/ ./src/
COPY admin/ ./admin/
ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["node", "server.js"]
