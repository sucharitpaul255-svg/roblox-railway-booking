
FROM node:24-bookworm-slim

WORKDIR /app

# Copy package configuration
COPY package*.json ./

# Install dependencies
RUN npm install --omit=dev --no-audit

# Copy backend files
COPY server.mjs ./
COPY domain.mjs ./
COPY bot.mjs ./
COPY register-commands.mjs ./
COPY register-extra-commands.mjs ./
COPY swift-upgrade.mjs ./

# Copy website files
COPY public ./public

# Prepare persistent data directory
RUN mkdir -p /data && chown -R node:node /data

# Run as non-root user
USER node

ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/data

EXPOSE 3000

CMD ["node", "server.mjs"]
