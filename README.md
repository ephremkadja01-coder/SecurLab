# SecurLab

**A production-grade, cloud-native Capture The Flag (CTF) and Pentest Lab platform with an AI-powered Socratic mentor.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2014-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/Library-React-61DAFB?logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Styling-TailwindCSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-005571?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Language-Python%203.12+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Cache-Redis-DC382D?logo=redis&logoColor=white)](https://redis.io/)
[![Kubernetes](https://img.shields.io/badge/Orchestration-Kubernetes-326CE5?logo=kubernetes&logoColor=white)](https://kubernetes.io/)
[![Docker](https://img.shields.io/badge/Container-Docker-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Terraform](https://img.shields.io/badge/IaC-Terraform-7B42BC?logo=terraform&logoColor=white)](https://www.terraform.io/)
[![GitHub Actions](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-2088FF?logo=github-actions&logoColor=white)](https://github.com/features/actions)

---

## Table of Contents

1. [What is SecurLab?](#what-is-securlab)
2. [The Problem We Solve](#the-problem-we-solve)
3. [Core Concepts and Design Pillars](#core-concepts-and-design-pillars)
4. [System Architecture](#system-architecture)
5. [Technology Stack](#technology-stack)
6. [Repository Structure (Monorepo)](#repository-structure-monorepo)
7. [The Lab Lifecycle (Step-by-Step)](#the-lab-lifecycle-step-by-step)
8. [AI Mentor Design (Socratic Method)](#ai-mentor-design-socratic-method)
9. [Security and Zero-Trust Isolation](#security-and-zero-trust-isolation)
10. [API Specification](#api-specification)
11. [Local Development Setup](#local-development-setup)
12. [Production Deployment](#production-deployment)
13. [Documentation](#documentation)
14. [The Team](#the-team)
15. [License](#license)

---

## What is SecurLab?

SecurLab is not a simple tutorial website. It is an **enterprise-grade SaaS platform** designed for offensive cybersecurity training. It allows developers, students, and security enthusiasts to practice on real, intentionally vulnerable web applications in a safe, legal, and isolated environment.

The platform provides:
- A catalog of progressive labs covering common web vulnerabilities (SQL injection, XSS, broken authentication, IDOR, command injection, file upload, CSRF, SSRF, etc.).
- On-demand, ephemeral sandbox environments orchestrated with Kubernetes.
- A global scoreboard with dynamic scoring, badges, and progression tracking.
- An integrated AI assistant that acts as a Socratic mentor, guiding users with progressive hints without ever revealing the solution.

The name **SecurLab** reflects the core mission: a laboratory for security practice. The platform is built with a monorepo architecture to support high scalability, continuous integration, and a clean separation between the control plane (trusted) and the sandbox plane (untrusted).

---

## The Problem We Solve

Learning offensive cybersecurity requires hands-on practice. However, several barriers exist:
- **Complexity:** Building a local pentest lab (virtual machines, vulnerable apps, networking) is time-consuming and error-prone for beginners.
- **Legality:** Attacking real systems without authorization is illegal. Learners need a safe, legal sandbox.
- **Lack of Guidance:** Many platforms provide solutions or walkthroughs, which encourages copy-pasting instead of developing reasoning skills.
- **Cost and Language:** Existing platforms are often expensive, English-only, or not adapted to francophone and African contexts.

SecurLab addresses these issues by providing a one-click lab environment, a strict pedagogical rule (never give the answer), and a francophone-first experience with AI-driven mentorship.

---

## Core Concepts and Design Pillars

The platform is built on three fundamental pillars:

### 1. Ephemeral Sandboxes (Kubernetes)
When a user starts a lab, the platform spins up a dedicated, isolated container running the vulnerable application. This instance is unique to the user and is destroyed after a predefined duration (60 minutes by default), upon flag validation, or on manual stop. This ensures resource efficiency and prevents cross-user contamination.

### 2. Dynamic Flags (Anti-Cheat)
The flag (the secret token used to validate a challenge) is generated randomly at the exact moment the lab instance is created. It is injected into the vulnerable application's database or filesystem. This makes it impossible for users to share flags on public forums or GitHub. The reference flag stored in the lab's `metadata.json` is never exposed to the frontend or the AI assistant.

### 3. Progressive AI Hints (Socratic Method)
The AI assistant is designed to never provide the direct solution. It uses a Socratic approach: asking guiding questions, suggesting areas to investigate, and providing progressive hints (three levels). The AI has access to the lab context (category, objectives) but not to the flag or the exact exploit code. This trains users to think like hackers rather than copy-paste solutions.

---

## System Architecture

The platform follows a microservices architecture with a strict separation between the trusted control plane and the untrusted sandbox plane.

```mermaid
flowchart TD
    subgraph client["Client Layer"]
        User((User Browser))
        UI[Next.js Frontend]
    end

    subgraph control["Control Plane - Trusted Network"]
        API[FastAPI Core Backend]
        AI[FastAPI AI Microservice]
        DB[(PostgreSQL)]
        Redis[(Redis Cache)]
        LLM[External LLM API]
    end

    subgraph sandbox["Sandbox Plane - Kubernetes Cluster - Untrusted Network"]
        direction TB
        Lab1[Lab Pod: SQLi-1]
        Lab2[Lab Pod: XSS-1]
        Lab3[Lab Pod: CSRF-1]
    end

    User -->|HTTPS| UI
    UI -->|REST / JWT| API
    API -->|Internal token| AI

    API -->|Read/Write| DB
    API -->|Queue / Rate Limit| Redis
    API -->|K8s API| sandbox

    AI -->|Prompt + Context| LLM
    AI -->|Fetch Metadata| DB

    sandbox -.->|Zero-Trust NetworkPolicy| control
```

**Data Flow Description:**

1. The user interacts with the Next.js frontend, which communicates with the FastAPI backend via REST API using JWT tokens.
2. The backend handles authentication, user profiles, flag validation, score calculation, and orchestration of lab instances.
3. For AI hints, the authenticated backend calls the AI microservice, which adds a strict system prompt and queries an external LLM provider. The browser must not call the AI service directly.
4. The backend communicates with the Kubernetes API to create, isolate, and destroy lab pods. Each lab runs in its own namespace with strict NetworkPolicy rules.
5. PostgreSQL stores persistent data (users, scores, lab metadata). Redis handles caching, rate-limiting, and queues.
6. The sandbox plane is completely isolated from the control plane. Lab pods cannot reach the database, the API, or the internet.

---

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| Frontend | Planned: Next.js 14, React, TypeScript, TailwindCSS | User interface, dashboard, scoreboard, lab pages |
| Backend API | Python 3.12+, FastAPI, SQLAlchemy, Pydantic | Authentication, REST API, AI proxy |
| AI Microservice | Python, FastAPI, OpenAI/Mistral API | Socratic hints, conversational guidance |
| Database | PostgreSQL 15 | Relational data: users, labs, submissions, scores |
| Cache / Queue | Redis | Caching, rate-limiting, asynchronous job queues |
| Orchestration | Kubernetes manifests for the control plane | API and AI deployment; lab lifecycle is planned |
| Containerization | Docker, Docker Compose | Local development, image building |
| Infrastructure as Code | Kubernetes manifests (control plane only) | API and AI service deployment configuration |
| CI/CD | GitHub Actions | Automated testing, building, and deployment |
| Perimeter Protection | Cloudflare (WAF, CDN) | DDoS protection, traffic filtering |
| Monitoring | Prometheus, Grafana | Cluster and application monitoring |

---

## Repository Structure (Monorepo)

The repository is organized as a monorepo to facilitate code sharing, consistent tooling, and atomic changes across services.

```text
securlab/
│
├── apps/                      # Main applications
│   ├── web/                   # Planned frontend (not implemented yet)
│   ├── api/                   # FastAPI backend (auth, database, AI proxy)
│   └── ai-assistant/          # FastAPI AI microservice (LLM proxy)
│
├── packages/                  # Shared code
│   ├── ui/                    # Reusable React components
│   └── types/                 # Shared TypeScript types (User, Challenge, Flag)
│
├── infra/                     # Infrastructure as Code
│   ├── terraform/             # Planned cloud provisioning
│   ├── kubernetes/            # Control-plane manifests; lab orchestration not implemented
│   └── docker/                # Base Dockerfiles for microservices
│
├── labs/                      # Vulnerable applications (Targets)
│   ├── sqli-1/                # SQL Injection lab
│   │   ├── src/               # Vulnerable application code
│   │   ├── Dockerfile         # Build instructions
│   │   └── metadata.json      # Challenge config (points, description, reference flag)
│   ├── xss-1/                 # XSS lab
│   └── ...
│
├── docs/                      # Technical documentation
│   ├── CAHIER_FONCTIONNEL.md  # Product requirements
│   ├── CAHIER_TECHNIQUE.md    # Architecture specifications
│   ├── CAHIER_OPERATIONNEL.md # Roles and methodology
│   └── THREAT_MODEL.md        # Security analysis and escape prevention
│
├── .github/                   # CI/CD
│   └── workflows/             # GitHub Actions pipelines
│
├── docker-compose.dev.yml     # Local development stack
├── .env.example               # Environment variables template
├── .gitignore
└── README.md
```

---

## The Lab Lifecycle (Step-by-Step)

1. **Request:** The user clicks "Start Lab" on the Next.js frontend. The frontend sends a `POST /api/v1/labs/{lab_id}/start` request to the FastAPI backend.
2. **Orchestration:** The backend verifies the user's quotas (e.g., one active lab for the free tier). It then sends a command to the Kubernetes API to create a new Pod in an isolated namespace.
3. **Flag Generation:** The backend generates a random flag (e.g., `SECURLAB{a8f9...}`), injects it into the lab's database, and returns the unique URL (e.g., `https://lab-user123.securlab.com`) to the frontend.
4. **Exploitation:** The user attacks the application. If stuck, they query the authenticated core API at `POST /api/v1/ai/hint`. The AI responds with a theoretical hint, not the answer.
5. **Validation:** The user finds the flag and submits it via `POST /api/v1/flags/submit`.
6. **Destruction:** Upon validation, the backend updates the user's score in PostgreSQL and immediately sends a command to Kubernetes to destroy the Pod, freeing up resources.

The lab lifecycle and inactive-container cleanup are planned; they are not implemented in this repository yet.

---

## AI Mentor Design (Socratic Method)

The AI assistant is a dedicated microservice with strict guardrails:

- **System Prompt:** The AI is instructed to never reveal the flag or the complete solution. It must ask guiding questions and provide progressive hints.
- **Context:** The AI receives the lab category, objectives, and the user's current hint level. It does not have access to the flag or the exact exploit code.
- **Progressive Hints:** Three levels of hints are available:
  - Level 1: General orientation (e.g., "Have you inspected the page source?").
  - Level 2: Technical direction (e.g., "Look at how the form sends data. Are special characters filtered?").
  - Level 3: Precise hint (e.g., "Try using a single quote in the username field to trigger an SQL error.").
- **Guardrails:** The AI refuses to provide the flag or the full solution, even if the user attempts prompt injection. Out-of-scope requests (e.g., attacking real targets) are rejected.
- **Post-Resolution Mode:** After the user solves the lab, the AI can explain the vulnerability in detail and answer questions.

---

## Security and Zero-Trust Isolation

Because the platform hosts intentionally vulnerable applications, security is paramount. A container escape could compromise the entire platform.

- **Zero-Trust Networking:** Kubernetes `NetworkPolicy` denies all ingress and egress traffic by default. Lab pods cannot communicate with the database, the API, or each other.
- **Non-Root Containers:** All lab pods run as non-root users with restricted Linux capabilities and seccomp/AppArmor profiles.
- **Resource Quotas:** Strict CPU, memory, and storage limits per pod to prevent crypto-mining or DDoS attacks originating from a lab.
- **Dynamic Flags:** The flag is generated at runtime and injected into the lab. The reference flag in `metadata.json` is never exposed.
- **AI Guardrails:** The AI microservice filters input and output to prevent prompt injection and solution leakage.
- **Secrets Management:** No API keys or credentials are stored in the code. Environment variables and a secrets manager are used.
- **Audit Logging:** All actions (lab start, flag submission, AI queries) are logged for security analysis.

---

## API Specification

The FastAPI interactive documentation is available at `http://127.0.0.1:8000/docs` when the backend is running.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Authenticate user and return JWT token. |
| `GET` | `/api/v1/users/me` | Retrieve current user profile and score. |
| `GET` | `/api/v1/labs` | List all available labs (filterable by category/difficulty). |
| `POST` | `/api/v1/labs/{lab_id}/start` | Spin up a new isolated lab instance. |
| `POST` | `/api/v1/labs/{lab_id}/stop` | Manually destroy the lab instance. |
| `POST` | `/api/v1/flags/submit` | Validate a flag and update the scoreboard. |
| `GET` | `/api/v1/scoreboard` | Fetch global, country, and period-based rankings. |
| `POST` | `/api/v1/ai/hint` | Send a message to the AI mentor and get a hint. |

Example flag submission request:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/flags/submit \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -d '{"instance_id": "<LAB_INSTANCE_UUID>", "flag": "SECURLAB{...}"}'
```

---

## Local Development Setup

### Prerequisites

- Docker and Docker Compose
- Node.js 20 or newer
- Python 3.12 or newer
- A Kubernetes cluster (optional for local testing; Minikube or K3s recommended)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/securlab.git
cd securlab
```

### 2. Environment variables

```bash
cp .env.example .env
# Edit .env and add your LLM API key and database credentials
```

### 3. Start the local stack

```bash
docker compose -f docker-compose.dev.yml up --build -d
```

- Backend API: `http://localhost:8000/docs`
- AI Microservice: interne au réseau Compose, endpoint de santé `http://ai-assistant:8000/healthz`

Le Compose de développement démarre les services frontend, API, IA, PostgreSQL et Redis. Le schéma
de développement est créé au démarrage de l’API. Configure `LLM_API_KEY` pour activer les indices IA.

The AI microservice contract, configuration, and security boundaries are documented in [apps/ai-assistant/README.md](apps/ai-assistant/README.md).
It also provides `POST /v1/recommendations` for explainable, adaptive next-lab suggestions using the catalog and learner progress supplied by the authenticated backend.

### 4. Development workflow

**Frontend:**

```bash
cd apps/web
npm install
npm run dev
```

**Backend (FastAPI):**

```bash
cd apps/api
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**AI Service:**

```bash
cd apps/ai-assistant
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
```

---

## Production Deployment

The Kubernetes control-plane manifests and their prerequisites are documented in
[infra/kubernetes/control-plane/README.md](infra/kubernetes/control-plane/README.md). They expect
managed PostgreSQL and Redis endpoints, published API/AI images, a secret named `securlab-runtime`,
ingress-nginx, and a TLS certificate. The repository does not yet contain Terraform modules or an
automated production deployment workflow.

---

## Documentation

For detailed design decisions and threat modeling, refer to the `docs/` directory:

- [Functional Requirements](docs/CAHIER_FONCTIONNEL.md)
- [Technical Architecture](docs/CAHIER_TECHNIQUE.md)
- [Operational Roles](docs/CAHIER_OPERATIONNEL.md)
- [Threat Model](docs/THREAT_MODEL.md) *(to be created)*

---

## The Team

SecurLab is built by a dedicated team of three engineers:

| Role | Name | Focus Area |
| :--- | :--- | :--- |
| Lead Architect and DevOps | Ephrem | Infrastructure (Kubernetes, Terraform), CI/CD, FastAPI orchestrator, AI microservice |
| Security Engineer | Abdou | Threat modeling, QA, lab exploitation design, write-ups, AI prompt guardrails |
| Frontend and Sandbox Developer | Sidick | Next.js UI/UX, component library, vulnerable application development (PHP/Node.js) |

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

*Built for the cybersecurity community.*
