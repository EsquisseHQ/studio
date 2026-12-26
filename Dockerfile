FROM node:24-bookworm-slim AS build
WORKDIR /studio
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_MUSE_SUPPLIER=toapis
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g pnpm@11.25.0 && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:24-bookworm-slim
WORKDIR /studio
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_MUSE_SUPPLIER=toapis ESQUISSE_DATA_DIR=/data
COPY --from=build /studio/package.json ./
COPY --from=build /studio/node_modules ./node_modules
COPY --from=build /studio/.next ./.next
COPY --from=build /studio/public ./public
COPY --from=build /studio/lib/image-market-snapshot.json ./lib/
COPY --from=build /studio/scripts/backup-studio.mjs ./scripts/
RUN mkdir -p /data && chown node:node /data .next
USER node
EXPOSE 3000
CMD ["node","node_modules/next/dist/bin/next","start","--hostname","0.0.0.0","--port","3000"]
