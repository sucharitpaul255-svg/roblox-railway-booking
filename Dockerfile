FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json server.mjs domain.mjs bot.mjs register-commands.mjs ./
COPY public ./public
RUN mkdir -p /data && chown node:node /data
USER node
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data
EXPOSE 3000
CMD ["node","server.mjs"]
