FROM node:24-bookworm-slim

WORKDIR /app

# Copy package configuration
COPY package*.json ./

# Install dependencies
RUN npm install --omit=dev --no-audit

# Local text-PDF timetable extraction; no external AI API.
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils tesseract-ocr tesseract-ocr-eng python3 python3-pil python3-numpy fonts-dejavu-core && rm -rf /var/lib/apt/lists/*

# Copy backend files
COPY server.mjs ./
COPY domain.mjs ./
COPY bot.mjs ./
COPY register-commands.mjs ./
COPY register-extra-commands.mjs ./
COPY swift-upgrade.mjs ./
COPY swift-timetable.mjs ./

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
