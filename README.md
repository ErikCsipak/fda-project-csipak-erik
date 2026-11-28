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

The backend defaults to `jdbc:postgresql://localhost:55432/lyfepulse`, user `lyfepulse`, password `lyfepulse`. Override `DB_URL`, `DB_USER`, `DB_PASSWORD`, and `CORS_ORIGINS` as environment variables if needed. To change the frontend API URL, update `frontend/src/environments/environment.ts` for development and `environment.production.ts` for production builds.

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

The `Build backend` GitHub Actions workflow runs this build and test suite on pushes and pull requests. Start the `Release backend` workflow manually in GitHub Actions to create a release using the version in `backend/pom.xml`; the Quarkus application archive is attached to the release.
