# FixFlow – Maintenance Management System

A full-stack maintenance management platform designed to simplify maintenance requests, technician assignments, task tracking, and maintenance operations.

## Overview

FixFlow provides a centralized platform for managing maintenance activities in universities, offices, hotels, apartment buildings, and other facilities.

The system connects requesters, administrators, and technicians through dedicated dashboards and structured maintenance workflows.

## Screenshots

Explore the FixFlow interface across its three user roles.

### Administrator Dashboard

![Admin Dashboard](public/screenshots/01-admin-dashboard.png)

### Maintenance Management

![Maintenance Requests](public/screenshots/02-maintenance-requests.png)

![Request Details](public/screenshots/03-request-details.png)

![Technician Assignment](public/screenshots/13-technician-assignment.png)

### User Management

![User Management](public/screenshots/04-user-management.png)

### Reports & Analytics

![Reports and Analytics](public/screenshots/05-reports-analytics.png)

### Activity History

![Activity History](public/screenshots/06-activity-history.png)

### Technician Dashboard

![Technician Dashboard](public/screenshots/07-technician-dashboard.png)

### Technician Task Management

![Technician Task Details](public/screenshots/08-technician-task-details.png)

### Requester Dashboard

![Requester Dashboard](public/screenshots/09-requester-dashboard.png)

### Request Submission and Tracking

![Requester Request Details](public/screenshots/10-requester-request-details.png)

### Notifications

![Notifications](public/screenshots/11-notifications.png)

### Authentication

![Login Page](public/screenshots/12-login.png)

## Key Features

### Role-Based Dashboards

- **Admin:** Manage maintenance requests, assign technicians, update priorities, manage users, and monitor operations.
- **Technician:** View assigned tasks, update work statuses, and add work notes.
- **Requester:** Submit maintenance requests, track progress, and communicate through comments.

### Maintenance Management

- Create and track maintenance requests.
- Assign, reassign, and unassign technicians.
- Manage request priorities and statuses.
- Categorize requests by maintenance type.
- View request history and activity logs.

### Notifications

- In-app notifications for important maintenance updates.
- Notifications for new requests, assignments, status changes, and comments.
- Unread notification tracking.

### Reports & Analytics

- Maintenance performance overview.
- Filter reports by date, category, priority, and status.
- Export maintenance reports as CSV files.

### Security

- Supabase authentication.
- Role-based access control.
- PostgreSQL Row Level Security (RLS).
- Server-side authorization for protected operations.
- Database-enforced maximum of two administrator accounts.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js 16, React, TypeScript |
| Styling | Tailwind CSS 4, shadcn/ui |
| Backend | Next.js API Routes |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Database Security | Supabase RLS |
| Charts | Recharts |
| Icons | Lucide React |
| Version Control | Git, GitHub |

## Maintenance Workflow

1. Requester submits a maintenance request.
2. Administrator reviews the request.
3. Administrator assigns a technician.
4. Technician updates the task status and adds work notes.
5. Requester tracks progress through the dashboard.
6. The request is marked as resolved.

## Getting Started

### Prerequisites

- Node.js
- npm
- A Supabase project

### Installation

Clone the repository:

```bash
git clone https://github.com/netharafernando20/fixflow.git
```

Navigate to the project directory:

```bash
cd fixflow
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SECRET_KEY=your_supabase_secret_key
```

Replace the placeholders with your Supabase project credentials. Never commit secret keys or environment files to GitHub.

### Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
```

## Project Structure

```text
fixflow/
├── public/
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── dashboard/
│   │   ├── requester/
│   │   ├── technician/
│   │   └── auth/
│   ├── components/
│   └── lib/
├── .gitignore
├── package.json
└── README.md
```

## Project Information

**Project:** FixFlow – Maintenance Management System  
**Developer:** Nethara Fernando  
**GitHub:** [netharafernando20](https://github.com/netharafernando20)

---

*Developed as a full-stack software engineering portfolio project.*