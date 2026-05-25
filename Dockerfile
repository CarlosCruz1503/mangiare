FROM node:20-slim

# Build tools required by better-sqlite3 (native C++ module)
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Root deps
COPY package*.json ./
RUN npm ci

# Copy full source (frontend/package.json included — npm run build handles its install)
COPY . .

# Build Vite + Tailwind frontend → public/
RUN npm run build

ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "server.js"]
