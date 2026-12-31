# The build runs on the builder's own architecture, because its output is the same for all of them.
FROM --platform=$BUILDPLATFORM node:26-alpine AS build
WORKDIR /src
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
# Set this to serve the app from a sub-path, such as /chat.
ARG BASE_PATH=""
RUN BASE_PATH="$BASE_PATH" npm run build && mkdir -p "/site$BASE_PATH" && cp -r out/. "/site$BASE_PATH/"

FROM nginxinc/nginx-unprivileged:stable-alpine
ARG BASE_PATH=""
ENV BASE_PATH=$BASE_PATH
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /site /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -q --spider "http://127.0.0.1:8080$BASE_PATH/" || exit 1
