# Kubernetes Deployment Script for Readers Haven

$secretManifest = "k8s-manifests/auth-secrets.local.yml"
if (!(Test-Path $secretManifest)) {
  Write-Error "Create $secretManifest from auth-secrets.local.example and fill in real secret values first."
  exit 1
}

Write-Host "Applying namespaces..."
kubectl apply -f k8s-manifests/namespaces.yml
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Applying local application secrets..."
kubectl apply -f $secretManifest -n readers-haven
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Applying all Kubernetes manifests..."
kubectl apply -f k8s-manifests/
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Deployment script finished. To check the status, run:"
Write-Host "kubectl get pods -n readers-haven -w"

Write-Host ""
Write-Host "To restart all deployments, run:"
Write-Host "kubectl rollout restart deployment --all -n readers-haven"
