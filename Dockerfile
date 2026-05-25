# Multi-stage build for Galaxy Data Web
FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json ./
RUN npm install --production

# Runner stage
FROM node:20-alpine AS runner

WORKDIR /app

# Copy dependencies
COPY --from=builder /app/node_modules ./node_modules

# Copy application files
COPY package.json ./
COPY server.js ./
COPY *.html ./
COPY css/ ./css/
COPY js/ ./js/
COPY images/ ./images/

ENV PORT=8085
ENV NODE_ENV=production

EXPOSE 8085

CMD ["node", "server.js"]
