# Job Application Tracker

A full-stack job application management platform built with the MERN stack. Organize your job search, track applications through every hiring stage, synchronize application-related emails, manage resume versions, and monitor your job-search progress from one dashboard.

## Live Demo

**Live Application:** [Job Application Tracker](https://job-tracker-app.duckdns.org)

The application includes a demo account option so visitors can explore the dashboard and its features without creating an account.

## Key Features

### 1. Authentication and Account Management

- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Protected application routes and authenticated API requests.
- Persistent login sessions.
- Automatic logout when authentication expires.
- Google OAuth integration.

### 2. Job Application Management

Manage your applications in one centralized workspace.

- Create, view, edit, and delete job applications.
- Store company names, job titles, locations, and job descriptions.
- Track application status and work arrangement.
- Record salary or CTC information and job posting URLs.
- Maintain referral contacts and personal notes.
- Associate resume versions with job applications.
- Record interview dates and follow-up deadlines.
- Switch between compact List (table) view with inline status updates and Grid card view.

### 3. Interactive Kanban Board

Visualize your job-search pipeline using a drag-and-drop Kanban board.

Applications can be moved across six stages:

| Stage | Description |
|---|---|
| Wishlist | Jobs you are interested in applying for |
| Applied | Applications you have submitted |
| OA | Online assessments |
| Interview | Interview processes |
| Offer | Opportunities where you received an offer |
| Rejected | Unsuccessful applications |

- Drag and drop applications between stages.
- Persist status updates to the database.
- Optimistic UI updates for a responsive experience.
- View your application progress at a glance.

### 4. Search, Filtering and Sorting

Find applications without manually browsing through your entire list.

- Search across company names, job titles, locations, and notes.
- Filter by application status.
- Filter by work arrangement.
- Sort applications using supported date, company, and interview-related criteria.
- Debounced search to reduce unnecessary API requests.

### 5. Gmail Integration and Automatic Application Tracking

Connect your Gmail account to help keep application records up to date.

- Google OAuth-based Gmail connection.
- Gmail read-only access for retrieving application-related emails.
- Scan supported job application emails from platforms and applicant tracking systems.
- Extract relevant application information such as company, role, and application status.
- Import detected applications into the tracker.
- Avoid duplicate imports.
- Synchronize application information.
- Manage the Gmail connection through connection and disconnect controls.

### 6. Resume Vault and Resume Management

Keep your resumes organized within the application.

- Upload and manage resume files.
- Parse resume content for further analysis.
- Maintain multiple resume versions.
- Associate resume versions with relevant job applications.
- Manage uploaded resumes from a centralized location.

### 7. ATS Keyword Matching

Evaluate how closely a resume's content matches a job description.

- Compare resume content against a job description.
- Identify matching skills and keywords.
- Highlight missing skills and keywords.
- Display matching results to help identify areas for improvement.

**Note:** The matching feature provides keyword-based guidance. It is not a guarantee of how an employer's applicant tracking system will score or rank a resume.

### 8. Analytics and Job Search Insights

Monitor your job-search progress through the analytics dashboard.

- Total application count.
- Application response rate.
- Interview conversion rate.
- Application pipeline distribution.
- Upcoming interview information.
- Follow-up reminders.
- Prioritized action items.
- Identification of applications without updates for more than seven days.

### 9. Follow-up Reminders

Stay on top of applications that need attention.

- Identify applications that have not received updates for more than seven days.
- Highlight overdue follow-ups.
- Track upcoming interviews.
- Use dashboard action items to prioritize your next steps.

### 10. Demo Account

Explore the application without completing registration.

- Demo login option.
- Pre-seeded sample job applications.
- Sample application pipeline.
- Sample resume data for exploring resume-related functionality.

### 11. Additional Features

- CSV export of application data.
- Responsive dashboard layout.
- Persistent light and dark themes.
- Centralized application management.
- REST API-based frontend/backend communication.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Axios |
| Styling | Custom CSS, CSS variables, Light/Dark Theme |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs, Google OAuth, cookie-parser |
| Email Integration | Gmail API, Google APIs |
| Resume Processing | Multer, pdf-parse |
| Security | Helmet, express-rate-limit, CORS |
| Deployment | AWS EC2, Docker, Docker Compose |
| Web Server | Nginx, Caddy reverse proxy |
| CI/CD | GitHub Actions |
| Domain and HTTPS | DuckDNS, Let's Encrypt |
| Testing | node:test, Jest / React Testing Library |

---

## Application Architecture

The application uses a client-server architecture.

```mermaid
flowchart TD
    A[User / Browser] --> B[Caddy Reverse Proxy / HTTPS]
    B --> C[React Frontend - Nginx]
    C -->|/api/* proxy| D[Express REST API]
    D --> E[MongoDB Atlas]
    D --> F[Google OAuth / Gmail API]
    D --> G[Resume Processing]
    H[GitHub Actions] --> I[AWS EC2 Deployment]
    I --> C
    I --> D
```

### Deployment Overview

- Frontend and backend run in separate Docker containers.
- Docker Compose manages the application containers.
- The frontend serves the React production build.
- API requests are forwarded to the Express backend.
- MongoDB Atlas stores application, user, and resume-related data.
- Caddy acts as the external reverse proxy and handles HTTPS.
- The application is deployed on AWS EC2.
- The containers use resource limits to manage server resources.

---

## Project Structure

```text
Job-Application-Tracker/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/                 # API client and authentication interceptors
│   │   ├── pages/               # Application pages
│   │   ├── components/          # Reusable UI components
│   │   └── App.js               # Frontend routing
│   ├── Dockerfile
│   └── package.json
│
├── server/
│   ├── controllers/             # Business logic
│   ├── middleware/              # Authentication and request middleware
│   ├── models/                  # Database models
│   ├── routes/                  # REST API routes
│   ├── tests/                   # Backend tests
|   |── utils/                   # Token encryption, auth cookies, email parser, ATS analyzer
│   ├── server.js                # Backend entry point
│   ├── Dockerfile
│   └── package.json
│
├── .github/
│   └── workflows/
│       └── deploy.yml           # CI/CD deployment workflow
│
├── docker-compose.yml
└── README.md
```

---

## API Overview

Protected endpoints require valid authentication.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/demo` |	Start a pre-seeded demo session |
| POST | `/api/auth/logout` |	Clear the active session cookie |
| GET	| `/api/auth/me` | Retrieve the current authenticated user profile |
| GET	| `/api/health` | Service and MongoDB connectivity health check |

### Job Applications

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs` | Retrieve applications |
| POST | `/api/jobs` | Create an application |
| PUT | `/api/jobs/:id` | Update an application |
| DELETE | `/api/jobs/:id` | Delete an application |
| GET | `/api/jobs/stats` | Retrieve analytics and reminder metrics |
| GET | `/api/jobs/export` | Export applications as CSV |

The application also provides Gmail integration and resume management APIs.

**Common job-list query parameters:**

| Parameter | Description |
|---|---|
| `q` | Search by company, role, location, or notes |
| `status` | Filter by application status |
| `workMode` | Filter by work arrangement |
| `sort` | Sort using supported criteria |

---

## Local Installation and Setup

### Prerequisites

- Node.js 22 or later
- npm
- Git
- MongoDB Atlas account or a compatible MongoDB instance
- Google Cloud project for Google OAuth and Gmail integration

### 1. Clone the Repository

```bash
git clone https://github.com/AjayKumar366/Job-Application-Tracker.git

cd Job-Application-Tracker
```

### 2. Backend Setup

```bash
cd server

npm install
```

Create a `.env` file inside the `server` directory.

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
TOKEN_ENCRYPTION_KEY=your_64_character_hex_key # Generate with: openssl rand -hex 32
CLIENT_ORIGIN=http://localhost:3000

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/gmail/callback
```

Replace the placeholder values with your actual configuration.

Start the backend:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd client

npm install
```

Create a `client/.env` file if you need to configure the API URL:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm start
```

Frontend URL:

```text
http://localhost:3000
```

---

## Google OAuth and Gmail Configuration

To enable Google sign-in and Gmail integration:

1. Create a project in the Google Cloud Console.
2. Configure the OAuth consent screen.
3. Create an OAuth 2.0 Web Client ID.
4. Configure the authorized JavaScript origins.
5. Add the backend callback URL to the authorized redirect URIs.
6. Enable the Gmail API.
7. Configure the required OAuth scopes.
8. Add the Google client ID, client secret, and redirect URI to the backend environment variables.

The Gmail integration uses read-only access to retrieve relevant application emails.

Google OAuth configuration and consent-screen requirements may vary depending on the publishing status of your application.

---

## Running Tests

### Backend Tests (`node --test`)
Covers AES-256-GCM token encryption, `HttpOnly` cookie attributes, JWT auth middleware, and ATS keyword analysis:
```bash
cd server
npm test
```

### Frontend Tests (Jest & React Testing Library)
```bash
cd client
CI=true npm test -- --watchAll=false
```

---

## Docker Deployment

The project supports containerized deployment using Docker Compose.

### Start the Application

From the project root:

```bash
docker compose up -d --build
```

### Check Running Containers

```bash
docker compose ps
```

### View Logs

```bash
docker compose logs -f
```

### Stop the Application

```bash
docker compose down
```

The production deployment uses a shared external Docker network named `proxy_net` for integration with the reverse proxy.

Create it before starting the application if it does not already exist:

```bash
docker network create proxy_net
```

The backend uses the environment file at `server/.env`. Keep production secrets out of source control.

---

## CI/CD Pipeline

GitHub Actions automates verification and deployment.

The workflow runs when code is pushed to the `main` branch or when manually triggered.

### Pipeline Workflow

1. Check out the latest repository code.
2. Set up Node.js.
3. Install backend dependencies.
4. Run backend tests.
5. Install frontend dependencies.
6. Run frontend tests.
7. Build the React production application.
8. Connect to the AWS EC2 instance over SSH.
9. Pull the latest code.
10. Rebuild and restart Docker containers.
11. Check the deployed API health endpoint.
12. Remove dangling Docker images after successful deployment.

### Required GitHub Secrets

Configure the following repository secrets:

| Secret | Description |
|---|---|
| `EC2_HOST` | EC2 public IP or hostname |
| `EC2_USER` | SSH username |
| `EC2_SSH_KEY` | Private SSH key used for deployment |

Production application environment variables must also be configured on the EC2 instance.

---

## Security Considerations

- Passwords are hashed using bcrypt.
- JWT authentication protects private API routes.
- Helmet provides HTTP security headers.
- Rate limiting helps protect API endpoints.
- CORS is configured to restrict permitted frontend origins.
- Gmail integration requests read-only access.
- Environment variables are used for application secrets.
- Docker containers have configured resource limits.

Never commit `.env` files, OAuth client secrets, database credentials, JWT secrets, or private SSH keys to GitHub.

---

## Future Improvements

Potential areas for further development:

- Calendar integration for interviews.
- More advanced resume analysis.
- Additional analytics and job-search insights.
- Expanded email parsing and integration support.
- Improved notification workflows.
- More comprehensive automated and end-to-end testing.

---

## Author

**Ajay Kumar Kosuru**

- GitHub: [AjayKumar366](https://github.com/AjayKumar366)
- Repository: [Job Application Tracker](https://github.com/AjayKumar366/Job-Application-Tracker)

---

Built to explore full-stack development, REST API design, authentication, third-party API integrations, document processing, database management, containerization, and cloud deployment.
