# Candidate API

## Session and recruiter profile

Send `X-Roster-Request: 1` on every POST, PUT and DELETE, including sign-in. Keep the session cookie for subsequent requests. Dashboard, directory, exports and profile changes require a signed-in session. Requests without one receive 401. A missing write header returns 403.

| Method and path | Behavior |
|---|---|
| GET /api/session | Returns `setupAvailable`, `demoAvailable` and `profile`. The profile is null while signed out. |
| POST /api/session/demo | Opens a demo session before owner setup in demo mode. No body required. |
| POST /api/session/setup | Sets the local owner once with `displayName`, `email` and a 12–128 character `password`. Disables demo access. |
| POST /api/session | Accepts `email` and `password`. Five failed password checks trigger a 30-second pause. |
| PUT /api/profile | Send `displayName`, `jobTitle`, `company`, `location`, `bio`, `avatar` and the last read `version`. Avatar choices are photo, silver, blue, green and violet. |
| PUT /api/profile/password | Send `currentPassword` and `newPassword` as the owner. Other sessions become invalid. |
| DELETE /api/session | Signs out of the current session. |

## Dashboard

`GET /api/dashboard` returns global `counts`, 56 consecutive calendar `days` ending today, and `recent` with the latest change for up to six profiles. Days follow the server's local calendar. Each day contains an ISO `date`, the number of existing profiles `added` that day and the number of those profiles currently in Interview, Offer or Hired (`advanced`). The latter is grouped by the original addition date. It does not count stage transitions on that day. Deleting a candidate removes their contribution to both series.

## Directory

The base URL is `http://127.0.0.1:8080/api/candidates`. Send JSON with the `application/json` content type for POST and PUT. The local server accepts same-origin browser requests and local HTTP clients.

| Method | Path relative to the base | Success |
|---|---|---|
| GET | `?q=java&stage=INTERVIEW&minYears=3` | 200 with `items`, `total`, `page` and `size` |
| GET | `/{id}` | 200 with a candidate |
| POST | base URL | 201 with a candidate and Location header |
| PUT | `/{id}?version=0` | 200 with the replacement and a new version |
| DELETE | `/{id}?version=1` | 204 with no body |
| GET | `/counts` | 200 with global counts by stage, `all` and `starred` |
| GET | `/export` | 200 with a UTF-8 CSV attachment, using the list filters and sort across all pages |

## Input

```json
{
  "name": "Alex Rivera",
  "email": "alex.rivera@example.com",
  "phone": "+1 202 555 0143",
  "jobTitle": "Backend Engineer",
  "location": "Pune",
  "experience": 4,
  "stage": "APPLIED",
  "skills": "Java, PostgreSQL",
  "notes": "Portfolio reviewed",
  "starred": false
}
```

Name, email, job title, location, experience and stage are required. The three short text fields allow 100 characters each. Email allows 254 and is trimmed, lowercased and unique. Experience is an integer from 0 through 80. Optional phone accepts 7–15 digits, up to 30 characters including separators. Skills and notes allow 300 and 2,000 characters respectively. Omitted optional text defaults to empty and starred defaults to false, including on full replacement.

The server adds `id`, `createdAt` and `version`. Omit them from JSON writes. For updates and deletions use the version returned by the last read as a query parameter. On a version conflict, read the latest record and review changes before retrying.

## List parameters

| Parameter | Meaning |
|---|---|
| `q` | Literal substring of name, email, phone, role, city or skills, up to 120 characters |
| `role`, `location`, `skill` | Independent substring filters, up to 100 characters each |
| `stage` | APPLIED, SCREENING, INTERVIEW, OFFER, HIRED or REJECTED |
| `starred` | true or false |
| `minYears`, `maxYears` | Inclusive experience range, 0–80 |
| `sort` | NEWEST by default, OLDEST, NAME or EXPERIENCE (highest first) |
| `page`, `size` | Start at page 1, default size 10. Maximum page 1,000,000 and size 100 |

Text matching ignores case. Different parameters combine with AND. An empty page returns an empty array. Encode special URL characters such as the plus signs in C++.

## Reproducible PowerShell example

Use a demo database before owner setup. This signs in, creates a temporary candidate using a unique email, updates and removes that record, then signs out.

```powershell
$sessionUrl = 'http://127.0.0.1:8080/api/session'
$headers = @{'X-Roster-Request'='1'}
Invoke-RestMethod "$sessionUrl/demo" -Method Post -Headers $headers -SessionVariable rosterSession | Out-Null
$options = @{WebSession=$rosterSession; Headers=$headers}
$base = 'http://127.0.0.1:8080/api/candidates'
$body = @{
    name = 'API Sample'
    email = "test-$([guid]::NewGuid())@example.com"
    jobTitle = 'Developer'
    location = 'Pune'
    experience = 4
    stage = 'APPLIED'
    skills = 'Java, SQL'
}
$created = Invoke-RestMethod @options $base -Method Post -ContentType 'application/json' -Body ($body | ConvertTo-Json)
$url = "$base/$($created.id)"
Invoke-RestMethod @options $url
Invoke-RestMethod @options "${base}?q=java&location=pune&minYears=3"
$body.stage = 'INTERVIEW'
$updated = Invoke-RestMethod @options "${url}?version=$($created.version)" -Method Put -ContentType 'application/json' -Body ($body | ConvertTo-Json)
Invoke-RestMethod @options "${url}?version=$($updated.version)" -Method Delete
Invoke-RestMethod @options $sessionUrl -Method Delete
```

## Failures

Validation errors use HTTP 400. For example, a reversed experience range yields the following body.

```json
{"message":"Check the highlighted fields.","fields":{"rangeValid":"Minimum experience cannot exceed maximum experience"}}
```

Missing IDs return 404, duplicate emails and stale versions return 409, and exports above 5,000 rows return 422. Filter the result further before retrying an oversized export. Disallowed origins return 403. Unexpected application failures return a generic 500 response.
