FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY docs ./docs

ENV NODE_ENV=production
ENV PORT=4000
ENV USE_IN_MEMORY_DB=false

EXPOSE 4000

CMD ["node", "src/index.js"]
