#!/usr/bin/env bash
# =============================================================================
# K12 AI 教学助手 — 前端 CI 构建脚本
#
# 自动执行：① 依赖安装  ② TypeScript 严格类型校验（tsc --noEmit）
#          ③ Vite 生产打包（vite build，产物输出到 ./dist）
#
# 用法：
#   bash scripts/ci-build.sh
# 也可被 CI 平台（GitHub Actions / GitLab CI / Jenkins）直接调用。
# =============================================================================
set -euo pipefail

# 切换到脚本所在目录的上一级（即 frontend/ 根）
cd "$(dirname "$0")/.."

echo "==> [1/3] 安装依赖 (npm ci)"
npm ci

echo "==> [2/3] TypeScript 严格类型校验 (tsc --noEmit)"
./node_modules/.bin/tsc --noEmit

echo "==> [3/3] Vite 生产构建 (vite build)"
./node_modules/.bin/vite build

echo "==> 构建完成：静态产物已输出至 ./dist"
