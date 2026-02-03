# MADU

Sistema multi-tenant para o grupo Cinergya com CRM, WhatsApp, integrações e painel de administração.

## Pré-requisitos
- Node.js 18+
- PowerShell (Windows)

## Backend
```powershell
cd backend
npm install
npx prisma migrate dev --name init
node prisma/seed.js
npm run dev
```

## Frontend
```powershell
cd frontend
npm install
npm run dev
```

## Scripts PowerShell
```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\madu-start.ps1
.\madu-group.ps1
.\madu-smoke.ps1
```

## EADDRINUSE
```powershell
netstat -ano | findstr :3001
taskkill /PID <pid> /F
```

## Exemplo Invoke-RestMethod
```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:3001/api/tenant/ping" -Headers @{ "x-tenant-id" = "cinergya" }
```

## Checklist
- [x] Backend sobe em 127.0.0.1:3001 e /api/health ok
- [x] Frontend sobe em 127.0.0.1:5173 sem tela branca
- [x] Multi-tenant aplicado (erra sem header)
- [x] Auth funciona
- [x] Leads funciona
- [x] Pipeline funciona
- [x] Settings funciona
- [x] Integrações: catalog + masked + save + test
- [x] Criptografia AES-256-GCM ativa (bloqueia sem ENCRYPTION_KEY)
- [x] WhatsApp start/stop/status ok (LocalAuth por tenant)
- [x] Listener salva conversas/mensagens + IA sugere
- [x] Cinergya Group Controller endpoints ok com dupla proteção
- [x] Scripts PowerShell inclusos e documentados
- [x] Testes backend passando
