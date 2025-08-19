# Stage 1: Build the application
FROM node:18 AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Stage 2: Create the production image
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist

# The .env file should be provided at runtime, not copied into the image
# For local development, docker-compose will handle this.

EXPOSE 3000

CMD ["npm", "start"]
