# File Share — PowerShell

No installation or custom command needed. Uses Windows PowerShell 5.1 or PowerShell 7 built-in commands.

## Create a new link and upload

Change the file path. Use your actual site domain if different.

```powershell
$file = Get-Item -LiteralPath 'C:\Path\your-file.zip'
$result = Invoke-RestMethod -Method Post -Uri 'https://send.cl1p.xyz/api/upload' -InFile $file.FullName -ContentType 'application/octet-stream' -Headers @{ 'X-File-Name' = [Uri]::EscapeDataString($file.Name) }
$result.url
```

Send the returned URL to the recipient. They open it in their browser and click Download file.

## Existing link

Every share page shows copy buttons for upload and download commands for that code. Change the upload path; upload replaces any file at that code. Download saves in your current PowerShell directory and uses one download. Change `-OutFile` to save elsewhere. An existing local output file may be overwritten.

Files retain the existing two-download / 24-hour availability policy. Merely opening the page does not consume a download.

## Upload size

The app allows 500 MB, but this version uploads in one HTTP request. Cloudflare Free/Pro impose 100 MB request limits, Business 200 MB. This applies to browser and PowerShell uploads. Larger files need chunked uploads or a higher zone limit; changing the app's limit alone does not bypass Cloudflare. See https://developers.cloudflare.com/workers/platform/limits/ .

## Deploy this update

Replace the app source in your existing Git repository and deploy with the same build/deploy settings. Keep your existing database ID, DB binding, BUCKET binding and R2 bucket. In particular preserve any production edits you made to vite.config.ts / wrangler.json or existing CLEAR_SEND_DB_ID, CLEAR_SEND_DB_NAME and CLEAR_SEND_BUCKET_NAME environment settings. This package's default database ID is a template, not a new production database.

No SQL migration, new database, or new bucket is required. No existing file records are intentionally removed by this update. The updated code must be deployed before the new /api/upload endpoint or returned URL field is available.

## Linux / Bash

Each share page now has a Linux / Bash selector beside PowerShell, with separate Copy buttons for upload and download. It uses Bash and curl (install curl from your Linux distribution if it is missing). Replace `/path/to/your-file.zip` in the upload command. Filename encoding is included, so spaces, Unicode and percent signs work. The upload returns JSON containing the browser share URL. The download command saves to the current directory using the uploaded filename. A local file of the same name may be overwritten.

The same expiration, download count and Cloudflare request-size limits apply. Uploading to an existing code replaces its current file. No database migration or additional Cloudflare binding is needed for Bash support.
