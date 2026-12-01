# 🏫 HostelCare

A full-stack **Hostel Complaint & Maintenance Portal** built with **Node.js**, **Express.js**, **MySQL**, **MongoDB**, **Vue.js 2**, **Bootstrap 5**, **Tailwind CSS**, and custom CSS. It enables students to submit and track hostel maintenance complaints, wardens/admins to assign maintenance workers, and workers to update task statuses through resolution.

---

## ✨ Features

- **Role-Based Authentication (`login.html` + MySQL)**
  - Login, new account registration, and two-step forgot-password verification & reset for **Students**, **Maintenance Workers**, and **Hostel Wardens / Admins**.
  - Non-admin passwords are hashed with SHA-256 (`crypto`) before storage in MySQL.
  - Auto-initializes the `hostel_db` database, `users` table, and default demo accounts on startup.
- **Student Dashboard (`student-dashboard.html`)**
  - Built with **Vue.js 2** (including custom directives `v-uppercase-click`, `v-dynamic-list`, and `v-format-date`), **Tailwind CSS** (`tw-` prefixed), and custom CSS (`style.css`).
  - Live complaint summary counts (*Pending Review*, *In Repair*, *Resolved*).
  - Submit complaints by category (`plumbing`, `electrical`, `carpentry`, `internet`), room/block, and description.
  - Cancel pending complaints via button or **HTML5 Drag-and-Drop** onto the delete dropzone.
  - Contact & location panel using the **HTML5 Geolocation API**, OpenStreetMap Nominatim reverse geocoding, and a Google Maps directions link.
- **Admin / Warden Dashboard (`admin-dashboard.html`)**
  - Monitor total Pending, In Progress, and Resolved complaints.
  - Assign or re-assign maintenance workers fetched from MySQL (`/api/workers`) and delete complaints.
- **Worker Dashboard (`worker-dashboard.html`)**
  - View tasks assigned to the logged-in worker and update task status (`Pending` → `In Progress` → `Resolved`).

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express (`express`), `dotenv`
- **Databases**:
  - **MySQL** (`mysql`) — User accounts & authentication (`users` table in `hostel_db`)
  - **MongoDB** (`mongodb`) — Complaint tickets (`complaint_tickets` collection in `fsd_p3_db`)
- **Frontend**: HTML5, CSS3 (`style.css`), Bootstrap 5.3.3 & Bootstrap Icons (`login.html`), Tailwind CSS CDN (`tw-` prefix) & Vue.js 2 CDN (`student-dashboard.html`), Vanilla JavaScript (`fetch`)

---

## 📁 Project Structure

```text
├── server.js               # Express server & REST API endpoints
├── db.js                   # MySQL connection pool, schema init, seeding & user queries
├── complaintDB.js          # MongoDB client & complaint CRUD operations
├── login.html              # Login, registration & forgot-password UI (Bootstrap 5)
├── student-dashboard.html  # Student portal UI (Vue 2, Tailwind CSS, Drag & Drop, Geolocation)
├── admin-dashboard.html    # Warden/Admin console for worker assignment & complaint management
├── worker-dashboard.html   # Maintenance worker task queue UI
├── style.css               # Shared custom theme, layout, badges & responsive styles
├── image/                  # UI images & icons (loc.svg, login.png, student_dash.png)
├── .env.example            # Environment variable template
├── .gitignore              # Excludes node_modules, .env, logs, and IDE files
└── package.json            # Node.js dependencies and scripts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **MySQL** (e.g., via XAMPP Control Panel or local MySQL server)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/ronakkatakiya123/HostelCare.git
   cd HostelCare
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and update values for your local MySQL/MongoDB setup:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

   Key variables in `.env`:
   - `PORT` (default: `3000`)
   - `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_CONNECTION_LIMIT`
   - `MONGO_URI`, `MONGO_DB_NAME`, `MONGO_COLLECTION`
   - `ADMIN_DEFAULT_PASSWORD`, `WORKER_DEFAULT_PASSWORD`, `STUDENT_DEFAULT_PASSWORD`

4. **Start MySQL and MongoDB**, then run the server:
   ```bash
   npm start
   ```

5. **Open in browser**
   ```text
   http://localhost:3000/login.html
   ```

---

## 🔑 Default Demo Accounts

On first startup, `db.js` seeds the following accounts (using passwords from `.env` or defaults):

| Role | Username / Roll No | Default Password |
| :--- | :--- | :--- |
| Admin / Warden | `admin` | `admin123` (or `ADMIN_DEFAULT_PASSWORD`) |
| Worker | `W01` (`Ramesh Kumar`), `W02` (`Suresh Verma`) | `worker123` (or `WORKER_DEFAULT_PASSWORD`) |
| Student | `21BCE104` | `student123` (or `STUDENT_DEFAULT_PASSWORD`) |

---

## 🔌 API Endpoints

### Users & Authentication (MySQL)
- `POST /api/register` — Register a new user (`student`, `worker`, or `admin`)
- `POST /api/login` — Authenticate user by username, password, and role
- `POST /api/forgot-password/verify` — Verify username and registered email
- `POST /api/forgot-password/reset` — Reset password for a verified account
- `GET /api/users` — List all registered users (without password hashes)
- `GET /api/workers` — List all maintenance workers
- `PUT /api/users/:username/password` — Update user password
- `DELETE /api/users/:id` — Delete a user by ID

### Complaints (MongoDB)
- `GET /api/complaints` — Fetch all complaints
- `POST /api/complaints` — Create a new complaint
- `PUT /api/complaints/:id` — Update complaint `status` and/or assigned `worker`
- `DELETE /api/complaints/:id` — Delete a complaint by ID

---

## 👨‍💻 Author

**Ronak Katakiya** — [@ronakkatakiya123](https://github.com/ronakkatakiya123)

