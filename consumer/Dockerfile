FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY src ./src
RUN mkdir -p /logs && chown -R node:node /app /logs
USER node
EXPOSE 65530
CMD ["npm", "start"]
