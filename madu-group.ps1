$BaseUrl = "http://127.0.0.1:3001"
$TenantId = "cinergya"
$MasterKey = Read-Host "MASTER_ADMIN_KEY"

$loginBody = @{ email = "superadmin@cinergya.com"; password = "123456" } | ConvertTo-Json
$login = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Headers @{ "x-tenant-id" = $TenantId } -Body $loginBody -ContentType "application/json"
$token = $login.data.token

Write-Host "Token obtained."

$createTenantBody = @{ tenantId = "empresaX"; companyName = "Empresa X" } | ConvertTo-Json
Invoke-RestMethod -Uri "$BaseUrl/api/group/tenants" -Method Post -Headers @{ "x-tenant-id" = $TenantId; Authorization = "Bearer $token"; "x-master-key" = $MasterKey } -Body $createTenantBody -ContentType "application/json"

Invoke-RestMethod -Uri "$BaseUrl/api/group/tenants" -Method Get -Headers @{ "x-tenant-id" = $TenantId; Authorization = "Bearer $token"; "x-master-key" = $MasterKey }

$createAdminBody = @{ name = "Admin Empresa"; email = "admin@empresax.com"; password = "123456" } | ConvertTo-Json
Invoke-RestMethod -Uri "$BaseUrl/api/group/tenants/empresaX/admin" -Method Post -Headers @{ "x-tenant-id" = $TenantId; Authorization = "Bearer $token"; "x-master-key" = $MasterKey } -Body $createAdminBody -ContentType "application/json"

$impersonateBody = @{ tenantId = "empresaX" } | ConvertTo-Json
Invoke-RestMethod -Uri "$BaseUrl/api/group/impersonate" -Method Post -Headers @{ "x-tenant-id" = $TenantId; Authorization = "Bearer $token"; "x-master-key" = $MasterKey } -Body $impersonateBody -ContentType "application/json"
