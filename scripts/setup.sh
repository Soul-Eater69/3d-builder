#!/bin/bash
set -e

echo "🚀 Setting up 3D Builder..."
echo ""

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js 20+ required"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { npm install -g pnpm@9; }
command -v docker >/dev/null 2>&1 || { echo "⚠️  Docker not found. Install for local infrastructure."; }

echo "📦 Installing dependencies..."
pnpm install

echo "🐳 Starting infrastructure (PostgreSQL + Redis)..."
docker-compose up postgres redis -d 2>/dev/null || echo "⚠️  Docker not available, skipping"

echo "⏳ Waiting for database..."
sleep 3

echo "🗄️  Running database migrations..."
cd apps/api
npx prisma generate
npx prisma migrate dev --name init 2>/dev/null || npx prisma db push
cd ../..

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Copy .env.example to apps/api/.env.local"
echo "  2. Add your ANTHROPIC_API_KEY"
echo "  3. Run: pnpm dev"
echo ""
echo "  API: http://localhost:4000"
echo "  Web: http://localhost:3000"
