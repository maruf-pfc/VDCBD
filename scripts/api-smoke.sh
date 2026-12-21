#!/usr/bin/env bash
set -euo pipefail

# This test starts an API against a disposable database supplied by Backend CI.
# Refuse to run against arbitrary or production database connection strings.
[[ "${ConnectionStrings__DefaultConnection:-}" == "Host=127.0.0.1;Port=5432;Database=vdcbd_smoke;Username=smoke;Password=smoke-test-only" ]]
base=http://127.0.0.1:5240
log=$(mktemp)
dotnet run --project server/VDCBD.API --configuration Release --no-build --no-launch-profile >"$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$log"' EXIT
ready=false
for _ in $(seq 1 60); do
  if curl -fsS "$base/health/ready" >/dev/null 2>&1; then ready=true; break; fi
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 2
done
if [[ "$ready" != true ]]; then cat "$log"; exit 1; fi

status() { curl -sS -o /dev/null -w '%{http_code}' "$@"; }
[[ "$(status "$base/api/course")" == 200 ]]
[[ "$(status "$base/api/blog?publishedOnly=false")" == 200 ]]
[[ "$(status "$base/api/course/admin")" == 401 ]]
[[ "$(status "$base/api/seminar/summary")" == 401 ]]
[[ "$(status "$base/api/progress/certificate/download/00000000-0000-0000-0000-000000000000")" == 401 ]]

session=$(curl -fsS -H 'Content-Type: application/json' -d '{"fullName":"Smoke Test","email":"smoke-test@example.invalid","password":"SmokeTest!123"}' "$base/api/auth/register")
token=$(jq -er '.data.token' <<<"$session")
refresh=$(jq -er '.data.refreshToken' <<<"$session")
[[ "$(status -H "Authorization: Bearer $token" "$base/api/course/admin")" == 403 ]]
[[ "$(status -H "Authorization: Bearer $token" "$base/api/course/enrolled")" == 200 ]]
rotated=$(curl -fsS -H 'Content-Type: application/json' -d "$(jq -nc --arg token "$refresh" '{refreshToken:$token}')" "$base/api/auth/refresh-token")
new_refresh=$(jq -er '.data.refreshToken' <<<"$rotated")
[[ "$refresh" != "$new_refresh" ]]
[[ "$(status -H 'Content-Type: application/json' -d "$(jq -nc --arg token "$refresh" '{refreshToken:$token}')" "$base/api/auth/refresh-token")" == 401 ]]
# Exercise administrator content creation and the complete free learning flow.
admin_session=$(curl -fsS -H 'Content-Type: application/json' -d '{"email":"smoke-admin@example.invalid","password":"SmokeAdmin!123"}' "$base/api/auth/login")
admin=$(jq -er '.data.token' <<<"$admin_session")
post_admin() { curl -fsS -H "Authorization: Bearer $admin" -H 'Content-Type: application/json' -d "$2" "$base/api/$1"; }
course=$(post_admin course '{"title":"Smoke Free Course","description":"Disposable CI content","price":0,"isPublished":true}' | jq -er '.data.id')
draft=$(post_admin course '{"title":"Smoke Draft","description":"Disposable CI content","price":0,"isPublished":false}' | jq -er '.data.id')
[[ "$(status "$base/api/course/$draft")" == 404 ]]
module=$(post_admin coursemodule "$(jq -nc --arg course "$course" '{courseId:$course,title:"Preview",order:1,isPublished:true}')" | jq -er '.data.id')
paid_module=$(post_admin coursemodule "$(jq -nc --arg course "$course" '{courseId:$course,title:"Second module",order:2,isPublished:true}')" | jq -er '.data.id')
lesson=$(post_admin coursemodule/lessons "$(jq -nc --arg module "$module" '{moduleId:$module,title:"Lesson one",videoUrl:"https://example.invalid/preview.mp4",order:1,isPublished:true}')" | jq -er '.data.id')
paid_lesson=$(post_admin coursemodule/lessons "$(jq -nc --arg module "$paid_module" '{moduleId:$module,title:"Lesson two",videoUrl:"https://example.invalid/paid.mp4",order:1,isPublished:true}')" | jq -er '.data.id')
curl -fsS "$base/api/coursemodule/course/$course" | jq -e '.data[0].videoLessons[0].videoUrl != "" and .data[1].videoLessons[0].videoUrl == ""' >/dev/null

student_session=$(curl -fsS -H 'Content-Type: application/json' -d '{"email":"smoke-test@example.invalid","password":"SmokeTest!123"}' "$base/api/auth/login")
student=$(jq -er '.data.token' <<<"$student_session")
student_refresh=$(jq -er '.data.refreshToken' <<<"$student_session")
curl -fsS -H "Authorization: Bearer $student" -H 'Content-Type: application/json' -d "$(jq -nc --arg course "$course" '{courseId:$course,paymentMethod:"Free",amount:0,phoneNumber:"",transactionId:""}')" "$base/api/payment/enroll-request" | jq -e '.data.isEnrolled == true' >/dev/null
# Enrollment promotes the student role; rotate the session before protected learning.
student_session=$(curl -fsS -H 'Content-Type: application/json' -d "$(jq -nc --arg token "$student_refresh" '{refreshToken:$token}')" "$base/api/auth/refresh-token")
student=$(jq -er '.data.token' <<<"$student_session")
curl -fsS -H "Authorization: Bearer $student" "$base/api/coursemodule/course/$course" | jq -e '.data[1].videoLessons[0].videoUrl == "https://example.invalid/paid.mp4"' >/dev/null
for lesson_id in "$lesson" "$paid_lesson"; do
  curl -fsS -H "Authorization: Bearer $student" -H 'Content-Type: application/json' -d "$(jq -nc --arg lesson "$lesson_id" '{lessonId:$lesson}')" "$base/api/progress/mark-complete" | jq -e '.data.isCompleted == true' >/dev/null
done
curl -fsS -H "Authorization: Bearer $student" "$base/api/progress/course/$course" | jq -e '.data.progressPercentage == 100' >/dev/null
cert=$(curl -fsS -H "Authorization: Bearer $student" "$base/api/progress/certificate/$course" | jq -er '.data.id')
[[ "$(status "$base/api/progress/certificate/download/$cert")" == 401 ]]
pdf=$(mktemp)
curl -fsS -H "Authorization: Bearer $student" "$base/api/progress/certificate/download/$cert" -o "$pdf"
[[ "$(head -c 4 "$pdf")" == "%PDF" ]]
rm -f "$pdf"
echo "PostgreSQL API smoke checks passed (including free enrollment, curriculum authorization, course completion and PDF certificate)."
