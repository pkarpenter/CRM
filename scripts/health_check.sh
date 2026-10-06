#!/usr/bin/env bash
set -euo pipefail

echo "=== CRM Platform Health Check ==="
echo ""

# Backend
echo -n "Backend API:     "
if curl -sf http://localhost:8000/health > /dev/null 2>&1; then
    echo "✅ Healthy"
else
    echo "❌ Unhealthy"
fi

# PostgreSQL
echo -n "PostgreSQL:      "
if pg_isready -h localhost -p 5432 > /dev/null 2>&1; then
    echo "✅ Healthy"
else
    echo "❌ Unhealthy"
fi

# Redis
echo -n "Redis:           "
if redis-cli -h localhost -p 6379 ping > /dev/null 2>&1; then
    echo "✅ Healthy"
else
    echo "❌ Unhealthy"
fi

# Frontend
echo -n "Frontend:        "
if curl -sf http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ Healthy"
else
    echo "❌ Unhealthy"
fi

# MinIO
echo -n "MinIO:           "
if curl -sf http://localhost:9000/minio/health/live > /dev/null 2>&1; then
    echo "✅ Healthy"
else
    echo "❌ Unhealthy"
fi

echo ""
echo "=== Health Check Complete ==="
