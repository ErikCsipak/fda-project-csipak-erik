CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);

CREATE TABLE recommended_values (
    id BIGSERIAL PRIMARY KEY,
    component VARCHAR(50) NOT NULL UNIQUE,
    minimum_value DOUBLE PRECISION NOT NULL,
    maximum_value DOUBLE PRECISION NOT NULL,
    unit VARCHAR(50) NOT NULL,
    description VARCHAR(1000) NOT NULL
);

CREATE TABLE tests (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMP NOT NULL,
    created_by BIGINT NOT NULL REFERENCES users(id),
    values_json JSONB NOT NULL
);

