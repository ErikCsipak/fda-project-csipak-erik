# AI-assisted change review

| Suggestion | Decision and rationale | Verification |
|---|---|---|
| Add Quarkus readiness and Prometheus metrics endpoints for container operations. | Accepted; these provide concrete health and telemetry signals required for deployment and observability. | `mvn -B test`, `mvn -B package -DskipTests`, and live container checks passed; readiness reported the database healthy and Prometheus scraped the backend successfully. |
| Build and release frontend/backend containers, and add an operator-controlled image-version rollback path. | Accepted; immutable version tags let an operator select a release and return to a prior one without changing application code. | Frontend production build, application image builds, live API registration/test-create/list, frontend HTTP 200, Grafana health, and Compose configuration checks passed. GH Actions release execution and GHCR pull/rollback remain untested. |
| Add a Grafana dashboard and PostgreSQL backup/restore instructions. | Accepted as a minimal starting point; the dashboard reports scrape health and request rate, while the README documents a manual backup and restore workflow. | Prometheus and Grafana started and reported healthy; PostgreSQL archive was created, restored into a disposable database, and the restored users table was queried successfully. |

## General AI usage
I also used the university provided AI copilot subscription to delegate coding to, while the main idea and architectural built up remained mine. 
Copilot helped me in preparing the application in ionic angular, since I was not that experienced with ionic, and also helped me build
the infrastructure around the application. Tools like Ansible, Prometheus-Grafana, Trivy were coded by AI, while the purpose was provided by me.
What the copilot AI did was not always in sync with my ideas, so while the correctness of its implementation was not problematic, often I had to chisel the
codebase to my liking.