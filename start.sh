#!/usr/bin/env bash
# MediMind — start FastAPI + React dev servers

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "Starting MediMind API on http://localhost:8000 ..."
cd "$ROOT"
uvicorn api:app --reload --port 8000 &
API_PID=$!

echo "Starting React frontend on http://localhost:3000 ..."
cd "$ROOT/frontend"
npm run dev &
REACT_PID=$!

echo ""
echo "MediMind running:"
echo "  API:      http://localhost:8000"
echo "  Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both servers."

trap "kill $API_PID $REACT_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait
