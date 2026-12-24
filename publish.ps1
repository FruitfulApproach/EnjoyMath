# Creates the public GitHub repository HomeyMath, pushes this folder, and turns on GitHub Pages.
# Needs git and the GitHub CLI (winget install Git.Git GitHub.cli).
# Run once:  powershell -ExecutionPolicy Bypass -File publish.ps1
# After that, "git push" to main is all it takes to publish.
Set-Location $PSScriptRoot
function Check($what) { if ($LASTEXITCODE -ne 0) { Write-Host "Stopped: $what" -ForegroundColor Red; exit 1 } }

gh auth status
if ($LASTEXITCODE -ne 0) { gh auth login --web --git-protocol https --scopes "repo,workflow"; Check "GitHub sign-in did not finish." }
gh auth setup-git
$owner = gh api user --jq .login; Check "could not read your GitHub account."
$id = gh api user --jq .id

if (-not (Test-Path .git)) { git init -b main; Check "git init failed." }
if (-not (git config user.email)) { git config user.name $owner; git config user.email "$id+$owner@users.noreply.github.com" }
git add -A
git commit -m "HomeyMath"
gh repo view "$owner/HomeyMath" --json name --jq .name
if ($LASTEXITCODE -ne 0) { gh repo create HomeyMath --public --source . --remote origin }
git push -u origin main
Check "could not push. If the message mentions the workflow scope, run: gh auth refresh -h github.com -s workflow, then run this again."

gh api -X POST "repos/$owner/HomeyMath/pages" -f build_type=workflow --silent
Check "the repository is up, but Pages is off. Turn it on under Settings > Pages > Source: GitHub Actions, then rerun the Publish site workflow."
gh api -X PUT "repos/$owner/HomeyMath/subscription" -F subscribed=true --silent
gh workflow run pages.yml --ref main
Write-Host ""
Write-Host "Repository: https://github.com/$owner/HomeyMath"
Write-Host "Site, in a minute or two: https://$owner.github.io/HomeyMath/"
