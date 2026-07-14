$ErrorActionPreference = "Stop"
$base = "http://localhost:4000/api"
$pass = 0
$fail = 0
$fails = @()

function Step($name, $block) {
  try {
    $result = & $block
    $script:pass++
    Write-Host "[PASS] $name" -ForegroundColor Green
    return $result
  } catch {
    $script:fail++
    $msg = $_.Exception.Message
    if ($_.ErrorDetails.Message) { $msg = $_.ErrorDetails.Message }
    $script:fails += "$name :: $msg"
    Write-Host "[FAIL] $name -> $msg" -ForegroundColor Red
    return $null
  }
}

function Req($method, $path, $token, $body) {
  $headers = @{}
  if ($token) { $headers["Authorization"] = "Bearer $token" }
  $uri = $base + $path
  if ($null -ne $body) {
    $json = $body | ConvertTo-Json -Depth 8 -Compress
    return Invoke-RestMethod -Uri $uri -Method $method -Headers $headers -Body $json -ContentType "application/json"
  } else {
    return Invoke-RestMethod -Uri $uri -Method $method -Headers $headers
  }
}

Write-Host "`n===== AUTH =====" -ForegroundColor Cyan
$admin = Step "Login admin" { Req POST "/auth/login" $null @{email="admin@kiradesk.local"; password="password123"} }
$adminTok = $admin.accessToken

$rnd = Get-Random
$newEmail = "tester$rnd@kiradesk.local"
$reg = Step "Register new user" { Req POST "/auth/register" $null @{email=$newEmail; password="password123"; name="Test User $rnd"} }
$userTok = $reg.accessToken
$userId = $reg.user.id

Step "GET /auth/me (admin)" { Req GET "/auth/me" $adminTok $null }
Step "GET /auth/me (user)" { Req GET "/auth/me" $userTok $null }
Step "Login wrong password (negative)" {
  try { Req POST "/auth/login" $null @{email="admin@kiradesk.local"; password="wrong"}; throw "should have failed" }
  catch { if ($_.Exception.Message -match "should have failed") { throw $_ } else { return "correctly rejected" } }
}

Write-Host "`n===== ROLES =====" -ForegroundColor Cyan
Step "GET /roles" { Req GET "/roles" $adminTok $null }
Step "GET /roles/distribution" { Req GET "/roles/distribution" $adminTok $null }

Write-Host "`n===== USERS =====" -ForegroundColor Cyan
Step "GET /users (admin)" { Req GET "/users" $adminTok $null }
Step "GET /users?search" { Req GET "/users?search=admin" $adminTok $null }
Step "GET /users/:id" { Req GET "/users/$userId" $adminTok $null }
Step "PATCH /users/profile/me" { Req PATCH "/users/profile/me" $userTok @{name="Renamed $rnd"} }
Step "PATCH /users/:id/role to AGENT" { Req PATCH "/users/$userId/role" $adminTok @{role="AGENT"} }
Step "PATCH /users/:id/active toggle" {
  Req PATCH "/users/$userId/active" $adminTok @{isActive=$false} | Out-Null
  Req PATCH "/users/$userId/active" $adminTok @{isActive=$true}
}

Write-Host "`n===== AI =====" -ForegroundColor Cyan
Step "GET /ai/provider" { Req GET "/ai/provider" $adminTok $null }
Step "POST /ai/ask" { Req POST "/ai/ask" $adminTok @{question="printer offline how to fix"} }
Step "POST /ai/summarize" { Req POST "/ai/summarize" $adminTok @{text="User reports printer not working after restart"} }
Step "POST /ai/translate" { Req POST "/ai/translate" $adminTok @{text="hello"; target="Thai"} }
Step "POST /ai/sop" { Req POST "/ai/sop" $adminTok @{text="setup new printer"} }
Step "POST /ai/faq" { Req POST "/ai/faq" $adminTok @{text="common VPN issues"} }
Step "POST /ai/classify" { Req POST "/ai/classify" $adminTok @{text="whole floor wifi down urgent"} }

Write-Host "`n===== KNOWLEDGE =====" -ForegroundColor Cyan
$kb = Step "POST /knowledge (create)" { Req POST "/knowledge" $adminTok @{title="Fix Printer Offline"; content="1. Check cables 2. Restart spooler 3. Reinstall driver"; category="Printer"; tags=@("printer","offline")} }
$kbId = $kb.id
Step "GET /knowledge (list)" { Req GET "/knowledge" $adminTok $null }
Step "GET /knowledge?category=Printer" { Req GET "/knowledge?category=Printer" $adminTok $null }
Step "GET /knowledge?search" { Req GET "/knowledge?search=offline" $adminTok $null }
Step "GET /knowledge/categories" { Req GET "/knowledge/categories" $adminTok $null }
Step "GET /knowledge/search?q" { Req GET "/knowledge/search?q=printer" $adminTok $null }
Step "GET /knowledge/:id" { Req GET "/knowledge/$kbId" $adminTok $null }
Step "PATCH /knowledge/:id" { Req PATCH "/knowledge/$kbId" $adminTok @{title="Fix Printer Offline (updated)"} }

Write-Host "`n===== CHAT =====" -ForegroundColor Cyan
$msg1 = Step "POST /chat/message (new conv)" { Req POST "/chat/message" $adminTok @{message="printer offline help"; useKnowledge=$true} }
$convId = $msg1.conversationId
Step "POST /chat/message (follow-up)" { Req POST "/chat/message" $adminTok @{conversationId=$convId; message="still not working"; useKnowledge=$true} }
Step "GET /chat/conversations" { Req GET "/chat/conversations" $adminTok $null }
Step "GET /chat/conversations/:id" { Req GET "/chat/conversations/$convId" $adminTok $null }

Write-Host "`n===== TICKETS =====" -ForegroundColor Cyan
$tk = Step "POST /tickets (autoClassify)" { Req POST "/tickets" $userTok @{title="Printer not working"; description="Department printer shows offline"; autoClassify=$true} }
$tkId = $tk.id
Step "POST /tickets (no classify)" { Req POST "/tickets" $userTok @{title="Request folder access"; description="Need access to shared folder"; autoClassify=$false} }
Step "GET /tickets (all)" { Req GET "/tickets" $adminTok $null }
Step "GET /tickets?mine" { Req GET "/tickets?mine=true" $userTok $null }
Step "GET /tickets?status=OPEN" { Req GET "/tickets?status=OPEN" $adminTok $null }
Step "GET /tickets/:id" { Req GET "/tickets/$tkId" $adminTok $null }
Step "GET /tickets/:id/ai-suggest" { Req GET "/tickets/$tkId/ai-suggest" $adminTok $null }
Step "PATCH /tickets/:id (status+assignee)" { Req PATCH "/tickets/$tkId" $adminTok @{status="IN_PROGRESS"; priority="HIGH"; assigneeId=$admin.user.id} }
Step "POST /tickets/:id/comments (public)" { Req POST "/tickets/$tkId/comments" $adminTok @{body="Checking now"} }
Step "POST /tickets/:id/comments (internal)" { Req POST "/tickets/$tkId/comments" $adminTok @{body="Internal note"; isInternal=$true} }
Step "PATCH /tickets/:id (resolve)" { Req PATCH "/tickets/$tkId" $adminTok @{status="RESOLVED"} }

Write-Host "`n===== DASHBOARD =====" -ForegroundColor Cyan
Step "GET /dashboard/overview" { Req GET "/dashboard/overview" $adminTok $null }
Step "GET /dashboard/top-categories" { Req GET "/dashboard/top-categories" $adminTok $null }
Step "GET /dashboard/top-problems" { Req GET "/dashboard/top-problems" $adminTok $null }
Step "GET /dashboard/status-breakdown" { Req GET "/dashboard/status-breakdown" $adminTok $null }

Write-Host "`n===== ANALYTICS =====" -ForegroundColor Cyan
Step "GET /analytics/ticket-trend" { Req GET "/analytics/ticket-trend?days=14" $adminTok $null }
Step "GET /analytics/knowledge-usage" { Req GET "/analytics/knowledge-usage" $adminTok $null }
Step "GET /analytics/resolution-by-category" { Req GET "/analytics/resolution-by-category" $adminTok $null }

Write-Host "`n===== NOTIFICATIONS =====" -ForegroundColor Cyan
$notifs = Step "GET /notifications" { Req GET "/notifications" $adminTok $null }
Step "GET /notifications/unread-count" { Req GET "/notifications/unread-count" $adminTok $null }
if ($notifs -and $notifs.Count -gt 0) {
  $nid = $notifs[0].id
  Step "PATCH /notifications/:id/read" { Req PATCH "/notifications/$nid/read" $adminTok $null }
}
Step "PATCH /notifications/read-all" { Req PATCH "/notifications/read-all" $adminTok $null }

Write-Host "`n===== AUDIT =====" -ForegroundColor Cyan
Step "GET /audit" { Req GET "/audit?limit=20" $adminTok $null }
Step "GET /audit forbidden for non-admin" {
  try { Req GET "/audit" $userTok $null; throw "should have failed" }
  catch { if ($_.Exception.Message -match "should have failed") { throw $_ } else { return "correctly forbidden" } }
}

Write-Host "`n===== CLEANUP =====" -ForegroundColor Cyan
Step "DELETE /chat/conversations/:id" { Req DELETE "/chat/conversations/$convId" $adminTok $null }
Step "DELETE /knowledge/:id" { Req DELETE "/knowledge/$kbId" $adminTok $null }

Write-Host "`n=====================================" -ForegroundColor Cyan
Write-Host "RESULT: $pass passed, $fail failed" -ForegroundColor $(if ($fail -eq 0) {"Green"} else {"Yellow"})
if ($fail -gt 0) {
  Write-Host "`nFailures:" -ForegroundColor Red
  $fails | ForEach-Object { Write-Host " - $_" -ForegroundColor Red }
}
