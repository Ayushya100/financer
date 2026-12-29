# AI-Driven Personal Finance Manager

An AI-powered personal finance management platform designed to help individuals manage their finances, understand their spending patterns, and extract meaningful insights from financial documents using Generative AI.

The platform combines traditional financial management capabilities with an independent, reusable Retrieval-Augmented Generation (RAG) engine to provide contextual, document-grounded AI experiences.

## Overview

The AI-Driven Personal Finance Manager aims to provide a centralised platform for managing personal finances, including:

- Income and expense tracking.
- Transaction and category management.
- Monthly budgets and financial goals.
- Financial dashboards and spending analytics.
- Financial document management.
- AI-powered financial insights.
- Natural language querying over uploaded financial documents.

In addition to the finance application, the project includes an independent, domain-agnostic RAG engine designed to support document-based knowledge retrieval and AI-powered question answering across multiple domains.

## Architecture

The platform follows a modular and independently deployable application architecture.

It consists of four primary applications:

| Application | Responsibility | Technology |
|---|---|---|
| `finance-web` | Personal finance frontend | Angular |
| `identity-svc` | Authentication, identity and access management | NestJS |
| `finance-api` | Core financial business logic and APIs | NestJS |
| `rag-engine` | Document ingestion, retrieval and AI orchestration | NestJS |

### High-Level Architecture

```text
                  +----------------------+
                  |      finance-web     |
                  |       Angular        |
                  +----------+-----------+
                             |
                             | REST APIs
                             |
              +--------------+--------------+
              |              |              |
              v              v              v
       +-------------+ +-------------+ +-------------+
       | identity-svc| | finance-api | | rag-engine  |
       |   NestJS    | |   NestJS    | |   NestJS    |
       +------+------+ +------+------+ +------+------+
              |              |              |
              v              v              v
       +-------------+ +-------------+ +-------------+
       | identity_db | | finance_db  | |   rag_db    |
       | PostgreSQL  | | PostgreSQL  | | PostgreSQL  |
       +-------------+ +-------------+ +-------------+
                                             |
                                          pgvector

       Shared Infrastructure:
       - Redis / BullMQ
       - S3-compatible Object Storage
       - OpenAI API
```

### Architectural Principles

- **Modular Monolith:** The finance backend is structured as a modular monolith, maintaining clear business-domain boundaries.
- **Independent Identity Service:** Authentication and identity management are handled by a separately deployable application.
- **Independent RAG Engine:** Document processing and AI-powered retrieval are isolated from finance-specific business logic.
- **Database Ownership:** Each backend application owns its database and data-access responsibilities.
- **Loose Coupling:** Applications communicate through well-defined APIs and contracts rather than accessing one another's databases.
- **Deterministic Financial Calculations:** Financial calculations and aggregations are handled by application logic and database queries, not delegated to LLMs.
- **Asynchronous Processing:** Background workloads are processed using BullMQ and Redis.

Detailed architecture and design decisions are documented under [`docs/architecture/`](docs/architecture/).

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Angular |
| Backend | NestJS |
| Workspace Management | Nx |
| Package Manager | pnpm |
| Architecture | Modular Monolith + Independent Applications |
| Primary Database | PostgreSQL |
| ORM | Drizzle ORM |
| Vector Search | PostgreSQL + pgvector |
| Background Processing | BullMQ |
| Queue Infrastructure | Redis |
| Object Storage | AWS S3 / MinIO (local development) |
| LLM Integration | OpenAI API |
| Embeddings | OpenAI Embedding Models |
| Authentication | JWT + Refresh Tokens |
| Containerisation | Docker |
| Cloud Infrastructure | AWS |
| Testing | Jest, Supertest, Angular Testing Tools |
| CI/CD | GitHub Actions |

## Repository Structure

```text
personal-finance-platform/
│
├── apps/
│   ├── finance-web/           # Angular frontend
│   ├── identity-svc/          # Identity and authentication service
│   ├── finance-api/           # Core finance backend
│   └── rag-engine/            # Independent RAG application
│
├── libs/
│   ├── shared/                # Generic shared utilities and types
│   ├── contracts/             # Application communication contracts
│   └── infrastructure/        # Reusable infrastructure utilities
│
├── infrastructure/
│   ├── docker/                # Local development infrastructure
│   ├── aws/                   # AWS deployment configuration
│   └── monitoring/            # Monitoring and observability
│
├── docs/
│   ├── architecture/          # Architecture and technical design
│   ├── decisions/             # Architecture Decision Records
│   └── api/                   # API documentation
│
├── scripts/                   # Development and automation scripts
│
├── docker-compose.yml
├── nx.json
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .env.example
├── .gitignore
└── README.md
```

## Core Application Capabilities

### 1. Personal Finance Management

The finance application provides capabilities for managing personal financial activities.

- Income and expense management.
- Transaction categorisation.
- Monthly and yearly financial summaries.
- Category-wise budgeting.
- Financial goals.
- Spending trends and analytics.
- Financial document management.

### 2. Identity and Access Management

The identity service manages application identity and authentication.

- User registration and login.
- Authentication and token management.
- Access and refresh tokens.
- Password management.
- User identity.
- Role-based access control.

### 3. Independent RAG Engine

The RAG engine provides reusable document intelligence capabilities.

- Knowledge base management.
- Document ingestion and processing.
- Text extraction and chunking.
- Embedding generation.
- Vector and hybrid search.
- Context retrieval.
- LLM-powered question answering.
- Source references and citations.
- Conversational knowledge querying.

The RAG engine is designed to remain domain-independent and can eventually be integrated with other applications beyond the finance platform.

### 4. AI-Powered Financial Insights

The AI capabilities combine deterministic financial data with contextual information retrieved from uploaded documents.

Example queries:

- What was my total spending last month?
- Which category had the highest expenses?
- Identify recurring payments from my financial records.
- Summarise my latest bank statement.
- What does my insurance policy cover?
- Explain the important terms of my loan agreement.

Financial figures are calculated using deterministic application logic, while LLMs are used for document understanding, summarisation and natural language interaction.

## Local Development Setup

### Prerequisites

Ensure the following tools are installed:

- Node.js (supported LTS version).
- pnpm.
- Docker Desktop.
- Git.

### 1. Clone the repository

```bash
git clone <repository-url>

cd personal-finance-platform
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

Update the local configuration values as required.

Never commit actual environment files or production secrets.

### 4. Start infrastructure

Start the required infrastructure services using Docker Compose:

```bash
docker compose up -d
```

Local infrastructure includes:

| Service | Port |
|---|---:|
| PostgreSQL | 5432 |
| Redis | 6379 |
| MinIO API | 9000 |
| MinIO Console | 9001 |

### 5. Run database migrations

Database migrations are managed independently by each application using Drizzle ORM.

Refer to the respective application's database configuration and migration instructions.

### 6. Start applications

Run each application independently:

```bash
# Angular frontend
pnpm nx serve finance-web

# Identity service
pnpm nx serve identity-svc

# Finance API
pnpm nx serve finance-api

# RAG engine
pnpm nx serve rag-engine
```

Application ports and environment configuration are maintained by the respective applications.

### 7. Nx workspace commands

View all projects:

```bash
pnpm nx show projects
```

Visualise application dependencies:

```bash
pnpm nx graph
```

Run tests:

```bash
pnpm nx run-many -t test
```

Build applications:

```bash
pnpm nx run-many -t build
```

## Development Guidelines

The project follows these engineering principles:

- Maintain clear application and module boundaries.
- Keep business logic independent of infrastructure concerns.
- Prefer reusable and testable components.
- Follow consistent naming conventions and coding standards.
- Validate all incoming API requests.
- Implement authentication and authorisation at appropriate boundaries.
- Use database migrations for schema changes.
- Apply tenant isolation and resource ownership checks.
- Keep financial calculations deterministic.
- Use asynchronous processing for resource-intensive operations.
- Write unit, integration and end-to-end tests.
- Document significant architectural decisions.

## Project Roadmap

The project is being developed incrementally, with an emphasis on architectural quality and practical engineering.

| Phase | Focus |
|---|---|
| 1 | Workspace and infrastructure foundation |
| 2 | Database design and migrations |
| 3 | Identity and authentication |
| 4 | Transaction management |
| 5 | Budget and financial goal management |
| 6 | Dashboard and financial analytics |
| 7 | Financial document management |
| 8 | Independent RAG engine |
| 9 | Finance and RAG integration |
| 10 | AI-powered financial insights |
| 11 | Security, testing and performance |
| 12 | AWS deployment and portfolio readiness |

## Documentation

Detailed technical documentation will be maintained separately.

| Documentation | Location |
|---|---|
| System architecture | `docs/architecture/` |
| Architecture Decision Records | `docs/decisions/` |
| API documentation | `docs/api/` |

## Project Status

<sub>Under active development</sub>

This project is being built incrementally as a production-oriented portfolio application, with a focus on backend engineering, system design, database architecture, security and practical Generative AI implementation.

---

**AI-Driven Personal Finance Manager**

*Building intelligent financial management through sound software engineering and practical AI integration.*