# K12 AI 教学助手 — 前端部署文档

本文档说明前端（React 18 + TypeScript + Vite 5 + Tailwind v4）的构建、容器化与上线部署流程。
后端默认监听 `:8000`，前端通过 `/api/v1` 前缀（同源代理）访问其后端接口。

---

## 1. 环境变量

复制 `.env.example` 为 `.env`（或 `.env.local`）并按需修改，修改后需重启 dev 或重新构建。

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `VITE_API_URL` | 是 | 后端 API 基础地址，REST 与 SSE 流均以此为 baseURL。本地开发/生产通常设为 `/api/v1`（由代理/反代转发）；跨域直连时设为完整后端地址。 |

> 当前前端仅消费 `VITE_API_URL` 一个运行时变量；新增配置请统一使用 `VITE_` 前缀并同步更新 `.env.example` 注释。

---

## 2. 本地开发

```bash
# 安装依赖（需 Node 18+）
npm install

# 启动 Vite 开发服务器（默认端口 5173）
npm run dev
```

- 开发服务器通过 `vite.config.ts` 中的 `/api` 代理将请求转发到本机后端 `http://localhost:8000`，浏览器无跨域问题。
- 类型校验（不产出文件）：`npm run build`（等价于 `tsc && vite build`）。

---

## 3. 生产构建

```bash
# 依次执行：tsc 类型校验 + vite 生产打包，产物输出到 ./dist
npm run build
```

产物为纯静态文件（`index.html` + `assets/`），可由任意静态服务器或 Nginx 托管。

---

## 4. Docker 部署（多阶段构建）

`Dockerfile` 采用多阶段构建，通过 `--target` 区分镜像用途：

| 目标 | 用途 | 端口 |
| --- | --- | --- |
| `dev` | 容器内 Vite 热更新开发服务器 | 5173 |
| `prod` | 构建静态产物并由 Nginx 托管 | 80 / 443 |

### 4.1 构建镜像

```bash
# 生产镜像
docker build -t k12-frontend:prod --target prod .

# 开发镜像（可选）
docker build -t k12-frontend:dev --target dev .
```

### 4.2 运行生产镜像

```bash
docker run -d --name k12-frontend -p 8080:80 k12-frontend:prod
# 访问 http://localhost:8080
```

- `prod` 镜像内置 Nginx，已处理：React history 路由回退（`try_files → /index.html`）、`/assets/` 静态资源一年长期缓存、`/api/` 反向代理到后端 `backend:8000`、HTTPS（自签名证书，可在构建前挂载自有证书到 `/etc/nginx/ssl`）。
- 健康检查：每 30s 请求 `/`，失败则标记不健康。
- 后端地址在 `nginx.conf` 中为 `proxy_pass http://backend:8000`（服务名）。与后端同编排（如 docker-compose）时，请保证后端服务名为 `backend` 且暴露 `8000`；否则修改 `nginx.conf` 中的 upstream 地址后重新构建。

### 4.3 开发镜像注意事项

`vite.config.ts` 的 `/api` 代理目标硬编码为 `http://localhost:8000`：
- 后端运行在宿主机时，建议以 `--network=host` 启动开发镜像（Linux）；
- 后端同为容器时，请将代理目标改为对应服务名（如 `backend:8000`）后重新构建。

---

## 5. Nginx 独立部署

若不使用 Docker，可将 `npm run build` 的 `dist/` 目录部署到任意 Nginx，并复用仓库内的 `nginx.conf`：

```bash
# 将 dist/ 内容放入 /usr/share/nginx/html，并覆盖默认配置
cp -r dist/* /usr/share/nginx/html/
cp nginx.conf /etc/nginx/nginx.conf
nginx -t && nginx -s reload
```

`nginx.conf` 已包含：HTTP→HTTPS 重定向、TLS 1.2/1.3、安全响应头（CSP/HSTS/X-Frame-Options 等）、history 路由回退、静态资源长期缓存、`/api` 与 SSE（`/sse`）、WebSocket（`/socket.io`）反向代理。

---

## 6. CI / CD

- **脚本方式**：`bash scripts/ci-build.sh` — 自动执行 `npm ci` → `tsc --noEmit` 类型校验 → `vite build` 打包，产物输出至 `./dist`。
- **GitHub Actions**：`.github/workflows/ci.yml` — 当前端文件变更时自动运行上述流程，并将 `dist/` 作为构建产物上传（保留 7 天）。

本地复现 CI 校验：

```bash
bash scripts/ci-build.sh
```

---

## 7. 部署检查清单

- [ ] `.env`（或编排环境变量）中 `VITE_API_URL` 已正确设置
- [ ] `npm run build` 通过（`tsc --noEmit` 零错误，无 fatal 警告）
- [ ] 静态产物 `dist/` 已部署且可被 Nginx/静态服务器访问
- [ ] `nginx.conf` 中 `/api` 反向代理地址指向可达的后端（服务名或 IP + `:8000`）
- [ ] 后端 `/api/v1` 健康检查（如 `/health`）可达
- [ ] HTTPS 证书已配置（生产建议替换为可信证书，替换 `nginx.conf` 中 `ssl_certificate`/`ssl_certificate_key` 指向）
- [ ] 容器/进程健康检查通过（`docker ps` 状态 healthy 或 `/` 返回 200）
