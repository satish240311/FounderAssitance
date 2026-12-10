# Stage 1: Build React application
FROM node:22-bookworm-slim AS builder

WORKDIR /app

# Copy project source
COPY . .

# Install dependencies
RUN npm ci

# Build the web application
RUN npm run build -w apps/web

# Stage 2: Serve application
FROM nginx:1.27-alpine

# Configure Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy production build
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

# Write /firebase-config.js from FIREBASE_* env vars at container start (set them on the Cloud Run service).
COPY docker/firebase-config.sh /docker-entrypoint.d/40-firebase-config.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-firebase-config.sh \
 && chmod +x /docker-entrypoint.d/40-firebase-config.sh

# Cloud Run port
EXPOSE 8080

# Keep the base image's entrypoint: it runs /docker-entrypoint.d/*.sh before nginx.
CMD ["nginx", "-g", "daemon off;"]
