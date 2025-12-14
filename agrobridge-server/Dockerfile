# Stage 1: Build the frontend
FROM node:18-alpine AS frontend-builder
WORKDIR /app/frontend
COPY ["../Frontend App v.2.0/package.json", "../Frontend App v.2.0/package-lock.json", "./"]
RUN npm install
COPY ../Frontend App v.2.0/ ./
RUN npm run build

# Stage 2: Build the backend
FROM node:18-alpine AS backend-builder
WORKDIR /app/backend
COPY ["package.json", "package-lock.json", "./"]
RUN npm install --production
COPY . .
# Generate Prisma client
COPY prisma ./prisma/
RUN npx prisma generate
# Transpile TypeScript to JavaScript
RUN npm run build

# Stage 3: Final production image
FROM node:18-alpine
WORKDIR /app
COPY --from=backend-builder /app/backend/dist ./dist
COPY --from=backend-builder /app/backend/node_modules ./node_modules
COPY --from=backend-builder /app/backend/prisma ./prisma
COPY --from=frontend-builder /app/frontend/build ./dist/public

# Expose the port the app runs on
EXPOSE 8000

# Command to run the application
CMD ["node", "dist/server.js"]