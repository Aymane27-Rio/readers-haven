# 📚 Readers Haven

Readers Haven is a full-stack web application for book lovers — allowing users to explore, review, and share their favorite reads within a simple, modern interface.  
The project uses **React + Vite** for the frontend, **Node.js + Express + MongoDB** for the backend, and **Docker + Kubernetes** for local orchestration on Docker Desktop.
This project was the result of a collaboration between Aymane Benmessaoud and Abdelilah Ikbi.

## Features
- Browse and discover a curated book library
- Add, edit, and review books
- Email/password authentication (SMTP password reset when configured)
- Optional Google login
- React SPA with a clean, Goodreads-inspired UI
- API served through a single gateway

---

## Tech Stack
| Layer     | Technology                          |
|----------|--------------------------------------|
| Frontend | React, Vite, TailwindCSS            |
| Backend  | Node.js, Express                    |
| Services | Auth, Books, Orders, Inventory      |
| Database | MongoDB                             |
| Gateway  | Node.js reverse proxy               |
| DevOps   | Docker, Kubernetes (Docker Desktop) |

---

## Prerequisites

- **OS**: Ubuntu/Linux or Windows
- **Node.js**: v26 (matches CI and the service container image; see `.nvmrc`)
- **Docker Engine** (Docker Desktop on Windows)
- **Kubernetes cluster and `kubectl`** when deploying the manifests
- **PowerShell** only when using the `.ps1` helper scripts

---

## Environment & Secrets Overview

Configuration is provided through environment variables and Kubernetes ConfigMaps. Keep credentials in ignored local files or a secret manager; do not commit them to manifests.

- **Local auth-service environment**
  - Location: ./.env (ignored by Git)
  - Example:

    ~~~bash
    JWT_SECRET=replace-with-a-unique-generated-value
    NODE_ENV=development
    FRONTEND_URL=http://localhost:32173
    OAUTH_CALLBACK_BASE=http://localhost
    # Optional for production sign-up protection:
    RECAPTCHA_SECRET=your-private-recaptcha-secret
    # Optional provider sign-in:
    GOOGLE_CLIENT_ID=your-google-oauth-client-id
    GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
    ~~~

  - Generate a strong JWT key with openssl rand -hex 64. Use a different value for each environment.

- **Frontend environment**
  - Location: ./frontend/.env.local
  - Example:

    ~~~bash
    VITE_API_BASE=http://localhost/api
    VITE_UPLOADS_BASE=http://localhost
    VITE_RECAPTCHA_SITE_KEY=your-public-recaptcha-site-key
    ~~~

  - The site key is public frontend configuration. Keep the matching RECAPTCHA_SECRET private on the server.

- **Kubernetes ConfigMap**
  - File: k8s-manifests/config.yml
  - Contains non-secret settings and the public VITE_RECAPTCHA_SITE_KEY.
  - Set the site key there when enabling production sign-up.

- **Kubernetes Secret**
  - No credentials are stored in the tracked ConfigMap.
  - Copy the template to the ignored local manifest, then replace its placeholders:

    ~~~bash
    cp k8s-manifests/auth-secrets.local.example k8s-manifests/auth-secrets.local.yml
    ~~~

  - Put a newly generated JWT_SECRET and the private RECAPTCHA_SECRET in this file. Add OAuth credentials only when those providers are configured.
  - Only the auth-service pod receives this Secret; other workloads do not mount it.
  - Apply the secret after creating the namespace and before the workloads:

    ~~~bash
    kubectl apply -f k8s-manifests/namespaces.yml
    kubectl apply -f k8s-manifests/auth-secrets.local.yml -n readers-haven
    kubectl apply -f k8s-manifests/
    ~~~

  - deploy-k8s.ps1 now checks for and applies the local secret before the workloads.
  - Production sign-up fails closed if RECAPTCHA_SECRET is missing. The development bypass marker is accepted only outside production.
  - Production password reset requires an HTTPS `FRONTEND_URL` and `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in the auth-service environment. Add the SMTP values to the ignored local Secret file using the commented template in `k8s-manifests/auth-secrets.local.example`. Without these settings, `/api/auth/forgot` returns HTTP 503 without creating a token.
  - The production endpoint emails a one-hour reset link and never returns its token. Only a SHA-256 hash of the token is stored in MongoDB. In explicit `development` or `test` mode, the endpoint returns a reset link for local use without SMTP.
  - A credential that was committed should be treated as exposed. Rotate it in the running environment; changing the repository file does not remove it from Git history. After updating the key, restart the workloads so they all use the same value. Existing sessions signed with the old key will need to sign in again.

---

## Running the Stack with Kubernetes (Recommended)

This starts the **entire** application (frontend + all backend services + MongoDB).

1. **Clone the repository**

   ```bash
   git clone https://github.com/Aymane27-Rio/readers-haven.git
   cd readers-haven
   ```

2. **Install frontend dependencies**

   ```bash
   cd frontend
   npm install
   cd ..
   ```

3. **Prepare local deployment secrets**

   Before deploying, copy the ignored local Secret template and replace its placeholders. Generate a fresh JWT key with openssl rand -hex 64. Configure the public reCAPTCHA site key in the ConfigMap and its private secret in the local Secret file. See Environment & Secrets Overview above for the exact paths and apply order.

4. **Start Docker Desktop (Kubernetes ON)**

5. **Build Docker images**

   From the repo root in PowerShell:

   ```bash
   ./build-images.ps1
   ```

6. **Deploy Kubernetes manifests**

   ```bash
   ./deploy-k8s.ps1
   # or:
   # kubectl apply -f k8s-manifests/
   ```

7. **Check that everything is running**

   ```bash
   kubectl get pods -n readers-haven
   ```

   All pods should show `Running`.

8. **Open the app**

   - Frontend: http://localhost:32173/
   - Gateway: http://localhost/

   The frontend uses the gateway for all API calls.

---

## Frontend-Only Development (Optional)

If someone wants to work **only on the UI** and you already have the K8s cluster up:

```bash
cd frontend
npm install   # if not done yet
npm run dev
```

Then open: http://localhost:5173

The Vite dev server proxies API calls directly to `http://localhost/api` (the gateway running in Kubernetes), so as long as the cluster is running, the frontend will behave like the real app.

---

## Useful Commands

- **Check pod status**

  ```bash
  kubectl get pods -n readers-haven
  ```

- **Restart all deployments**

  ```bash
  kubectl rollout restart deployment --all -n readers-haven
  ```

- **View logs for auth-service**

  ```bash
  kubectl logs deployment/auth-service -n readers-haven
  ```

---

## Monitoring & Observability

- **Prometheus (metrics & alerts)**
  - Namespace: `monitoring`
  - Service: `prometheus`
  - Port-forward locally:

    ```bash
    kubectl -n monitoring port-forward svc/prometheus 9090:9090
    ```

  - UI: http://localhost:9090
  - Config & scrape rules live in `k8s-manifests/monitoring.yml` under the `prometheus-config` and `prometheus-rules` ConfigMaps.

- **Grafana (dashboards)**
  - Namespace: `monitoring`
  - Service: `grafana`
  - Port-forward locally:

    ```bash
    kubectl -n monitoring port-forward svc/grafana 3000:3000
    ```

  - UI: http://localhost:3000
  - Default credentials (local only): `admin` / `admin`
  - The Prometheus datasource and the **Readers Haven Overview** dashboard are provisioned via the `grafana-datasources` and `grafana-dashboards` ConfigMaps in `k8s-manifests/monitoring.yml`.

- **How to test alerts (locally)**
  - Ensure the monitoring stack is running:

    ```bash
    kubectl get pods -n monitoring
    ```

  - Port-forward Alertmanager (optional UI):

    ```bash
    kubectl -n monitoring port-forward svc/alertmanager 9093:9093
    ```

  - View alerts:
    - Prometheus Alerts page: http://localhost:9090/alerts
    - Alertmanager UI: http://localhost:9093

  - Example triggers:
    - **PodRestarts**: delete a pod in the `readers-haven` namespace and watch the restart alert fire:

      ```bash
      kubectl delete pod <pod-name> -n readers-haven
      ```

    - **HighErrorRate**: send repeated requests to an endpoint that returns errors (for example, a non-existent route) using `curl` or a simple load script until the `HighErrorRate` alert appears.

---
