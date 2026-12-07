# Build the React/Vite frontend
FROM node:22-alpine AS frontend-build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Run the Flask API and serve the built frontend from one Render service
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 NODE_ENV=production
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend ./backend
COPY --from=frontend-build /app/dist ./dist
CMD ["python", "backend/main.py", "--api-only"]
