# Infrastructure, Ops és CI/CD

## IaC és futtatási környezet

A projekt alkalmazás-stackjét Dockerfile-ok és Docker Compose konfigurációk írják le. A GCP-alapú VM infrastruktúra OpenTofu-val, a VM konfigurációja és alkalmazástelepítése Ansible-lel kezelhető. Kubernetes/Helm konfiguráció nincs a repóban.

- `docker-compose.yml`: helyi fejlesztéshez PostgreSQL adatbázis.
- `docker-compose.app.yml`: teljes alkalmazás-stack PostgreSQL-lel, backenddel és frontenddel. Health checkek és `restart: unless-stopped` szabályok vannak beállítva.
- `docker-compose.registry.yml`: a Compose szolgáltatások helyi build helyett a GitHub Container Registryből letöltött image-eket használják. A namespace-t és image taget környezeti változókból kapja.
- `docker-compose.observability.yml`: Prometheus és Grafana szolgáltatások hozzáadása.
- `backend/Dockerfile`: többfázisú Maven build, Java 17 runtime és nem root `app` felhasználó.
- `frontend/Dockerfile`: Node.js alapú Angular build, majd a statikus fájlok kiszolgálása Nginx-szel.
- `infra/opentofu/gcp/`: dedikált GCP VPC és subnet, tűzfalszabályok, statikus külső IP és Ubuntu 24.04 LTS Compute Engine VM deklaratív konfigurációja.
- `infra/ansible/`: a VM előkészítése, Java 17/Maven és Docker Engine/Compose telepítése, valamint a kiadott GHCR image-ek indítása.
- `gitops/dev/application.properties` és `gitops/prod/application.properties`: nem titkos, környezetenkénti Quarkus beállítások.

A teljes stack helyi indításához `.env` fájl szükséges az `.env.example` alapján. A jelszót egyedi értékre kell cserélni; éles környezetben a titkokat deployment környezeti változókból vagy secret managerből kell átadni.

## GCP VM telepítés

Az OpenTofu és Ansible konfiguráció GCP projektet használ, a VM Ubuntu 24.04 LTS alapú. A projektnek aktív billinggel kell rendelkeznie, és a Compute Engine API-nak engedélyezve kell lennie. A fejlesztői gépen OpenTofu, Google Cloud CLI, Ansible és SSH-kulcs szükséges; Windows esetén az Ansible vezérlőoldali futtatásához WSL2 vagy más Linux környezet használható.

Az OpenTofu alapértelmezésben `europe-west3` régiót, `europe-west3-a` zónát, `e2-medium` VM-et és 30 GB-os lemezt használ; ezek a `infra/opentofu/gcp/terraform.tfvars` fájlban módosíthatók. A `allowed_ssh_cidr` értékét szűkítsd a saját nyilvános IP-címedre, például `/32` maszkkal. A tűzfal az SSH-t csak erről a tartományról engedi, HTTP-t a 80-as porton nyilvánosan; a PostgreSQL és monitoring portok nincsenek kitéve. HTTPS/443 nincs megnyitva, amíg nincs TLS-konfiguráció.

Példa Bash/WSL parancsok:

```bash
gcloud auth application-default login
gcloud config set project YOUR_GCP_PROJECT_ID
gcloud services enable compute.googleapis.com
ssh-keygen -t ed25519 -f ~/.ssh/lyfepulse-gcp

cp infra/opentofu/gcp/terraform.tfvars.example infra/opentofu/gcp/terraform.tfvars
# Állítsd be a project_id és allowed_ssh_cidr értékeket.
cd infra/opentofu/gcp
tofu init
tofu fmt -check
tofu validate
tofu plan
tofu apply
tofu output
```

Ezután másold az Ansible inventory és deployment példafájlokat a git által figyelmen kívül hagyott helyi fájlokra, majd állítsd be a VM IP-címét és a release-t:

```bash
cd ../../ansible
cp inventory.ini.example inventory.ini
cp deployment.yml.example deployment.yml
cp vault.yml.example vault.yml
# Az inventory.ini ansible_host értékét a tofu output vm_public_ip címére állítsd.
# A deployment.yml deployment_environment értéke dev vagy prod legyen,
# image_tag egy létező release-verzió, app_public_url pedig http://<vm_public_ip>.
ansible-vault encrypt vault.yml
ansible-playbook site.yml --ask-vault-pass \
  --extra-vars @deployment.yml --extra-vars @vault.yml
```

A Vault fájlban adj meg legalább 12 karakteres egyedi adatbázis-jelszót. Ha a GHCR image-ek privátak, adj meg egy GitHub felhasználónevet és csak `read:packages` jogosultságú tokent is; publikus image-eknél ezek üresen hagyhatók. A Vault fájlt és annak jelszavát ne commitold. Az Ansible az érzékeny `.env` fájlt csak a VM-en, root tulajdonossal és `0600` jogosultsággal hozza létre; a GHCR-hitelesítést a pull után kijelentkezéssel eltávolítja.

Az Ansible a GHCR-ből lehúzza a verziózott frontend- és backend-image-eket, majd a Compose stacket build nélkül indítja el. Kötelező a `deployment_environment` explicit kiválasztása (`dev` vagy `prod`): a playbook előbb ellenőrzi a kiválasztást és a megfelelő `gitops/<environment>/application.properties` fájl meglétét, majd átmásolja a VM-re. A fájl a backendben `/work/config/application.properties` útvonalon, csak olvasható kötetként jelenik meg; ez a Quarkus standard külső konfigurációs könyvtára. Így a GHCR image változatlan marad. A Java system property-k és a konténer környezeti változói magasabb prioritásúak a külső konfigurációs fájlnál, amely viszont felülírja az image-be csomagolt alapkonfigurációt. Az `APP_PUBLIC_URL` adja meg a CORS engedélyezett publikus eredetét, az adatbázis-jelszó és más titok pedig továbbra is Ansible Vaultból/runtime környezeti változókból származik. A `gitops/` fájlok csak nem titkos beállításokat tartalmazhatnak.

A helyi teljes Compose-stack alapértelmezésben a `gitops/dev/application.properties` fájlt csatolja. A GCP VM-en az Ansible a kiválasztott fájlt az alkalmazáskönyvtárba másolja és beállítja a Compose mountot. A beállítás módosításához szerkeszd a megfelelő környezeti fájlt, majd futtasd újra az Ansible playbookot; a backend konténer újrakészül a beállítással, image rebuild nélkül. A telepítés végén ellenőrzi a backend readiness endpointját és a frontend HTTP-válaszát. Az alkalmazás a `http://<vm_public_ip>` címen érhető el. A Docker Compose helyi fejlesztői alapértelmezett frontend portja továbbra is 8081; a VM-en az Ansible a portot 80-ra állítja. A VM-re telepített Maven nincs használatban a kiadott image-ek futtatásakor, de elérhetővé teszi a build eszközt a későbbi adminisztratív feladatokhoz.

Új verzió telepítéséhez módosítsd a helyi `deployment.yml` `image_tag` értékét, és futtasd újra az Ansible playbookot; rollbackhez állítsd vissza az előző tagre, majd futtasd újra. Az infrastruktúra eltávolítása vagy a VM-et újralétrehozó módosítás előtt készíts és ellenőrizz adatbázis-backupot: a `tofu destroy` törli a VM-et és annak Docker volume-jait, így az azon tárolt PostgreSQL-adatbázist is.

A példa helyi OpenTofu state-et használ, ami gitignore-ban van. Csapat- vagy éles használathoz állíts be megfelelő hozzáférés-védelemmel és verziókezeléssel rendelkező távoli state backend-et. A GCP-erőforrások futtatása költségekkel járhat; a tényleges díj a régiótól, géptípustól, lemeztől és hálózathasználattól függ.

## Ops és megfigyelhetőség

- A backend Quarkus readiness health checkje a `/q/health/ready` útvonalon érhető el.
- A Prometheus-metrikák útvonala `/q/metrics`; az `ops/prometheus.yml` 15 másodpercenként scrape-eli a `backend:8080` célt.
- A Grafana Prometheus adatforrással és előre konfigurált LyfePulse dashboarddal indul. A monitoring felületek alapértelmezés szerint csak localhoston érhetők el.
- A README 99%-os, gördülő 7 napos scrape-elérhetőséget jelöl kezdeti SLO-javaslatként; ez nem mért vagy elért rendelkezésre állási érték.
- A PostgreSQL backup és restore dokumentált, de kézi folyamat: `pg_dump` egyedi formátumú archívumot készít, majd az archívum visszaállítása tesztelhető egy külön adatbázisban.

## CI/CD és image-ek

### Build és ellenőrzés

`.github/workflows/build-backend.yml` (`Build and verify`) push és pull request eseményre fut:

- Frontend: Node.js 20, `npm ci`, majd `npm run build`.
- Backend: Java 17, PostgreSQL 16 szolgáltatás, majd `mvn -B verify` (egység- és integrációs tesztek).
- Mindkét komponenshez SPDX JSON SBOM készül.
- Trivy fájlrendszer-vizsgálat HIGH/CRITICAL súlyosságra készít JSON riportot, amit artifactként feltölt. A `exit-code: '0'` beállítás miatt a találatok önmagukban nem állítják le a workflow-t.

### Release és telepítés

`.github/workflows/release-backend.yml` manuálisan indítható. A `backend/pom.xml` verziójából készít backend-archívumot, majd a backend- és frontend-image-et verziótaggel publikálja a GitHub Container Registrybe (GHCR). Végül GitHub Release-t hoz létre az archívummal.

A GitHub release workflow nem telepít automatikusan távoli hostra. A telepítés operátori indítású: helyi Compose használatakor az operátor adja meg az `IMAGE_NAMESPACE`, `IMAGE_TAG` és `DB_PASSWORD` változókat, GCP VM esetén pedig az OpenTofu/Ansible eljárással telepíthet. Visszaállításkor a kívánt korábbi image taget kell megadni, majd újraindítani a Compose stacket vagy futtatni az Ansible playbookot.
