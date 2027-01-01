CREATE DATABASE identity_db;
CREATE DATABASE finance_db;
CREATE DATABASE rag_db;

\connect identity_db
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

\connect rag_db
CREATE EXTENSION IF NOT EXISTS vector;
