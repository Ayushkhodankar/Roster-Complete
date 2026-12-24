-- One local workspace per database. A null hash means the owner has not completed setup.
CREATE TABLE workspace_account (
    id INT PRIMARY KEY CHECK (id = 1),
    email VARCHAR(254) NOT NULL,
    display_name VARCHAR(80) NOT NULL,
    job_title VARCHAR(80) NOT NULL,
    company VARCHAR(100) NOT NULL,
    location VARCHAR(100) NOT NULL,
    bio VARCHAR(300) NOT NULL,
    avatar VARCHAR(12) NOT NULL,
    password_hash VARCHAR(255),
    credential_epoch BIGINT NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 0
);
INSERT INTO workspace_account(id, email, display_name, job_title, company, location, bio, avatar)
VALUES (1, 'alex@example.com', 'Alex Morgan', 'Talent Lead', 'Studio North', 'Bengaluru, India',
    'I hire designers and engineers to build tools for creative teams.', 'photo');
