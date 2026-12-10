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

# Cloud Run port
EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
