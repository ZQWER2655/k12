# syntax=docker/dockerfile:1
# =============================================================================
# K12 AI 教学助手 — 前端多阶段构建
#
# 构建目标（通过 --target 选择）：
#   dev  : 开发镜像，运行 Vite 热更新开发服务器（端口 5173）
#   prod : 生产镜像，执行 tsc 类型校验 + vite 生产打包，由 Nginx 托管静态产物（端口 80/443）
#
# 常用命令：
#   生产镜像： docker build -t k12-frontend:prod --target prod .
#   开发镜像： docker build -t k12-frontend:dev --target dev .
#   运行生产： docker run -d -p 8080:80 k12-frontend:prod
# =============================================================================

# ---------- 基础层：固定 Node 版本，统一依赖镜像源 ----------
FROM node:18-alpine AS base
WORKDIR /app
# 使用国内镜像加速依赖安装（部署到无墙环境时可整行删除）
RUN npm config set registry https://registry.npmmirror.com/

# ---------- 依赖安装层：仅在此层 COPY 清单并安装，最大化缓存命中 ----------
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ---------- 开发镜像：源码 + 热更新开发服务器 ----------
FROM base AS dev
ENV NODE_ENV=development
EXPOSE 5173
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY . .
# 0.0.0.0 使容器外可访问；端口与 vite.config.ts 中 port 一致。
# 注意：vite.config.ts 的 /api 代理默认指向 http://localhost:8000。
#   - 后端运行在宿主机时，建议以 --network=host 启动本镜像（Linux）；
#   - 后端同为容器时，请将代理目标改为对应服务名（如 backend:8000）。
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]

# ---------- 生产构建层：tsc 类型校验 + vite build ----------
FROM base AS build
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY . .
# npm run build = tsc && vite build（即 CI 中的「类型校验 + 打包」两步）
RUN npm run build

# ---------- 生产运行层：Nginx 托管 dist 静态产物 ----------
FROM nginx:1.25-alpine AS prod
# 构建产物
COPY --from=build /app/dist /usr/share/nginx/html
# Nginx 配置：history 路由回退 / 静态资源长期缓存 / /api 反向代理
COPY nginx.conf /etc/nginx/nginx.conf

# 准备缓存与证书目录，并生成自签名证书供 HTTPS 监听使用（nginx.conf 引用）
RUN mkdir -p /etc/nginx/ssl /var/cache/nginx/static /var/cache/nginx/api && \
    chmod 600 /etc/nginx/ssl && \
    chmod 755 /var/cache/nginx/static /var/cache/nginx/api && \
    chown -R nginx:nginx /usr/share/nginx/html && \
    chown -R nginx:nginx /etc/nginx/ssl && \
    chown -R nginx:nginx /var/cache/nginx && \
    apk add --no-cache ca-certificates openssl && \
    openssl req -x509 -newkey rsa:4096 -keyout /etc/nginx/ssl/server.key -out /etc/nginx/ssl/server.crt -days 365 -nodes -subj "/CN=localhost"

EXPOSE 80 443

HEALTHCHECK --interval=30s --timeout=3s --start-period=60s \
    CMD wget -qO- http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
