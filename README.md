# Job Application Tracker

A full-stack MERN web application for managing job applications across the entire hiring pipeline — from wishlist to offer. Track applications using a drag-and-drop Kanban board, monitor conversion analytics, manage follow-up reminders, and export application data as CSV.

## Key Features

### Authentication & Security
- JWT-based user signup and login.
- Secure password hashing using bcrypt.
- Protected routes and persistent authentication sessions.
- User profile retrieval through `/api/auth/me`.
- Automatic logout when tokens expire.

### Application Management
- Create, edit, and delete job applications.
- Track company name, job role, application status, and work mode.
- Store job location, salary/CTC, and job posting URL.
- Maintain resume versions, referral contacts, and personal notes.
- Track interview dates and follow-up deadlines.

### Search, Filter & Sort
- Server-side search across company, role, location, and notes.
- Filter applications by status and work mode.
- Sort applications by date, company, or upcoming interview.

### Kanban Board
- Drag-and-drop application management.
- Track applications across six pipeline stages:
  - Wishlist
  - Applied
  - OA (Online Assessment)
  - Interview
  - Offer
  - Rejected
- Persist status changes to MongoDB.
- Instantly reflect changes in the user interface.

### Analytics & Action Items
- Track application response rate.
- Monitor interview conversion rate.
- Visualize application pipeline distribution.
- View upcoming interviews.
- Identify overdue follow-ups.
- Automatically flag applications with no updates for more than seven days.

### Additional Features
- Export application data as CSV.
- Persistent light and dark mode.
- Dashboard for managing and monitoring applications.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router v7, Axios |
| Styling | Custom CSS, Light/Dark Theme |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| API Communication | REST APIs, Axios |

---

## Project Structure

```text
Job-Application-Tracker/
│
├── client/                     # React frontend
│   ├── src/
│   │   ├── api/                 # Axios client and auth interceptors
│   │   ├── pages/               # Login, Signup, Dashboard
│   │   │   ├── Applications List
│   │   │   ├── Kanban Board
│   │   │   └── Analytics
│   │   └── App.js               # Application routing
│   └── package.json
│
├── server/                     # Express REST API
│   ├── controllers/             # Authentication and job logic
│   ├── middleware/              # JWT verification
│   ├── models/                  # User and Job schemas
│   ├── routes/                  # Auth and Job API routes
│   ├── server.js                # Server entry point
│   └── package.json
│
└── README.md
```

---

## API Endpoints

All protected endpoints require a valid JWT bearer token in the Authorization header.

### Authentication – `/api/auth`

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| POST | `/api/auth/signup` | Register a new user | Public |
| POST | `/api/auth/login` | Authenticate user and return JWT | Public |
| GET | `/api/auth/me` | Retrieve current user profile | Required |

### Job Applications – `/api/jobs`

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| GET | `/api/jobs` | Retrieve applications with search, filter, and sorting | Required |
| POST | `/api/jobs` | Create a new application | Required |
| PUT | `/api/jobs/:id` | Update application details or status | Required |
| DELETE | `/api/jobs/:id` | Delete an application | Required |
| GET | `/api/jobs/stats` | Retrieve analytics and reminder metrics | Required |
| GET | `/api/jobs/export` | Export applications as CSV | Required |

**Supported query parameters for `GET /api/jobs`:**

- `q` – Search by company, role, location, or notes.
- `status` – Filter by application status.
- `workMode` – Filter by work arrangement.
- `sort` – Sort applications by supported criteria.

---

## Local Installation & Setup

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) (v18 or later)
- npm
- [MongoDB](https://www.mongodb.com/) (local installation or MongoDB Atlas)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/AjayKumar366/Job-Application-Tracker.git

cd Job-Application-Tracker
```

### 2. Backend Setup

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
CLIENT_ORIGIN=http://localhost:3000
```

Replace the placeholder values with your actual configuration.

Start the backend server:

```bash
npm run dev
```

The backend will run at:

`http://localhost:5000`

### 3. Frontend Setup

Open a new terminal and navigate to the client directory:

```bash
cd client
npm install
```

If your frontend API URL is configurable through environment variables, create a `client/.env` file:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

Start the React development server:

```bash
npm start
```

The frontend will be available at:

`http://localhost:3000`

---

## Application Screenshots

Add your application screenshots here:

| Applications Dashboard | Kanban Board |
|---|---|
| Add dashboard screenshot | Add Kanban screenshot |

| Analytics Dashboard |
|---|
| Add analytics screenshot |

---

## Future Improvements

- [ ] Email notifications for upcoming interviews and follow-ups.
- [ ] Calendar integration for interview scheduling.
- [ ] Resume management and version tracking improvements.
- [ ] Advanced analytics and application insights.
- [ ] Automated job application tracking through external integrations.
- [ ] Docker-based deployment and CI/CD pipeline.

---

## Author

**Ajay Kumar Kosuru**

- GitHub: [AjayKumar366](https://github.com/AjayKumar366)

---

*Built to explore full-stack development, REST API design, authentication, database management, and modern application development using the MERN stack.*
