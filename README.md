# LyfePulse Minimal

A small, standalone patient application based on the patient screen plans. It has e-mail/password authentication, manual blood-test entry, saved test cards, reference ranges, and a history chart. There are no roles or dependencies on the parent `Diplomamunka-LyfePulse` project.

## Requirements

- Java 17+, but 26-
- Maven 3.9+ (or use the Maven Wrapper if you add one locally)
- Node.js 18+
- Docker Desktop with Compose

## Run locally

### PowerShell
From this directory, start PostgreSQL:

```sh
docker compose up -d
```

Start the Quarkus backend in a second terminal:

```sh
cd backend
mvn quarkus:dev
```

Start the Ionic frontend in a third terminal:

```sh
cd frontend
npm install
npm start
```

Open `http://localhost:5173`. Register with an e-mail and a password of at least eight characters. The backend creates `USERS`, `TESTS`, and `RECOMMENDED_VALUES` automatically in PostgreSQL. Passwords are stored as BCrypt hashes in `USERS.password_hash`; the frontend stores only the temporary login token.

The frontend is an Ionic Angular application using standalone components and Angular Router. Run `npm run build` to create a production build or `npm start` to launch the Angular development server.

### Containerized application

The regular `docker-compose.yml` remains the database-only development setup. To run the full application stack, create a local `.env` from `.env.example`, replace the example password, then start:

```powershell
Copy-Item .env.example .env
# Edit .env and set a unique DB_PASSWORD.
docker compose -f docker-compose.app.yml up --build -d
```

Open `http://localhost:8081`. The frontend serves the application and proxies `/api` requests to the backend. The backend exposes readiness at `/q/health/ready` and Prometheus metrics at `/q/metrics`. Keep `.env` local; use a secret manager or deployment environment variables outside local development.

To run Prometheus and Grafana alongside the application:

```powershell
docker compose -f docker-compose.app.yml -f docker-compose.observability.yml up --build -d
```

Prometheus is available at `http://localhost:9090` and Grafana at `http://localhost:3000`. Grafana is provisioned with the Prometheus data source and a basic LyfePulse dashboard. Both monitoring interfaces bind to localhost only by default.

The manually triggered `Release backend` workflow publishes version-tagged frontend and backend images to GitHub Container Registry as well as the backend archive. For a deployment, log in to GHCR and set `IMAGE_NAMESPACE` (`owner/repository`), `IMAGE_TAG` (the release version), and `DB_PASSWORD`, then use:

```powershell
docker compose -f docker-compose.app.yml -f docker-compose.registry.yml up -d --no-build --pull always
```

This local Compose command mounts `gitops/dev/application.properties` into the backend container as `/work/config/application.properties`. To roll back, change `IMAGE_TAG` to the previous release and run the same command again. This Compose deployment path is operator-invoked; the GitHub release workflow does not itself deploy to a remote host. For a provisioned GCP VM and Ansible-based deployment, see the next section.

### GCP VM deployment with OpenTofu and Ansible

The repository also includes an automated single-VM deployment path. OpenTofu provisions a dedicated GCP network, restricted SSH and public HTTP firewall rules, a static IP, and an Ubuntu 24.04 VM. Ansible installs Java 17, Maven 3.9.11, Docker Engine, and the Compose plugin, then pulls and starts the versioned GHCR images. Application containers are not built on the VM. The Maven installation is available for administration/build tasks but is not needed to run the prebuilt images.

Prerequisites: a GCP project with billing enabled, the Compute Engine API enabled, OpenTofu, Google Cloud CLI, an SSH key, and Ansible on a Linux control machine. On Windows, run Ansible from WSL2 or another Linux environment. The VM defaults to `europe-west3`, machine type `e2-medium`, and a 30 GB boot disk; these are configurable. GCP resource usage may incur charges.

Run the following from the repository root in Bash/WSL:

```bash
gcloud auth application-default login
gcloud config set project YOUR_GCP_PROJECT_ID
gcloud services enable compute.googleapis.com
ssh-keygen -t ed25519 -f ~/.ssh/lyfepulse-gcp

cp infra/opentofu/gcp/terraform.tfvars.example infra/opentofu/gcp/terraform.tfvars
# Edit project_id and set allowed_ssh_cidr to your public IP with a /32 mask.
cd infra/opentofu/gcp
tofu init
tofu plan
tofu apply
tofu output -raw vm_public_ip
```

Create the local Ansible configuration and set the VM IP and release tag:

```bash
cd ../../ansible
cp inventory.ini.example inventory.ini
cp deployment.yml.example deployment.yml
cp vault.yml.example vault.yml
# Set ansible_host in inventory.ini and deployment_environment/image_tag/app_public_url in deployment.yml.
# Set a unique database password in vault.yml; add GHCR credentials only for private packages.
ansible-vault encrypt vault.yml
ansible-playbook site.yml --ask-vault-pass \
  --extra-vars @deployment.yml --extra-vars @vault.yml
```

Use the release version as `image_tag` (for example `1.0.0`) and set `app_public_url` to `http://<vm_public_ip>`. The vault database password must be at least 12 characters. For private GHCR packages, the Vault file can also contain a GitHub username and a token limited to `read:packages`; public packages need no registry credentials. Keep the Vault password outside the repository. OpenTofu state, local tfvars, inventory, deployment variables, and Vault files are git-ignored.

The playbook requires `deployment_environment` to be explicitly set to `dev` or `prod`. It copies the matching non-secret `gitops/<environment>/application.properties` file to the VM and mounts it read-only at `/work/config/application.properties` in the backend container. This uses Quarkus's standard external config directory; environment variables retain higher precedence, while database credentials remain in Ansible Vault/runtime environment variables. `APP_PUBLIC_URL` supplies the origin used by the selected config. The GHCR image is unchanged. The playbook waits for backend readiness and checks the frontend before it completes. Initially, the app is available over HTTP at `http://<vm_public_ip>`; SSH is limited to the configured source CIDR and only port 80 is publicly open. HTTPS/443 and TLS are not configured. For an update or rollback, change `image_tag` or `deployment_environment` as desired and run the Ansible command again.

To remove the GCP resources, run `tofu destroy` from `infra/opentofu/gcp`. **Back up and verify the PostgreSQL data first:** destroying or replacing the VM also removes its local Docker volume and database. For shared/production use, configure a protected remote OpenTofu state backend instead of sharing the local state file.

For a manual PostgreSQL backup, create `backups` and run:

```powershell
New-Item -ItemType Directory -Force backups
docker compose -f docker-compose.app.yml exec -T postgres pg_dump -U lyfepulse -d lyfepulse -Fc -f /tmp/lyfepulse.dump
docker compose -f docker-compose.app.yml cp postgres:/tmp/lyfepulse.dump .\backups\lyfepulse.dump
docker compose -f docker-compose.app.yml exec -T postgres rm /tmp/lyfepulse.dump
```

To validate and restore the archive into a disposable database:

```powershell
docker compose -f docker-compose.app.yml cp .\backups\lyfepulse.dump postgres:/tmp/lyfepulse.dump
docker compose -f docker-compose.app.yml exec -T postgres pg_restore --list /tmp/lyfepulse.dump
docker compose -f docker-compose.app.yml exec -T postgres createdb -U lyfepulse lyfepulse_restore_test
docker compose -f docker-compose.app.yml exec -T postgres pg_restore --exit-on-error --no-owner -U lyfepulse -d lyfepulse_restore_test /tmp/lyfepulse.dump
docker compose -f docker-compose.app.yml exec -T postgres dropdb -U lyfepulse lyfepulse_restore_test
docker compose -f docker-compose.app.yml exec -T postgres rm /tmp/lyfepulse.dump
```

Do not restore over data you need to keep. Record the restore result and time as recovery evidence; use synthetic data only.

### WSL
In WSL, the steps are similar to the PowerShell steps, but sometimes the environmental variables can get "stuck", as well as docker desktop.

In that case the sympthoms are the following:
- backend logs show `org.postgresql.util.PSQLException: Connection to localhost:55432 refused.` or `Password authentication failed for user "USERNAME"`
- frontend requests are blocked by CORS policy

In this case the real problem is that the backend application cannot reach the postgresql server running in the docker container.

First exit docker completely.

In WSL, run:
```shell
sudo service postgresql stop
docker compose up -d
```

Verify that localhost:55432 now accepts the project credentials:

```shell
PGPASSWORD=lyfepulse psql \
-h localhost \
-p 55432 \
-U lyfepulse \
-d lyfepulse \
-c "select current_user, current_database();"
```
Then start Quarkus from project root:
```shell
cd backend
unset DB_URL DB_USER DB_PASSWORD
mvn quarkus:dev
```
## Configuration

The backend uses Quarkus profiles: `application-dev.properties` supplies local database defaults and localhost CORS origins, while `application-prod.properties` requires `DB_URL`, `DB_USER`, `DB_PASSWORD`, and `APP_PUBLIC_URL` to be set in the runtime environment. Quarkus dev mode (`mvn quarkus:dev`) activates the `dev` profile automatically; packaged applications use `prod` by default. Never commit production credentials.

The non-secret deployment-specific Quarkus overrides are in `gitops/dev/application.properties` and `gitops/prod/application.properties`. Local full-stack Compose mounts the dev file. For a VM, set `deployment_environment` to `dev` or `prod` in the ignored `infra/ansible/deployment.yml`; Ansible copies that file to the VM and Compose mounts it read-only into the backend's `/work/config/` directory. Quarkus loads this external config alongside the packaged properties: system properties and container environment variables override the external file, which overrides packaged configuration. `APP_PUBLIC_URL` supplies the public origin while secrets remain in Ansible Vault/runtime environment variables. Put only non-secret settings in `gitops/`. Changing the selected file and rerunning Ansible restarts the backend with the updated configuration; the release image does not need rebuilding.

To change the frontend API URL, update `frontend/src/environments/environment.ts` for development and `environment.production.ts` for production builds.

To stop PostgreSQL:

```sh
docker compose down
```

## Backend tests and releases

Run the database-independent backend unit tests from `backend`:

```sh
mvn test
```

With PostgreSQL running, run the complete backend unit and Cucumber integration test suite:

```sh
mvn verify
```

The `Build and verify` GitHub Actions workflow builds the frontend and runs the backend unit and Cucumber integration test suite on pushes and pull requests. It also generates SPDX SBOM artifacts and scans the repository for high/critical findings. Start the `Release backend` workflow manually in GitHub Actions to create a release using the version in `backend/pom.xml`; the Quarkus application archive is attached to the release.

## AI-assisted work evidence

See [`docs/AI-REVIEW.md`](docs/AI-REVIEW.md) for the reviewed changes and their verification status. For future substantial AI suggestions, record the proposal, acceptance decision, rationale, and technical check. Do not include real credentials, patient data, or other sensitive information.
