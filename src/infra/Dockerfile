FROM denoland/deno:alpine

WORKDIR /app

COPY deno.jsonc deno.lock package.json ./
RUN deno install
COPY src ./src
RUN deno cache src/server/main.ts src/db/seed.ts src/db/grants.ts
RUN deno task client:build

ENV PORT=8000
ENV CLIENT_DIR=/app/dist/client
EXPOSE 8000

CMD ["deno", "task", "start"]
