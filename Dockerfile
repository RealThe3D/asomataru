FROM denoland/deno:alpine-2.9.9

WORKDIR /app

COPY deno.lock ./
COPY deno.json package*.json ./

RUN deno install --frozen

COPY . .

USER deno

CMD ["task", "start"]