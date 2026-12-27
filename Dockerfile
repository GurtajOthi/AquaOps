# Hosted fictional demo of AquaOps. Real facility data never belongs in this image.
FROM node:24-slim

ENV NODE_ENV=production \
    NPM_CONFIG_UPDATE_NOTIFIER=false

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.34.10 --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile

COPY . .

EXPOSE 8000

# Serves the seeded fictional demo. Set AQUAOPS_PUBLIC_HOST to the hostname the
# platform routes to this container, so the loopback-only guard stays closed
# everywhere else.
CMD ["node", "tools/demo.cjs", "serve"]
