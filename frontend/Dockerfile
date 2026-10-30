FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY server.js ./
COPY index.html main.js favicon.svg ./
COPY framework ./framework
COPY src ./src
COPY styles ./styles

ENV NODE_ENV=production
EXPOSE 3000

USER node

CMD ["node", "server.js"]
