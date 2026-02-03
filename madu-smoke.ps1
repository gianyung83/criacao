$BaseUrl = "http://127.0.0.1:3001"
$TenantId = "cinergya"

Write-Host "Health"
Invoke-RestMethod -Uri "$BaseUrl/api/health" -Method Get

Write-Host "Tenant ping"
Invoke-RestMethod -Uri "$BaseUrl/api/tenant/ping" -Method Get -Headers @{ "x-tenant-id" = $TenantId }

Write-Host "Login"
$loginBody = @{ email = "superadmin@cinergya.com"; password = "123456" } | ConvertTo-Json
$login = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Headers @{ "x-tenant-id" = $TenantId } -Body $loginBody -ContentType "application/json"
$token = $login.data.token

Write-Host "Create lead"
$leadBody = @{ name = "Lead Smoke" } | ConvertTo-Json
Invoke-RestMethod -Uri "$BaseUrl/api/leads" -Method Post -Headers @{ "x-tenant-id" = $TenantId; Authorization = "Bearer $token" } -Body $leadBody -ContentType "application/json"

Write-Host "List leads"
Invoke-RestMethod -Uri "$BaseUrl/api/leads" -Method Get -Headers @{ "x-tenant-id" = $TenantId; Authorization = "Bearer $token" }

Write-Host "WhatsApp status"
Invoke-RestMethod -Uri "$BaseUrl/api/whatsapp/status" -Method Get -Headers @{ "x-tenant-id" = $TenantId; Authorization = "Bearer $token" }

Write-Host "Conversations"
Invoke-RestMethod -Uri "$BaseUrl/api/wa/conversations" -Method Get -Headers @{ "x-tenant-id" = $TenantId; Authorization = "Bearer $token" }
