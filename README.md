# Student Portal — DevOps Project
**Repository:** [student-portal-devops](https://github.com/Nashildamudi/student-portal-devops)  
**Live Production Application:** [https://nashildev.xyz](https://nashildev.xyz)  

---

## 1. Project Overview

The **Student Portal DevOps Project** is a comprehensive cloud migration, infrastructure engineering, and continuous deployment transformation of a full-stack student management application. 

The application workload itself consists of a React (Vite, TypeScript, Tailwind CSS) frontend, a Node.js (Express, TypeScript, Prisma ORM, JWT, Zod) backend API, and a PostgreSQL database. However, the primary focus of this project is **not** application development, but the **DevOps engineering journey**: taking a local full-stack codebase, containerizing it, designing a production-ready cloud architecture on Amazon Web Services (AWS), isolating sensitive database resources, configuring web traffic proxying and HTTPS security, and establishing an automated deployment pipeline.

```
+-----------------------------------------------------------------------------------+
|                                DevOps Transformation                              |
+-------------------+     +--------------------+     +------------------------------+
|  Monolithic Local | --> | Containerized App  | --> | AWS Cloud & Dedicated RDS    |
|  Development      |     | (Docker Compose)   |     | + Automated Jenkins Pipeline |
+-------------------+     +--------------------+     +------------------------------+
```

---

## 2. DevOps Objectives

The key engineering goals achieved throughout this project were:

1. **Standardized Containerization:** Package the frontend and backend applications into lightweight, predictable OCI-compliant Docker containers to eliminate "works on my machine" operational discrepancies.
2. **Cloud Infrastructure Design:** Architect a custom Virtual Private Cloud (VPC) on AWS featuring public and private subnetting, Internet Gateway routing, and Elastic IP allocation.
3. **Database Modernization & Isolation:** Decouple state management from container hosts by migrating PostgreSQL from a local Docker container to a managed, private **Amazon RDS** instance.
4. **Network & Traffic Management:** Implement **Nginx** as a reverse proxy to handle requests, terminate SSL/TLS encryption using **Let's Encrypt / Certbot**, enforce HTTP-to-HTTPS redirects, and support client-side single-page application (SPA) routing.
5. **Least-Privilege Security:** Enforce strict AWS Security Group firewall rules, ensuring internal application ports (3000, 5000, 5432) remain invisible to the public internet while securing database access.
6. **Automated Continuous Deployment:** Construct a local **Jenkins** CI/CD automation server operating over secure SSH to build, verify, deploy, and health-check code changes on AWS EC2.

---

## 3. Project Evolution

The DevOps transformation evolved across sixteen distinct milestones:

```
[1. Full-Stack Codebase] ──> [2. Dockerization] ──> [3. Docker Compose] ──> [4. Docker PostgreSQL]
                                                                                  │
[8. Nginx Proxy Setup]  <── [7. Security Groups] <── [6. AWS VPC Network] <── [5. AWS EC2 Deploy]
         │
         ▼
[9. Namecheap DNS] ─────> [10. HTTPS / Certbot] ──> [11. Amazon RDS Migration] ──> [12. Private RDS Subnets]
                                                                                        │
[16. Verification] <── [15. Deployment Health] <── [14. Jenkins SSH Deploy] <─── [13. Jenkins Pipeline]
```

1. **Existing Full-Stack Application:** Initial Node.js, Express, React, and PostgreSQL workload.
2. **Containerization:** Authoring `Dockerfile` configurations for frontend and backend services.
3. **Docker Compose:** Multi-container orchestration specifying service networking and volume mounts.
4. **Initial Database Setup:** Running PostgreSQL inside a containerized environment with local volume persistence.
5. **AWS EC2 Provisioning:** Deploying an Amazon Linux 2023 instance as the production host.
6. **AWS VPC & Network Configuration:** Structuring a custom VPC with public subnets, route tables, and an Internet Gateway.
7. **Security Group Hardening:** Restricting inbound public access exclusively to HTTP (80), HTTPS (443), and SSH (22).
8. **Nginx Reverse Proxy Integration:** Proxying web traffic to the React frontend and `/api/` traffic to Express.
9. **Domain & DNS Management:** Linking `nashildev.xyz` via Namecheap DNS records to the Elastic IP.
10. **HTTPS / TLS Encryption:** Securing the domain using Certbot and Let's Encrypt certificates with automated renewal validation.
11. **PostgreSQL Migration to Amazon RDS:** Transitioning database state from Docker containers to managed cloud infrastructure.
12. **Private RDS Networking:** Securing RDS inside private subnets inaccessible from the internet.
13. **Jenkins CI/CD Server:** Setting up a local containerized Jenkins deployment engine with Docker-in-Docker capability.
14. **Jenkins SSH Deployment:** Configuring encrypted SSH credentials between local Jenkins and AWS EC2.
15. **Automated Pipeline Stages:** Scripting checkout, remote code pull, image rebuild, container restart, and health checks.
16. **Production Verification & Health Checks:** Enforcing deployment validation via API health endpoints and TLS response codes.

---

## 4. Final Architecture

The production environment separates public application delivery from private state persistence, while maintaining an isolated CI/CD deployment channel.

```mermaid
flowchart TB
    subgraph Internet ["Public Internet"]
        User["End User / Browser"]
        Dev["Developer"]
    end

    subgraph DNS_Provider ["DNS Management (Namecheap)"]
        DNS["Namecheap DNS\nnashildev.xyz -> Elastic IP"]
    end

    subgraph Local_Env ["Developer Local Workstation"]
        Jenkins["Jenkins CI/CD Container\n(jenkins/jenkins:lts-jdk21 + DinD)\nlocalhost:8080"]
        GitRepo["GitHub Repository\n(student-portal-devops)"]
    end

    subgraph AWS_Cloud ["AWS Cloud (us-east-1)"]
        subgraph VPC ["AWS VPC (172.31.0.0/16)"]
            
            subgraph Public_Subnet ["Public Subnet (172.31.16.0/20)"]
                IGW["Internet Gateway"]
                EIP["Elastic IP"]
                
                subgraph EC2_Instance ["Application Server (EC2 - Amazon Linux 2023)"]
                    subgraph EC2_SG ["EC2 Security Group (Inbound: 80, 443, 22)"]
                        NginxProxy["Nginx Reverse Proxy\n(Ports 80 / 443 - SSL Certbot)"]
                        
                        subgraph Docker_Host ["Docker Compose Runtime"]
                            FrontendContainer["Frontend Container\n(React + Nginx - Port 3000)"]
                            BackendContainer["Backend Container\n(Node.js / Express - Port 5000)"]
                        end
                    end
                end
            end

            subgraph Private_Subnets ["Private Subnets (172.31.96.0/20 & 172.31.112.0/20)"]
                subgraph RDS_SG ["RDS Security Group (Inbound: 5432 from EC2 SG)"]
                    RDS["Amazon RDS PostgreSQL 16\n(db.t4g.micro - Encrypted)"]
                end
            end

        end
    end

    %% User Web Traffic Flow
    User -->|"1. HTTPS Request\n(nashildev.xyz)"| DNS
    DNS -->|"2. Resolves Elastic IP"| IGW
    IGW -->|"3. Port 80/443"| EIP
    EIP --> NginxProxy
    NginxProxy -->|"4a. Static Routing (/)"| FrontendContainer
    NginxProxy -->|"4b. API Proxy (/api/)"| BackendContainer
    BackendContainer -->|"5. Prisma Queries (TCP 5432)"| RDS

    %% Deployment Pipeline Flow
    Dev -->|"A. git push main"| GitRepo
    Dev -->|"B. Manual Build Now"| Jenkins
    Jenkins -->|"C. Fetch Source Code"| GitRepo
    Jenkins -->|"D. SSH Deployment Command (Port 22)"| EC2_Instance
```

---

## 5. Architecture Walkthrough

When an end-user navigates to `https://nashildev.xyz`:

1. **DNS Resolution:** The browser queries Namecheap DNS servers, which return the fixed AWS Elastic IP associated with the application host.
2. **Ingress Filtering:** Traffic reaches the AWS VPC via the Internet Gateway. The EC2 Security Group evaluates the request, allowing HTTP (80) and HTTPS (443) traffic through.
3. **TLS Termination & Nginx Routing:** Nginx on the EC2 host terminates TLS encryption using the Let's Encrypt certificate. 
   - Requests targeting `/` are proxied internally to the **Frontend container** (serving static React assets).
   - Requests targeting `/api/*` are stripped and proxied to the **Backend container** on host port 5000.
4. **Database Query Execution:** The Express backend processes application logic and communicates with **Amazon RDS PostgreSQL** using Prisma ORM over port 5432.
5. **Private Data Layer:** The RDS instance resides in private subnets with no route to the Internet Gateway. It evaluates its Security Group firewall rules and accepts queries **only** because the request originates from the EC2 instance's Security Group.

---

## 6. AWS Infrastructure

### VPC (Virtual Private Cloud)
- **AWS Region:** `us-east-1` (N. Virginia)
- **VPC CIDR:** `172.31.0.0/16`
- **Concept:** An AWS VPC is an isolated virtual network dedicated to an AWS account. It provides control over IP addressing, subnets, route tables, and network gateways.

### Subnets
- **Public Application Subnet:** `172.31.16.0/20`
  - Houses the application EC2 instance. Associated with a route table connected to the Internet Gateway.
- **Private RDS Subnet 1:** `172.31.96.0/20` (Availability Zone A)
- **Private RDS Subnet 2:** `172.31.112.0/20` (Availability Zone B)
  - Configured as an AWS DB Subnet Group for Amazon RDS. These subnets have no internet routes.

### Internet Gateway (IGW)
- Attached to the VPC to enable communication between resources in the public subnet and the public internet.

### Route Tables
- **Public Route Table:** Contains `172.31.0.0/16` (VPC Local) and `0.0.0.0/0 -> Internet Gateway`.
- **Private Route Table (RDS):** Contains only `172.31.0.0/16` (VPC Local). Requests to external IP addresses are strictly dropped.

### EC2 (Elastic Compute Cloud)
- **Instance Type:** `t3.micro` (x86_64 architecture)
- **Operating System:** Amazon Linux 2023
- **Role:** Production application host running Docker, Docker Compose, Nginx, and Certbot.

### Elastic IP
- A static IPv4 address allocated to the EC2 instance. This guarantees that rebooting or updating the instance does not change its public IP address, keeping DNS records stable.

### Security Groups
Security Groups act as stateful virtual firewalls at the instance layer.

| Security Group | Inbound Port | Protocol | Source | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **EC2 Security Group** | 80 | TCP | `0.0.0.0/0` | Public HTTP Web Traffic |
| **EC2 Security Group** | 443 | TCP | `0.0.0.0/0` | Public HTTPS Web Traffic |
| **EC2 Security Group** | 22 | TCP | `0.0.0.0/0` | Remote SSH Administration |
| **RDS Security Group** | 5432 | TCP | `EC2 Security Group` | Private PostgreSQL Access from EC2 |

*Crucial Security Isolation:* Host ports 3000 (Frontend), 5000 (Backend), and 5432 (PostgreSQL) are **not** opened in the EC2 Security Group. They cannot be probed or accessed directly over the public internet.

---

## 7. Dockerization

To ensure identical execution across local dev and production EC2 environments, both application components were containerized using custom `Dockerfile` definitions.

### Frontend Container (`frontend/Dockerfile`)
The frontend uses a two-stage build pipeline to minimize final image size and enhance runtime security.

```dockerfile
# Stage 1: Build static assets
FROM node:22-bookworm-slim AS build
RUN npm install -g npm@11.6.2
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve static assets via lightweight Nginx
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Backend Container (`backend/Dockerfile`)
The backend uses a Node.js runtime environment with native OpenSSL support for Prisma client generation.

```dockerfile
FROM node:22-bookworm-slim
RUN apt-get update -y && apt-get install -y openssl
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

---

## 8. Docker Compose

Docker Compose orchestrates container runtime dependencies. During early development, Docker Compose ran a PostgreSQL container alongside the application services. Following the AWS migration, the production Compose specification manages application workloads while referencing external Amazon RDS environment variables.

### Production `compose.yaml` Specification

```yaml
services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: student-portal-backend
    ports:
      - "5000:5000"
    environment:
      PORT: ${PORT}
      DATABASE_URL: ${DATABASE_URL}
      BETTER_AUTH_SECRET: ${BETTER_AUTH_SECRET}
      BETTER_AUTH_URL: ${BETTER_AUTH_URL}
      NODE_ENV: ${NODE_ENV}
      JWT_SECRET: ${JWT_SECRET}

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: student-portal-frontend
    ports:
      - "3000:80"
    depends_on:
      - backend
```

---

## 9. Nginx Reverse Proxy

Nginx acts as the primary web server on the EC2 host. It receives all public requests on ports 80 and 443 and distributes them internally.

### Architectural Benefits of Nginx Proxying
1. **Single Entry Point:** Exposes standard HTTP/HTTPS ports (80/443) while hiding internal container ports (3000, 5000).
2. **Unified Domain Management:** Prevents CORS (Cross-Origin Resource Sharing) issues by serving both static UI assets and API endpoints under `https://nashildev.xyz`.
3. **Single Page Application (SPA) Routing:** In client-side React applications, sub-routes (e.g., `/dashboard`, `/login`) do not exist as physical files on disk. Nginx is configured to rewrite non-file routes to `/index.html`.

### Nginx Routing & SPA Configuration

```nginx
server {
    listen 80;
    server_name nashildev.xyz www.nashildev.xyz;

    # React Client-Side Route Fallback
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API Gateway Reverse Proxy
    location /api/ {
        proxy_pass http://localhost:5000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Inside the frontend container, `frontend/nginx.conf` ensures internal asset resolution:
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

---

## 10. DNS Management

Domain Name System (DNS) maps human-readable domain names to numerical IP addresses.

- **Domain:** `nashildev.xyz`
- **DNS Registrar / Provider:** **Namecheap** *(Amazon Route 53 was not used for DNS)*

```
[Browser: nashildev.xyz] ──> [Namecheap DNS] ──> [Elastic IP: 54.x.x.x] ──> [AWS EC2 Host]
```

### Registered DNS Records

| Record Type | Host / Name | Value / Target | Purpose |
| :--- | :--- | :--- | :--- |
| **A Record** | `@` | `<EC2 Elastic IP>` | Maps apex domain to AWS EC2 instance |
| **CNAME Record** | `www` | `nashildev.xyz` | Alias www subdomain to apex domain |
| **TXT Record** | `@` | `v=spf1 ...` | Preserved mail authentication record |

### Verification
DNS propagation was verified using standard CLI diagnostic utilities:
```bash
dig +short nashildev.xyz
nslookup nashildev.xyz
```

---

## 11. HTTPS / SSL Setup

HTTPS encrypts communication between browser clients and the EC2 server, preventing data eavesdropping and tampering.

- **Certificate Authority:** Let's Encrypt
- **Provisioning Utility:** Certbot
- **Secured Domains:** `nashildev.xyz`, `www.nashildev.xyz`

### Certificate Acquisition & Redirection Enforcer
Certbot was executed on the EC2 host to obtain TLS certificates and auto-configure Nginx:
```bash
sudo certbot --nginx -d nashildev.xyz -d www.nashildev.xyz
```

This configuration enforced an automatic HTTP (80) to HTTPS (443) 301 redirect.

### Automated Renewal Testing
Certbot sets up a systemd timer for automatic certificate renewal. Renewal logic was verified via dry run:
```bash
sudo certbot renew --dry-run
```

---

## 12. PostgreSQL Infrastructure Evolution

Database state management evolved from a local containerized deployment to a managed cloud service.

```
PHASE 1: CONTAINERIZED DATABASE            PHASE 2: MANAGED CLOUD DATABASE
+-----------------------------------+     +-----------------------------------+
| AWS EC2 Instance                  |     | AWS EC2 Instance                  |
|  +-----------------------------+  |     |  +-----------------------------+  |
|  | Express Backend Container   |  |     |  | Express Backend Container   |  |
|  +--------------+--------------+  |     |  +--------------+--------------+  |
|                 |                 |     |                 |                 |
|  +--------------v--------------+  |     |                 | Prisma (5432)   |
|  | PostgreSQL Container        |  |     +-----------------|-----------------+
|  | (Local Docker Volume)       |  |                       |
|  +-----------------------------+  |                       v
+-----------------------------------+     +-----------------------------------+
                                          | AWS Private Subnets               |
                                          |  +-----------------------------+  |
                                          |  | Amazon RDS PostgreSQL 16    |  |
                                          |  +-----------------------------+  |
                                          +-----------------------------------+
```

### Phase 1: Dockerized PostgreSQL (Development)
- Docker image: `postgres:16`
- Persistent volume: `postgres_data` host mount
- Drawbacks: High risk of data loss on container eviction, disk IOPS limitations on t3.micro host, lack of automated point-in-time backups.

### Phase 2: Managed Amazon RDS PostgreSQL (Production)
- Engine: PostgreSQL 16
- Instance Class: `db.t4g.micro` (AWS Graviton2 efficiency)
- Storage: 20 GiB Storage
- Storage Encryption: Enabled (KMS default key)
- Backup Policy: Automated daily snapshots
- Advantages: Zero host-level maintenance, dedicated RAM/CPU for database engine, isolated private network security, automatic database patches.

---

## 13. PostgreSQL → Amazon RDS Migration Case Study

Migrating a live database with zero data loss requires strict operational sequencing.

```
[1. Provision RDS Instance] ──> [2. Configure Security Group] ──> [3. Export pg_dump]
                                                                        │
[6. Verify Database Tables] <── [5. Restore via psql] <──────────────────┘
         │
         ▼
[7. Update DATABASE_URL] ──> [8. Test Prisma Connection] ──> [9. Decommission Old Container]
```

### Step-by-Step Migration Process
1. **RDS Provisioning:** Launched PostgreSQL 16 `db.t4g.micro` in private DB subnets without public accessibility.
2. **Connectivity Validation:** Verified network path from EC2 to RDS endpoint on TCP port 5432 using `nc -zv <rds-endpoint> 5432`.
3. **Database Dump Generation:** Created an explicit SQL export from the running Docker container:
   ```bash
   docker exec -t student-portal-db pg_dump -U postgres -d student_portal > student_portal_backup.sql
   ```
4. **Data Restoration into RDS:** Imported data into the managed RDS instance:
   ```bash
   psql -h <rds-endpoint> -U postgres -d student_portal -f student_portal_backup.sql
   ```
5. **Schema Verification:** Connected directly to RDS to confirm record counts, indexes, and schema integrity:
   ```sql
   \dt
   SELECT COUNT(*) FROM "User";
   ```
6. **Backend Configuration Update:** Modified `.env` on EC2 to target the Amazon RDS connection string:
   ```bash
   DATABASE_URL="postgresql://postgres:<password>@<rds-endpoint>:5432/student_portal?schema=public"
   ```
7. **Prisma Connection Test:** Restarted backend container and monitored runtime startup logs:
   ```bash
   docker compose restart backend
   docker compose logs -f backend
   ```
   *Verified Log Output:* `Prisma Client successfully connected to PostgreSQL database.`
8. **Application Functionality Check:** Executed user authentication and database write operations via `https://nashildev.xyz`.
9. **Legacy Decommissioning:** Safely removed the legacy PostgreSQL container and unmounted host volume storage:
   ```bash
   docker rm -f student-portal-db
   docker volume rm student_portal_nada-main_postgres_data
   ```

---

## 14. RDS Networking and Security

The database layer is isolated behind multi-layered network barriers.

```
Public Internet
       │
       │  (Blocked - No IGW Route)
       ✕
       ▼
Amazon RDS Private Subnets (172.31.96.0/20, 172.31.112.0/20)
       ▲
       │  (Allowed TCP 5432 via Security Group Rule)
       │
EC2 Instance (Public Subnet)
```

1. **Private Subnet Placement:** RDS subnets have no route attached to the Internet Gateway. External scans or direct connection attempts fail at the network layer.
2. **Security Group Referencing:** The RDS Security Group inbound rule does not use IP ranges (`0.0.0.0/0`). Instead, it references the **EC2 Security Group ID**.
3. **Implication:** Even if an attacker learns the internal RDS endpoint hostname, access is strictly forbidden unless the connection originates from a server assigned to the EC2 Security Group.

---

## 15. Jenkins Architecture

Jenkins manages continuous integration and continuous deployment (CI/CD).

```
+-----------------------------------------------------------------------------+
| Developer Workstation (Local Windows Host)                                  |
|                                                                             |
|  +-----------------------------------------------------------------------+  |
|  | Local Docker Runtime                                                  |  |
|  |                                                                       |  |
|  |  +-----------------------------+     +------------------------------+  |  |
|  |  | Jenkins Container           | <-> | Docker-in-Docker (DinD)      |  |  |
|  |  | (jenkins/jenkins:lts-jdk21) |     | Container                    |  |  |
|  |  | http://localhost:8080       |     +------------------------------+  |  |
|  |  +--------------+--------------+                                       |  |
|  +-----------------|-----------------------------------------------------+  |
+--------------------|--------------------------------------------------------+
                     |
                     | SSH Remote Channel (Port 22 / Ed25519 Key Pair)
                     v
+-----------------------------------------------------------------------------+
| AWS Cloud (EC2 Production Instance)                                         |
|                                                                             |
|  git pull origin main ──> docker compose build ──> docker compose up -d    |
+-----------------------------------------------------------------------------+
```

### Architecture Highlights
- **Deployment Host:** Jenkins runs **locally** on the developer workstation inside Docker using `jenkins/jenkins:lts-jdk21` coupled with a Docker-in-Docker (DinD) sidecar container at `http://localhost:8080`.
- **AWS Integration:** Jenkins is **not** hosted on AWS. It reaches the AWS EC2 instance over an encrypted SSH connection using private key credentials stored securely in the Jenkins credential store.

---

## 16. Jenkins CI/CD Pipeline

The build process is defined in a pipeline job containing sequential checkout, build, deployment, and verification stages.

### Jenkins Pipeline Blueprint

```groovy
pipeline {
    agent any

    environment {
        EC2_HOST = 'nashildev.xyz'
        EC2_USER = 'ec2-user'
        SSH_CRED_ID = 'ec2-ssh-key'
    }

    stages {
        stage('Checkout Source') {
            steps {
                git branch: 'main', url: 'https://github.com/Nashildamudi/student-portal-devops.git'
            }
        }

        stage('Deploy to EC2 via SSH') {
            steps {
                sshagent([env.SSH_CRED_ID]) {
                    sh '''
                        ssh -o StrictHostKeyChecking=no ${EC2_USER}@${EC2_HOST} '
                            cd /home/ec2-user/student-portal && \
                            git pull origin main
                        '
                    '''
                }
            }
        }

        stage('Build & Restart Application') {
            steps {
                sshagent([env.SSH_CRED_ID]) {
                    sh '''
                        ssh -o StrictHostKeyChecking=no ${EC2_USER}@${EC2_HOST} '
                            cd /home/ec2-user/student-portal && \
                            docker compose build && \
                            docker compose up -d
                        '
                    '''
                }
            }
        }

        stage('Verify Deployment') {
            steps {
                sshagent([env.SSH_CRED_ID]) {
                    sh '''
                        ssh -o StrictHostKeyChecking=no ${EC2_USER}@${EC2_HOST} '
                            docker compose ps && \
                            curl -f http://localhost:5000/api/health && \
                            curl -I https://nashildev.xyz
                        '
                    '''
                }
            }
        }
    }
}
```

---

## 17. Deployment Workflow

The end-to-end execution flow from code commit to production release:

```
[Developer Code Edit] ──> [git push origin main] ──> [GitHub Repository]
                                                              │
[Production Active] <── [Verify Health Checks] <── [Build & Up] <── [Manual Build Now]
```

1. **Code Modification:** Developer commits changes to `main` branch and pushes to GitHub.
2. **Build Trigger:** Developer navigates to `http://localhost:8080` in local Jenkins and triggers **Build Now**.
3. **Repository Sync:** Jenkins pulls the latest commits from GitHub to ensure codebase synchronization.
4. **Remote Execution:** Jenkins initiates an SSH session to EC2 (`ec2-user@nashildev.xyz`).
5. **Image Rebuild:** EC2 pulls latest code and executes `docker compose build` to produce updated container images.
6. **Container Rollover:** `docker compose up -d` replaces active containers with zero downtime for unchanged layers.
7. **Verification:** Health endpoints are queried over localhost and external HTTPS to validate deployment state.

---

## 18. Deployment Verification

To guarantee deployment success, the pipeline performs automated post-deployment verification:

1. **Container State Check:**
   ```bash
   docker compose ps
   ```
   Ensures containers display `Up` status rather than `CrashLoopBackOff` or `Exited`.

2. **Backend API Health Check:**
   ```bash
   curl -f http://localhost:5000/api/health
   ```
   Validates HTTP 200 response from Express API health endpoint.

3. **Public TLS Response Check:**
   ```bash
   curl -I https://nashildev.xyz
   ```
   Confirms HTTP/2 200 OK status over secure SSL/TLS connection.

---

## 19. Troubleshooting and Mistakes Encountered

Debugging real-world deployment challenges provided critical DevOps experience.

### Issue 1: React Client-Side Route 404 Errors on Page Refresh
- **Problem:** Direct navigation to `/login` or refreshing browser on `/dashboard` returned an Nginx 404 Not Found error.
- **Investigation:** Examined Nginx access logs on EC2. Noticed Nginx attempted to locate a literal directory or file on disk named `/login`.
- **Root Cause:** React SPA uses client-side routing. Nginx was looking for static files instead of serving `index.html` for unknown paths.
- **Solution:** Added SPA fallback directive `try_files $uri $uri/ /index.html;` to `frontend/nginx.conf` and updated host Nginx configuration.
- **Verification:** Refreshed sub-routes directly in browser; pages loaded correctly.
- **DevOps Lesson:** Single Page Applications require server-side URL rewriting to delegate routing to client-side JS frameworks.

---

### Issue 2: Backend Container Failed Prisma Database Connection
- **Problem:** Backend container crashed continuously (`Exited (1)`) after initial Docker Compose startup.
- **Investigation:** Executed `docker logs student-portal-backend`. Found error: `Environment variable not found: DATABASE_URL`.
- **Root Cause:** Compose file did not explicitly inject `DATABASE_URL` from host `.env` file into container environment.
- **Solution:** Updated `compose.yaml` to explicitly map environment variables:
  ```yaml
  environment:
    DATABASE_URL: ${DATABASE_URL}
  ```
- **Verification:** Re-ran `docker compose up -d`; container started successfully and connected to PostgreSQL.
- **DevOps Lesson:** Docker Compose does not automatically pass host environment variables to containers unless explicitly defined in `environment` blocks.

---

### Issue 3: Hardcoded Localhost API Base URL in Production Frontend
- **Problem:** Frontend UI loaded, but API requests failed with `net::ERR_CONNECTION_REFUSED`.
- **Investigation:** Opened browser developer tools. API network calls were pointing to `http://localhost:5000/api`.
- **Root Cause:** Axios instance had a hardcoded `baseURL` configured for local development.
- **Solution:** Replaced static URL with relative path `/api` (Commit `3155b40`), leveraging Nginx reverse proxy routing.
- **Verification:** Rebuilt frontend container; API requests routed seamlessly to `https://nashildev.xyz/api/*`.
- **DevOps Lesson:** Containerized applications must use relative API paths or environment-based base URLs to adapt to cloud proxy layouts.

---

### Issue 4: PostgreSQL RDS Connection Timeout from EC2
- **Problem:** Backend failed to connect to newly created Amazon RDS instance during migration testing.
- **Investigation:** Ran `nc -zv <rds-endpoint> 5432` from EC2 host; connection hung and timed out.
- **Root Cause:** The RDS Security Group had no inbound rule allowing traffic on TCP port 5432 from the EC2 instance.
- **Solution:** Added inbound rule to RDS Security Group permitting port 5432 traffic from the EC2 Security Group ID.
- **Verification:** Netcat check returned `Connection to <rds-endpoint> 5432 port [tcp/postgresql] succeeded!`.
- **DevOps Lesson:** Security Groups default to implicit deny. Inter-service cloud connectivity requires explicit security group peering rules.

---

## 20. Security Analysis & Posture

```
+-----------------------------------------------------------------------------+
| Implemented Security Controls                                               |
+-----------------------------------------------------------------------------+
| [✓] HTTPS Enforced       | Let's Encrypt TLS certificate + HTTP 301 redirect|
| [✓] Private Data Layer   | RDS isolated in private subnets without IGW      |
| [✓] DB Firewall Peering  | RDS Security Group permits EC2 SG only           |
| [✓] Hidden App Ports     | Host ports 3000, 5000, 5432 closed to internet   |
| [✓] Secret Isolation     | .env & keys excluded from Git via .gitignore     |
| [✓] Secure CI/CD         | SSH authentication using private key credentials |
+-----------------------------------------------------------------------------+
| Current Security Vulnerabilities & Known Limitations                        |
+-----------------------------------------------------------------------------+
| [!] SSH Port Exposure    | Inbound Port 22 open to 0.0.0.0/0 (Needs Bastion)|
| [!] Manual Triggering    | Jenkins requires manual trigger (No GitHub Webhook)|
+-----------------------------------------------------------------------------+
```

### SSH Hardening Recommendation
SSH access (Port 22) is currently open to `0.0.0.0/0` to facilitate development access. 
*Production Security Target:* Restrict Port 22 access strictly to static developer IP addresses or migrate administration access to **AWS Systems Manager (SSM) Session Manager**, eliminating open inbound SSH ports entirely.

---

## 21. Key DevOps Engineering Decisions

| Architectural Decision | Option Selected | Alternative Considered | Engineering Rationale |
| :--- | :--- | :--- | :--- |
| **Database Tier** | Amazon RDS PostgreSQL | Docker PostgreSQL Container | RDS provides managed failover, automated backups, storage auto-scaling, and OS maintenance. |
| **Reverse Proxy** | Host Nginx Instance | Directly Exposed Containers | Nginx handles SSL termination, single port 80/443 exposure, and SPA client-side route rewrites. |
| **DNS Provider** | Namecheap | AWS Route 53 | Namecheap managed domain cost-effectively while validating external DNS integration with AWS IPs. |
| **Deployment Mechanism** | Jenkins over SSH | Local Manual SSH Commands | Jenkins standardizes deployment stages, pipeline reproducibility, and deployment health validation. |
| **Database Isolation** | Private VPC Subnets | Publicly Accessible RDS | Eliminates direct internet vector attacks against the database cluster. |

---

## 22. Key DevOps Takeaways

1. **Infrastructure Isolation is Essential:** Decoupling web servers into public subnets and databases into private subnets fundamentally secures cloud application workloads.
2. **Reverse Proxies simplify Architecture:** Using Nginx to handle SSL and route requests internally eliminates CORS issues and simplifies container configuration.
3. **Environment Parity Prevents Outages:** Containerizing workloads ensures local development environments behave identically to AWS production servers.
4. **Automated Verification is Mandatory:** Deployments should never be considered complete simply because a build command succeeded; automated health checks (`curl`, status verification) are required.

---

## 23. Current Architecture Status

The project successfully maintains an active production deployment:

- **Live URL:** [https://nashildev.xyz](https://nashildev.xyz)
- **Application Status:** Fully operational (Frontend static serving + Backend API processing).
- **Database Status:** Operational on Amazon RDS PostgreSQL in private VPC subnets.
- **CI/CD Pipeline Status:** Operational via local Jenkins SSH pipeline.

---

## 24. Current Limitations

- **Manual CI/CD Trigger:** Deployments require clicking "Build Now" in local Jenkins; automatic push-triggered webhooks are not currently configured.
- **Single-AZ Infrastructure:** RDS and EC2 operate within a single Availability Zone (`us-east-1`).
- **Unrestricted SSH Ingress:** Port 22 allows inbound access from `0.0.0.0/0`.
- **Local Jenkins Dependency:** Jenkins runs locally on the developer machine rather than an active cloud server.

---

## 25. Future Infrastructure Roadmap

The following enhancements describe future cloud maturity goals:

```
[Phase 1: Current State] ──> [Phase 2: Automated CI/CD] ──> [Phase 3: IaC & Multi-AZ]
 EC2 + Private RDS           GitHub Webhooks + ECR        Terraform + ALB + Multi-AZ RDS
```

1. **Automated Webhooks:** Integrate GitHub Webhooks with Jenkins to trigger builds automatically on `git push`.
2. **Infrastructure as Code (IaC):** Codify AWS VPC, Security Groups, EC2, and RDS using **Terraform**.
3. **Container Registry Integration:** Push Docker images to **Amazon ECR (Elastic Container Registry)** rather than building on EC2 host.
4. **High Availability & Load Balancing:** Introduce an AWS Application Load Balancer (ALB) across multiple Availability Zones with Auto Scaling groups.
5. **SSM Management:** Replace SSH Port 22 access with AWS Systems Manager Session Manager.

---

## 26. Conclusion

The **Student Portal DevOps Project** demonstrates a complete migration from a local monolithic codebase to a cloud-native AWS production architecture. 

By containerizing application components, designing custom VPC network isolation, migrating state to Amazon RDS, implementing Nginx reverse proxying with HTTPS, and scripting automated Jenkins SSH deployment pipelines, this project successfully models modern cloud engineering best practices.

---
