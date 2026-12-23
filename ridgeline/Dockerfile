FROM node:24-alpine
WORKDIR /opt/ridgeline
ENV NODE_ENV=production
COPY --chown=node:node app/ ./
USER node
EXPOSE 3000
CMD ["node","server.cjs"]
