#!/bin/bash

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  K12 AI Teaching Assistant 部署脚本${NC}"
echo -e "${GREEN}========================================${NC}"

check_docker() {
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}错误: Docker 未安装，请先安装 Docker${NC}"
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        echo -e "${RED}错误: Docker Compose 未安装，请先安装 Docker Compose${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✓ Docker 和 Docker Compose 已安装${NC}"
}

check_env() {
    if [ ! -f ".env" ]; then
        echo -e "${YELLOW}警告: .env 文件不存在，正在从 .env.example 创建${NC}"
        if [ -f ".env.example" ]; then
            cp .env.example .env
            echo -e "${GREEN}✓ 已创建 .env 文件，请编辑后重新运行${NC}"
            exit 0
        else
            echo -e "${RED}错误: .env.example 文件不存在${NC}"
            exit 1
        fi
    fi
    echo -e "${GREEN}✓ .env 文件已存在${NC}"
}

create_directories() {
    echo -e "${YELLOW}创建必要的目录结构...${NC}"
    mkdir -p backend/logs
    mkdir -p frontend/ssl
    mkdir -p postgres-init
    mkdir -p redis-data
    mkdir -p chroma-data
    chmod -R 755 backend/logs
    chmod -R 755 frontend/ssl
    echo -e "${GREEN}✓ 目录结构已创建${NC}"
}

generate_ssl_certs() {
    echo -e "${YELLOW}生成 SSL 证书...${NC}"
    if [ ! -f frontend/ssl/server.key ] || [ ! -f frontend/ssl/server.crt ]; then
        openssl req -x509 -newkey rsa:4096 -keyout frontend/ssl/server.key -out frontend/ssl/server.crt -days 365 -nodes -subj "/CN=localhost" 2>/dev/null
        chmod 600 frontend/ssl/*
        echo -e "${GREEN}✓ SSL 证书已生成${NC}"
    else
        echo -e "${YELLOW}SSL 证书已存在，跳过生成${NC}"
    fi
}

build_frontend() {
    echo -e "${YELLOW}构建前端项目...${NC}"
    cd frontend
    if [ ! -d node_modules ]; then
        npm config set registry https://registry.npmmirror.com/
        npm ci --only=production
    fi
    npm run build
    cd ..
    echo -e "${GREEN}✓ 前端项目已构建${NC}"
}

update_docker_config() {
    echo -e "${YELLOW}更新 Docker 配置...${NC}"
    
    if [ ! -f redis.conf ]; then
        cat > redis.conf << 'EOF'
bind 0.0.0.0
port 6379
tcp-backlog 511
timeout 0
tcp-keepalive 300
daemonize no
supervised no
pidfile /var/run/redis_6379.pid
loglevel notice
logfile ""
databases 16
always-show-logo yes
save 900 1
save 300 10
save 60 10000
stop-writes-on-bgsave-error yes
rdbcompression yes
rdbchecksum yes
dbfilename dump.rdb
dir ./
replica-serve-stale-data yes
replica-read-only yes
repl-diskless-sync no
repl-disable-tcp-nodelay no
replica-priority 100
lazyfree-lazy-eviction no
lazyfree-lazy-expire no
lazyfree-lazy-server-del no
replica-lazy-flush no
appendonly no
appendfilename "appendonly.aof"
appendfsync everysec
no-appendfsync-on-rewrite no
auto-aof-rewrite-percentage 100
auto-aof-rewrite-min-size 64mb
aof-load-truncated yes
aof-use-rdb-preamble yes
lua-time-limit 5000
slowlog-log-slower-than 10000
slowlog-max-len 128
latency-monitor-threshold 0
notify-keyspace-events ""
hash-max-ziplist-entries 512
hash-max-ziplist-value 64
list-max-ziplist-size -2
list-compress-depth 0
set-max-intset-entries 512
zset-max-ziplist-entries 128
zset-max-ziplist-value 64
hll-sparse-max-bytes 3000
stream-node-max-bytes 4096
stream-node-max-entries 100
activerehashing yes
client-output-buffer-limit normal 0 0 0
client-output-buffer-limit replica 256mb 64mb 60
client-output-buffer-limit pubsub 32mb 8mb 60
hz 10
dynamic-hz yes
aof-rewrite-incremental-fsync yes
rdb-save-incremental-fsync yes
EOF
        echo -e "${GREEN}✓ Redis 配置文件已创建${NC}"
    fi

    if [ ! -f postgres-init/init.sql ]; then
        cat > postgres-init/init.sql << 'EOF'
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gin;
EOF
        echo -e "${GREEN}✓ PostgreSQL 初始化脚本已创建${NC}"
    fi
}

start_services() {
    echo -e "${YELLOW}启动所有服务...${NC}"
    
    COMPOSE_CMD="docker-compose"
    if ! command -v docker-compose &> /dev/null; then
        COMPOSE_CMD="docker compose"
    fi
    
    $COMPOSE_CMD up -d --build
    echo -e "${GREEN}✓ 服务启动完成${NC}"
}

stop_services() {
    echo -e "${YELLOW}停止所有服务...${NC}"
    
    COMPOSE_CMD="docker-compose"
    if ! command -v docker-compose &> /dev/null; then
        COMPOSE_CMD="docker compose"
    fi
    
    $COMPOSE_CMD down
    echo -e "${GREEN}✓ 服务已停止${NC}"
}

restart_services() {
    stop_services
    start_services
    show_status
}

show_logs() {
    echo -e "${YELLOW}显示服务日志...${NC}"
    
    COMPOSE_CMD="docker-compose"
    if ! command -v docker-compose &> /dev/null; then
        COMPOSE_CMD="docker compose"
    fi
    
    $COMPOSE_CMD logs -f --tail=100
}

cleanup() {
    echo -e "${YELLOW}清理资源...${NC}"
    
    COMPOSE_CMD="docker-compose"
    if ! command -v docker-compose &> /dev/null; then
        COMPOSE_CMD="docker compose"
    fi
    
    $COMPOSE_CMD down -v
    rm -rf backend/logs/*
    rm -rf frontend/ssl/*
    rm -rf frontend/dist
    echo -e "${GREEN}✓ 资源已清理${NC}"
}

show_status() {
    echo -e "${YELLOW}等待服务启动...${NC}"
    sleep 15
    
    echo -e "\n${GREEN}========================================${NC}"
    echo -e "${GREEN}           服务状态${NC}"
    echo -e "${GREEN}========================================${NC}"
    
    COMPOSE_CMD="docker-compose"
    if ! command -v docker-compose &> /dev/null; then
        COMPOSE_CMD="docker compose"
    fi
    
    $COMPOSE_CMD ps
    
    echo -e "\n${GREEN}========================================${NC}"
    echo -e "${GREEN}           访问地址${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo -e "${YELLOW}前端 (HTTP):${NC} http://localhost:5173"
    echo -e "${YELLOW}前端 (HTTPS):${NC} https://localhost:5174"
    echo -e "${YELLOW}后端 API:${NC} http://localhost:8000"
    echo -e "${YELLOW}API 文档:${NC} http://localhost:8000/docs"
    echo -e "${YELLOW}Redis:${NC} localhost:6379"
    echo -e "${YELLOW}PostgreSQL:${NC} localhost:5432"
    echo -e "${YELLOW}ChromaDB:${NC} http://localhost:8001"
    echo -e "${GREEN}========================================${NC}"
}

pull_images() {
    echo -e "${YELLOW}拉取依赖镜像...${NC}"
    
    COMPOSE_CMD="docker-compose"
    if ! command -v docker-compose &> /dev/null; then
        COMPOSE_CMD="docker compose"
    fi
    
    $COMPOSE_CMD pull postgres redis chromadb
    echo -e "${GREEN}✓ 镜像拉取完成${NC}"
}

migrate_database() {
    echo -e "${YELLOW}执行数据库迁移...${NC}"
    
    COMPOSE_CMD="docker-compose"
    if ! command -v docker-compose &> /dev/null; then
        COMPOSE_CMD="docker compose"
    fi
    
    $COMPOSE_CMD exec backend python -c "from app.db.database import init_database; init_database()"
    $COMPOSE_CMD exec backend python -c "from app.init_knowledge import init_knowledge; init_knowledge()"
    echo -e "${GREEN}✓ 数据库迁移完成${NC}"
}

case "$1" in
    start)
        check_docker
        check_env
        create_directories
        generate_ssl_certs
        update_docker_config
        build_frontend
        start_services
        show_status
        ;;
    stop)
        stop_services
        ;;
    restart)
        restart_services
        ;;
    logs)
        show_logs
        ;;
    clean)
        cleanup
        ;;
    build)
        build_frontend
        ;;
    status)
        show_status
        ;;
    pull)
        pull_images
        ;;
    migrate)
        check_docker
        check_env
        $COMPOSE_CMD="docker-compose"
        if ! command -v docker-compose &> /dev/null; then
            $COMPOSE_CMD="docker compose"
        fi
        migrate_database
        ;;
    setup)
        check_docker
        check_env
        create_directories
        generate_ssl_certs
        update_docker_config
        pull_images
        echo -e "${GREEN}✓ 环境设置完成，请运行 ./deploy.sh start 启动服务${NC}"
        ;;
    *)
        echo -e "${YELLOW}用法: $0 {start|stop|restart|logs|clean|build|status|pull|migrate|setup}${NC}"
        echo -e "${YELLOW}${NC}"
        echo -e "${YELLOW}选项:${NC}"
        echo -e "${YELLOW}  start     - 启动所有服务${NC}"
        echo -e "${YELLOW}  stop      - 停止所有服务${NC}"
        echo -e "${YELLOW}  restart   - 重启所有服务${NC}"
        echo -e "${YELLOW}  logs      - 查看服务日志${NC}"
        echo -e "${YELLOW}  clean     - 清理所有资源${NC}"
        echo -e "${YELLOW}  build     - 仅构建前端${NC}"
        echo -e "${YELLOW}  status    - 查看服务状态${NC}"
        echo -e "${YELLOW}  pull      - 拉取依赖镜像${NC}"
        echo -e "${YELLOW}  migrate   - 执行数据库迁移${NC}"
        echo -e "${YELLOW}  setup     - 环境初始化（不启动服务）${NC}"
        exit 1
        ;;
esac
