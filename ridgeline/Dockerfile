FROM node:24-alpine
WORKDIR /opt/ridgeline
ENV NODE_ENV=production
COPY --chown=node:node app/ ./
# Starts as root to open /data, then runs as node. See times.cjs.
EXPOSE 3000
CMD ["node","server.cjs"]
