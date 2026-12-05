$baseUrl = "http://localhost:5000"

function Show-Response {
  param($Label, $Result)
  Write-Host "[$Label]" -ForegroundColor Cyan
  $Result | ConvertTo-Json -Depth 8
}

$adminLogin = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/auth/login" -ContentType "application/json" -Body '{"email":"admin@marketpulse.demo","password":"DemoPassword123!"}'
$managerLogin = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/auth/login" -ContentType "application/json" -Body '{"email":"sales_manager@marketpulse.demo","password":"DemoPassword123!"}'
$repLogin = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/auth/login" -ContentType "application/json" -Body '{"email":"sales_rep@marketpulse.demo","password":"DemoPassword123!"}'
$marketingLogin = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/auth/login" -ContentType "application/json" -Body '{"email":"marketing_manager@marketpulse.demo","password":"DemoPassword123!"}'

$adminHeaders = @{ Authorization = "Bearer $($adminLogin.token)" }
$managerHeaders = @{ Authorization = "Bearer $($managerLogin.token)" }
$repHeaders = @{ Authorization = "Bearer $($repLogin.token)" }
$marketingHeaders = @{ Authorization = "Bearer $($marketingLogin.token)" }

Show-Response "Admin login" $adminLogin
Show-Response "Manager login" $managerLogin
Show-Response "Rep login" $repLogin
Show-Response "Marketing login" $marketingLogin

$company = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/companies" -Headers $managerHeaders -ContentType "application/json" -Body '{"name":"Test Jewellery Co","industry":"Jewellery","location":"Mumbai","size":"Medium","status":"Prospect","intentScore":0}'
$companyId = $company.data._id
Show-Response "Create company" $company

$companies = Invoke-RestMethod -Method Get -Uri "$baseUrl/api/companies?search=Jewellery&page=1&limit=10&sortBy=intentScore&order=desc" -Headers $adminHeaders
Show-Response "List/filter/sort companies" $companies

$contact = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/contacts" -Headers $repHeaders -ContentType "application/json" -Body (@{ firstName="Test"; lastName="Buyer"; email="buyer@example.com"; companyId=$companyId } | ConvertTo-Json)
Show-Response "Create contact" $contact

$lead = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/leads" -Headers $managerHeaders -ContentType "application/json" -Body (@{ title="Test Lead"; companyId=$companyId; assignedTo=$repLogin.user._id; source="Manual"; estimatedValue=75000 } | ConvertTo-Json)
$leadId = $lead.data._id
Show-Response "Create lead" $lead

$note = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/leads/$leadId/notes" -Headers $repHeaders -ContentType "application/json" -Body '{"text":"Follow-up call completed"}'
Show-Response "Add lead note" $note

foreach ($eventType in @("homepage_visit","product_visit","pricing_visit","brochure_download","contact_form_submission")) {
  $body = @{ companyId=$companyId; eventType=$eventType; sessionId="manual-score-session"; eventKey="$eventType-$companyId" } | ConvertTo-Json
  $activity = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/activities" -ContentType "application/json" -Body $body
  Show-Response "Scoring $eventType" $activity
}

$duplicateBody = @{ companyId=$companyId; eventType="homepage_visit"; sessionId="manual-score-session"; eventKey="homepage_visit-$companyId" } | ConvertTo-Json
$duplicate = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/activities" -ContentType "application/json" -Body $duplicateBody
Show-Response "Duplicate eventKey" $duplicate

$companyDetail = Invoke-RestMethod -Method Get -Uri "$baseUrl/api/companies/$companyId" -Headers $adminHeaders
Show-Response "Company detail with breakdown" $companyDetail

$campaign = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/campaigns" -Headers $marketingHeaders -ContentType "application/json" -Body '{"name":"Jewellery High Intent","targetIndustry":"Jewellery","targetLocation":"Mumbai","targetSizes":["Medium","Large"],"minIntentScore":40,"status":"Draft"}'
$campaignId = $campaign.data._id
Show-Response "Create campaign" $campaign

$preview = Invoke-RestMethod -Method Get -Uri "$baseUrl/api/campaigns/$campaignId/preview-targets" -Headers $marketingHeaders
$launch = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/campaigns/$campaignId/launch" -Headers $marketingHeaders
$analytics = Invoke-RestMethod -Method Get -Uri "$baseUrl/api/campaigns/$campaignId/analytics" -Headers $marketingHeaders
Show-Response "Campaign preview" $preview
Show-Response "Campaign launch" $launch
Show-Response "Campaign analytics" $analytics

$task = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/tasks" -Headers $managerHeaders -ContentType "application/json" -Body (@{ title="Call prospect"; assignedTo=$repLogin.user._id; companyId=$companyId; leadId=$leadId; dueDate=(Get-Date).AddHours(12).ToUniversalTime().ToString("o") } | ConvertTo-Json)
$taskId = $task.data._id
Show-Response "Create task" $task
Invoke-RestMethod -Method Get -Uri "$baseUrl/api/tasks?pending=true" -Headers $repHeaders
Invoke-RestMethod -Method Patch -Uri "$baseUrl/api/tasks/$taskId/complete" -Headers $repHeaders

$notifications = Invoke-RestMethod -Method Get -Uri "$baseUrl/api/notifications?page=1&limit=10" -Headers $repHeaders
Show-Response "Notifications" $notifications

$users = Invoke-RestMethod -Method Get -Uri "$baseUrl/api/users?role=sales_rep" -Headers $adminHeaders
Show-Response "Users by role" $users

$dashboard = Invoke-RestMethod -Method Get -Uri "$baseUrl/api/analytics/dashboard" -Headers $adminHeaders
Show-Response "Analytics dashboard" $dashboard

try {
  Invoke-RestMethod -Method Get -Uri "$baseUrl/api/users" -Headers $repHeaders
  Write-Host "ERROR: Sales rep unexpectedly accessed admin users" -ForegroundColor Red
} catch {
  $statusCode = $_.Exception.Response.StatusCode.value__
  if ($statusCode -eq 403) {
    Write-Host "Role denial 403 confirmed" -ForegroundColor Green
  } else {
    Write-Host "Role denial test not confirmed; status: $statusCode; error: $($_.Exception.Message)" -ForegroundColor Yellow
  }
}

$archive = Invoke-RestMethod -Method Delete -Uri "$baseUrl/api/companies/$companyId" -Headers $adminHeaders
Show-Response "Archive company" $archive

# Additional endpoint examples
$contactId = $contact.data._id
Invoke-RestMethod -Method Get -Uri "$baseUrl/api/contacts/$contactId" -Headers $adminHeaders
Invoke-RestMethod -Method Put -Uri "$baseUrl/api/contacts/$contactId" -Headers $managerHeaders -ContentType "application/json" -Body '{"designation":"Head Buyer"}'
Invoke-RestMethod -Method Delete -Uri "$baseUrl/api/contacts/$contactId" -Headers $managerHeaders

Invoke-RestMethod -Method Get -Uri "$baseUrl/api/leads/$leadId" -Headers $adminHeaders
Invoke-RestMethod -Method Patch -Uri "$baseUrl/api/leads/$leadId/status" -Headers $repHeaders -ContentType "application/json" -Body '{"status":"Qualified"}'
Invoke-RestMethod -Method Put -Uri "$baseUrl/api/leads/$leadId" -Headers $managerHeaders -ContentType "application/json" -Body '{"status":"Proposal","followUpDate":"2026-12-20T10:00:00Z"}'
Invoke-RestMethod -Method Get -Uri "$baseUrl/api/activities?companyId=$companyId&page=1&limit=10" -Headers $adminHeaders

Invoke-RestMethod -Method Put -Uri "$baseUrl/api/campaigns/$campaignId" -Headers $marketingHeaders -ContentType "application/json" -Body '{"status":"Active"}'
Invoke-RestMethod -Method Delete -Uri "$baseUrl/api/campaigns/$campaignId" -Headers $marketingHeaders

Invoke-RestMethod -Method Get -Uri "$baseUrl/api/tasks/$taskId" -Headers $repHeaders
Invoke-RestMethod -Method Put -Uri "$baseUrl/api/tasks/$taskId" -Headers $managerHeaders -ContentType "application/json" -Body '{"status":"In Progress"}'
Invoke-RestMethod -Method Delete -Uri "$baseUrl/api/tasks/$taskId" -Headers $managerHeaders

Invoke-RestMethod -Method Put -Uri "$baseUrl/api/notifications/read-all" -Headers $repHeaders
if ($notifications.data.Count -gt 0) {
  Invoke-RestMethod -Method Put -Uri "$baseUrl/api/notifications/$($notifications.data[0]._id)/read" -Headers $repHeaders
}

$newUser = Invoke-RestMethod -Method Post -Uri "$baseUrl/api/users" -Headers $adminHeaders -ContentType "application/json" -Body '{"name":"Demo Manager","email":"demo.manager@example.com","password":"secret123","role":"sales_manager","isActive":true}'
$newUserId = $newUser.data._id
Invoke-RestMethod -Method Put -Uri "$baseUrl/api/users/$newUserId" -Headers $adminHeaders -ContentType "application/json" -Body '{"role":"sales_rep","isActive":false}'
