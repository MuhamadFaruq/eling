FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev || npm ci

COPY tsconfig.json ./
COPY src ./src

RUN chown -R node:node /app
USER node

EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:5001/api/health >/dev/null 2>&1 || exit 1

CMD ["npx", "tsx", "src/index.ts"]
