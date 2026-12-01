
# 🚨 ResQNet (ResQAI) — Agentic AI Disaster Response & Relief Management Platform

An AI-powered, full-stack disaster management platform built with **Python, FastAPI, PostgreSQL, SQLAlchemy, LangGraph, LangChain, NVIDIA AI, RAG, and Streamlit**.

ResQNet connects citizens, volunteers, NGOs, shelter managers, coordinators, and administrators through a unified disaster-response system. The platform combines AI-assisted relief planning, human-in-the-loop approvals, resource allocation, disaster tracking, and document intelligence.

> **Project Status:** Functional Local MVP | 180 Automated Tests Passing | Cloud Deployment Planned

---

## ✨ Key Features

### 🤖 Agentic AI Supervisor (LangGraph)

- LangGraph-based AI Supervisor for disaster-response workflows.
- Specialized agents for relief-request analysis, resource recommendations, and volunteer availability.
- Structured AI-generated recommendations using application data.
- Integration with FastAPI and PostgreSQL.
- Supervisor execution tracking.
- Deterministic workflows for automated testing.

### 👤 Human-in-the-Loop (HITL) Approval

- AI-generated allocation proposals require authorized human approval.
- PostgreSQL-backed LangGraph workflow checkpoints.
- Human-review interrupts and workflow resumption.
- Approval, rejection, and expiration states.
- Assigned reviewer authorization.
- Configurable approval deadlines.
- Duplicate approval and resume protection.
- Transactional decisions and audit logging.
- Workflow recovery after a FastAPI restart.

**AI recommends actions, but only authorized human reviewers can approve consequential allocations.**

### 🆘 Citizen Relief Management

- Citizen registration and JWT-based login.
- Profile management.
- Disaster selection.
- Relief-request submission.
- Request tracking and status updates.
- Notifications.
- Disaster location mapping.
- AI-assisted relief coordination.

### 🙋 Volunteer Management

- Public volunteer registration.
- Pending verification workflow.
- Administrator verification.
- Volunteer profile and availability management.
- Eligibility validation before assignment.
- Automatic on-duty status during active assignments.
- Volunteer release after allocation cancellation or completion.

### 🏢 NGO & Organization Management

- Public NGO registration.
- Applicant-linked organization records.
- Pending and verified organization statuses.
- Administrator verification.
- Organization management APIs.
- Role-based authorization.

### 🚚 Resource & Allocation Management

- Resource and inventory management.
- Human-approved allocation planning.
- Resource availability validation.
- Volunteer verification and availability checks.
- Vehicle assignment and availability checks.
- Transactional allocation execution.
- Allocation status tracking.
- Vehicle and volunteer release on completion or cancellation.
- Audit logging.

### 🏠 Shelter & Disaster Management

- Disaster event management.
- Disaster severity and status tracking.
- Shelter registration and management.
- Shelter occupancy and capacity monitoring.
- Disaster and shelter maps.
- Role-based operational dashboards.

### 📚 Document Intelligence & RAG

- Document upload and processing.
- Text extraction and chunking.
- NVIDIA-powered embedding generation.
- Vector-based semantic search.
- Grounded question answering.
- Source-referenced AI responses.
- Embedding validation.
- Embedding-model identification and document reprocessing.

The RAG pipeline was verified using synthetic documents and live NVIDIA embedding and chat calls.

### 🔐 Authentication & Role-Based Access Control

- JWT authentication.
- Secure password hashing.
- Role-based FastAPI authorization.
- Protected administrative endpoints.
- Role-specific Streamlit navigation and dashboards.
- Secure Admin provisioning.

**Supported roles:**

| Role | Responsibilities |
|---|---|
| `CITIZEN` | Submit and track relief requests |
| `VOLUNTEER` | Manage availability and volunteer assignments |
| `ORGANIZATION` | Register and manage organization information |
| `SHELTER_MANAGER` | Manage assigned shelters |
| `COORDINATOR` | Coordinate disaster operations and review proposals |
| `ADMIN` | Manage users, organizations, approvals, and resources |

### 📩 Notifications & Email

- Database-backed notification records.
- Approval and allocation notifications.
- SMTP email integration.
- Administrative email queue.
- Email submission and retry APIs.
- Delivery status tracking.
- Mock-tested SMTP failure handling.

**Current limitation:** Email dispatch is manually triggered. Live SMTP delivery and automated background retries have not been verified.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python, FastAPI, Pydantic, Uvicorn |
| **Database** | PostgreSQL, SQLAlchemy, Psycopg 3 |
| **Migrations** | Alembic |
| **AI Orchestration** | LangGraph, LangChain |
| **LLM & Embeddings** | NVIDIA AI Endpoints |
| **RAG** | Document Processing, Vector Retrieval, Semantic Search |
| **Frontend** | Streamlit, Custom CSS |
| **Maps** | Folium, Streamlit-Folium, PyDeck |
| **Visualizations** | Plotly, Altair, Pandas |
| **Authentication** | JWT, Password Hashing, RBAC |
| **Notifications** | SMTP, Database-backed Queue |
| **Testing** | Pytest, FastAPI Integration Tests, Streamlit Smoke Tests |

---

## 📁 Project Structure

```text
ResQNet/
│
├── app/
│   ├── ai/
│   │   ├── agents/                 # Specialized AI agents
│   │   └── workflows/              # LangGraph workflows and checkpoints
│   │
│   ├── api/
│   │   └── routes/                 # FastAPI REST endpoints
│   │
│   ├── core/                       # NVIDIA client and Admin utilities
│   ├── database/                   # PostgreSQL database connection
│   ├── models/                     # SQLAlchemy models
│   ├── schemas/                    # Pydantic schemas
│   ├── services/                   # RAG, embeddings, retrieval
│   ├── utils/                      # Email and shared utilities
│   └── main.py                     # FastAPI application entry point
│
├── frontend/
│   ├── .streamlit/
│   │   └── config.toml             # Streamlit theme
│   │
│   ├── components/                 # Dashboards and reusable components
│   ├── pages/
│   │   ├── 01_Relief_Requests.py
│   │   ├── 02_Shelter_Management.py
│   │   ├── 03_Volunteer_Management.py
│   │   ├── 04_Resource_Management.py
│   │   ├── 05_AI_Supervisor.py
│   │   ├── 06_Human_Approvals.py
│   │   ├── 07_Allocation_Tracking.py
│   │   ├── 08_Disaster_Relief_Map.py
│   │   ├── 09_Admin_Management.py
│   │   └── 10_Documents_RAG.py
│   │
│   ├── services/
│   │   └── api_client.py           # Shared API client
│   │
│   ├── styles/
│   │   └── dashboard.css           # Shared UI styling
│   │
│   └── app.py                      # Streamlit entry point
│
├── alembic/
│   └── versions/                   # Database migrations
│
├── tests/
│   ├── fixtures/                   # Synthetic testing documents
│   └── test_*.py                   # Automated tests
│
├── docs/
│   ├── DEVELOPMENT_CHECKPOINT.md
│   └── MVP_RUNBOOK.md
│
├── alembic.ini
├── requirements.txt
├── .gitignore
└── README.md
```

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    Users["Citizens / Volunteers / NGOs / Staff"] --> UI["Streamlit Web Application"]

    UI --> API["FastAPI REST API"]

    API --> Auth["JWT Authentication & RBAC"]
    API --> Services["Relief & Resource Services"]
    API --> Supervisor["LangGraph AI Supervisor"]
    API --> Documents["Document Processing & RAG"]

    Supervisor --> Agents["Specialized AI Agents"]
    Agents --> NVIDIA["NVIDIA AI Endpoints"]

    Supervisor --> Checkpoints["PostgreSQL Workflow Checkpoints"]
    Checkpoints --> Approval["Human Review & Decision"]

    Approval --> Allocation["Validated Allocation Execution"]
    Allocation --> Services

    Documents --> Embeddings["Embeddings & Vector Retrieval"]
    Embeddings --> NVIDIA

    Auth --> DB[("PostgreSQL")]
    Services --> DB
    Checkpoints --> DB
    Documents --> DB

    API --> Notifications["Notification & Email Queue"]
```

### Architecture Highlights

**Human-Controlled AI:** AI recommendations cannot independently authorize resource allocations.

**Persistent Workflows:** LangGraph checkpoints preserve approval state across supported application restarts.

**Transactional Consistency:** Critical operations use database transactions and revalidate allocation constraints.

**Role-Based Security:** Backend authorization complements Streamlit role-specific navigation.

**Traceability:** Workflow transitions, human decisions, and allocations are auditable.

---

## 🔄 Core Workflows

### 1. Citizen Relief Request

```text
Citizen Registration / Login
           ↓
Citizen Profile
           ↓
Select Disaster
           ↓
Submit Relief Request
           ↓
FastAPI Validation
           ↓
PostgreSQL Persistence
           ↓
AI Supervisor Analysis
           ↓
Human Approval
           ↓
Resource Allocation
           ↓
Citizen Request Tracking
```

### 2. AI Supervisor & Human Approval

```text
Relief Request
       ↓
LangGraph Supervisor
       ↓
Disaster & Resource Analysis
       ↓
Structured Recommendation
       ↓
Persistent PostgreSQL Checkpoint
       ↓
Human Review Interrupt
       ↓
Authorized Reviewer Decision
       │
       ├── APPROVED → Allocation Validation & Execution
       │
       ├── REJECTED → No Allocation
       │
       └── EXPIRED → No Allocation
```

### 3. Document RAG Pipeline

```text
Document Upload
       ↓
Document Processing
       ↓
Text Extraction
       ↓
Document Chunking
       ↓
NVIDIA Embedding Generation
       ↓
Vector Storage
       ↓
Semantic Retrieval
       ↓
Relevant Document Context
       ↓
NVIDIA Chat Model
       ↓
Grounded Answer with Source References
```

---

## 🚀 Local Development Setup

### Prerequisites

- Python 3.12
- PostgreSQL
- Git
- NVIDIA AI API credentials for live inference
- Windows PowerShell

### 1. Clone the Repository

```powershell
git clone https://github.com/akshay-1204/ResQNet.git
cd ResQNet
```

### 2. Create Virtual Environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 3. Install Dependencies

```powershell
python -m pip install -r requirements.txt
python -m pip check
```

### 4. Configure Environment Variables

Create a local `.env` file containing the configuration required by the application.

Configure:

- PostgreSQL connection URL
- JWT authentication secrets
- NVIDIA AI API credentials
- Optional SMTP credentials

Never commit `.env` files, passwords, tokens, or API keys.

### 5. PostgreSQL Setup

Create and configure PostgreSQL according to the application's models and migration history.

**Important:** The existing baseline migration does not yet establish a completely reproducible fresh schema from zero.

Review `docs/MVP_RUNBOOK.md` and the existing database initialization requirements before applying Alembic migrations.

The `organization_applicants` migration is included.

Do not run destructive database commands against an existing application database.

### 6. Run FastAPI Backend

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Open API documentation:

http://127.0.0.1:8000/docs

### 7. Run Streamlit Frontend

Open a second PowerShell terminal:

```powershell
.\.venv\Scripts\Activate.ps1
python -m streamlit run frontend/app.py --server.port 8501
```

Open the application:

http://localhost:8501

---

## 🧪 Testing & Validation

The automated test suite covers:

- JWT authentication and authorization
- Citizen relief-request workflows
- Volunteer registration and verification
- NGO onboarding and verification
- AI Supervisor proposals
- Human approval and rejection
- PostgreSQL-backed workflow checkpoints
- Workflow restart recovery
- Duplicate approval prevention
- Resource and vehicle allocation
- Notification dispatch and retry
- Document processing and RAG
- FastAPI integration
- Streamlit smoke testing

### Run Tests

```powershell
python -m pytest -q
```

### Verify Dependencies

```powershell
python -m pip check
```

### Latest Reported Results

| Metric | Result |
|---|---|
| Automated Tests | **180 passed** |
| Failures | **0** |
| Skipped | **0** |
| Python Compilation | Passed |
| Dependency Audit | Passed |
| FastAPI Smoke Tests | Passed |
| Streamlit Login Smoke Test | Passed |

Automated tests include controlled AI recommendations and mocked external services.

The RAG pipeline was separately tested with live NVIDIA inference using synthetic document content.

The reported results reflect the verified local development environment.

---

## 🔒 Security & Reliability

- JWT-based authentication.
- Password hashing.
- Role-based API authorization.
- Protected administrative workflows.
- Human approval for AI-generated resource allocation plans.
- Transactional database operations.
- Duplicate decision and workflow-resume safeguards.
- PostgreSQL-backed checkpoints.
- Audit logging.
- Embedding-vector validation.
- Environment-based configuration.

### Human-in-the-Loop Safety

AI-generated allocation recommendations remain advisory.

Only authorized reviewers can approve relevant allocation plans.

The allocation API revalidates availability and other constraints before execution.

---

## 📊 Current Implementation Status

| Component | Status |
|---|---|
| FastAPI Backend | Implemented and tested |
| PostgreSQL Integration | Implemented and tested |
| Streamlit UI | Implemented; final manual visual review pending |
| Citizen Relief Workflow | Browser-tested |
| Volunteer Registration | Browser-tested |
| NGO Registration | Browser-tested |
| Role-Based Access | Automated tests passed |
| LangGraph Supervisor | Implemented and integration-tested |
| Human Approval Workflow | Tested |
| PostgreSQL Checkpoint Recovery | Tested |
| Resource Allocation | Tested |
| NVIDIA RAG | Live integration tested |
| Notification Queue | Tested with mocked SMTP |
| Live SMTP Delivery | Not verified |
| Background Email Retries | Not implemented |
| Cloud Deployment | Not configured |
| Complete Accessibility Audit | Not performed |
| Fresh Database Bootstrap | Not fully verified |

---

## 🗺️ Future Enhancements

- Automated email processing and durable retries.
- Broader concurrency and stress testing.
- Fully reproducible database initialization.
- Comprehensive accessibility testing.
- Enhanced disaster and geospatial intelligence.
- Docker and Docker Compose.
- Cloud deployment using Render or AWS.
- CI/CD pipelines.
- Monitoring and observability.

---

## 🎯 Engineering Highlights

**Agentic AI:** LangGraph workflow orchestration and structured AI-assisted recommendations.

**Human-in-the-Loop:** Authorized review, persistent checkpoints, workflow resumption and auditability.

**Backend Engineering:** FastAPI REST services, PostgreSQL, transaction management and JWT/RBAC.

**RAG:** Document ingestion, NVIDIA embeddings, semantic retrieval and grounded responses.

**Full-Stack Integration:** Streamlit dashboards connected to backend APIs and PostgreSQL.

**Quality Assurance:** Automated testing, integration checks, dependency validation and browser testing.

---

## 📌 Project Information

**Project Name:** ResQNet (ResQAI)

**Category:** Agentic AI · Disaster Management · Full-Stack Application

**Status:** Functional Local MVP

**GitHub Repository:** https://github.com/akshay-1204/ResQNet

---

> **Disclaimer:** ResQNet is a portfolio and educational project, not an operational emergency dispatch service. It should not be used for real-world emergency response without further validation, security review, and deployment hardening.
