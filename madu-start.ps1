Write-Host "Starting MADU..."

Write-Host "Backend setup"
Set-Location backend
npm install
npx prisma migrate dev --name init
node prisma/seed.js
Start-Process -NoNewWindow -FilePath npm -ArgumentList "run dev"

Write-Host "Frontend setup"
Set-Location ..\frontend
npm install
Start-Process -NoNewWindow -FilePath npm -ArgumentList "run dev"

Write-Host "Backend: http://127.0.0.1:3001"
Write-Host "Frontend: http://127.0.0.1:5173"
Write-Host "If EADDRINUSE:"
Write-Host "netstat -ano | findstr :3001"
Write-Host "taskkill /PID <pid> /F"
