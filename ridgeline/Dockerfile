FROM node:24-alpine
WORKDIR /opt/ridgeline
ENV NODE_ENV=production
COPY --chown=node:node app/ ./
# What is new, for the loading screen.
COPY --chown=node:node CHANGELOG.md ./
# Starts as root to open /data, then runs as node. See times.cjs.
EXPOSE 3000
CMD ["node","server.cjs"]
