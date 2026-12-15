# Matatu Tracker (Mikasa Labs)

Real-time matatu & transit tracker. Go (Gin + gorilla/websocket) + Postgres/GORM backend; Next.js 14 + TypeScript + Tailwind + Leaflet frontend.

## 1. Database
```powershell
docker compose up -d
```

## 2. Backend (http://localhost:8080)
```powershell
cd backend
go mod tidy
$env:JWT_SECRET = "change-me"
go run ./cmd/api
```

## 3. Frontend (http://localhost:3000)
```powershell
cd frontend
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

## 4. Make yourself an operator with a test matatu
Register in the app first, then (replace the email):
```powershell
docker compose exec db psql -U postgres -d matatu -c "UPDATE users SET role='OPERATOR', sacco_name='Demo Sacco' WHERE email='you@example.com';"
docker compose exec db psql -U postgres -d matatu -c "INSERT INTO vehicles (plate_number, sacco_name, route_id, operator_id, current_lat, current_lng, current_fare, is_active, last_pinged_at) SELECT 'KDA 123X','Demo Sacco', r.id, u.id, -1.2921, 36.8219, 80, true, now() FROM routes r, users u WHERE r.route_number='111' AND u.email='you@example.com';"
```
Sign out and back in so the new role is picked up, open **My matatus**, and tap **Start sharing location**. Open `/` in another tab to watch it move.

## API
| Method | Path | Auth |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/routes, /api/routes/:id, /api/routes/:id/alerts | public |
| POST | /api/alerts, /api/alerts/:id/upvote | signed-in user |
| GET | /api/vehicles/mine | OPERATOR / ADMIN |
| POST | /api/vehicles/:id/ping | OPERATOR / ADMIN (own vehicle) |
| WS | /ws/routes/:id | public, read-only live feed |
