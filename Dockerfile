FROM denoland/deno:2.9.9

WORKDIR /app

COPY deno.json package*.json ./

RUN deno install

COPY . .

CMD ["task", "start"]