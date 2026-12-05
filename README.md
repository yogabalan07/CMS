
# 🏥 Clinic Appointment Management System

A modern, responsive Clinic Appointment Management System designed to simplify clinic operations, patient registration, doctor management, and appointment scheduling.

The application uses React and TypeScript for the frontend, with a Java Spring Boot REST API backend and PostgreSQL database.

## 🚀 Features

### Authentication & Authorization
- User login and registration
- Role-based access control
- Admin, Doctor, and Receptionist roles
- JWT-based authentication integration
- Protected routes

### Admin Dashboard
- Overview of clinic activities
- Total patients and doctors
- Total and daily appointments
- Appointment status analytics
- Recent appointment activities

### Patient Management
- Register new patients
- View patient details
- Update patient information
- Search and filter patients
- View appointment history

### Doctor Management
- Add and manage doctors
- Doctor specialization and qualifications
- Manage doctor availability
- View doctor profiles
- Configure working schedules

### Appointment Management
- Book new appointments
- Select patients and doctors
- Check available time slots
- Reschedule appointments
- Cancel appointments
- Track appointment status
- Daily, weekly, and monthly calendar views

### Doctor Dashboard
- View daily appointments
- Manage patient appointments
- Update appointment status
- View patient information
- Track upcoming appointments

### Receptionist Dashboard
- Register patients
- Schedule appointments
- Manage walk-in patients
- Check doctor availability
- Manage appointment bookings

## 🛠️ Technology Stack

### Frontend
- React.js
- TypeScript
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React
- Recharts

### Backend
- Java
- Spring Boot
- Spring Security
- Spring Data JPA
- RESTful APIs
- JWT Authentication

### Database
- PostgreSQL

### Development Tools
- Visual Studio Code
- IntelliJ IDEA
- Git
- GitHub
- Postman

## 📁 Project Structure

```text
clinic-appointment-management/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── types/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env
│   ├── package.json
│   └── vite.config.ts
│
└── backend/
    ├── src/
    │   └── main/
    │       ├── java/
    │       └── resources/
    └── pom.xml
```

*The structure represents the planned frontend and backend organization.*

## ⚙️ Installation and Setup

### Prerequisites

Install the following tools:

- Node.js and npm
- Java JDK 17 or later (depending on Spring Boot version)
- PostgreSQL
- Maven
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd clinic-appointment-management
```

### 2. Frontend Setup

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the frontend root directory:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

Start the development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 3. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Configure PostgreSQL database credentials in `application.properties`:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/clinic_db
spring.datasource.username=YOUR_DB_USERNAME
spring.datasource.password=YOUR_DB_PASSWORD

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

server.port=8080
```

Build the backend:

```bash
mvn clean install
```

Run the Spring Boot application:

```bash
mvn spring-boot:run
```

Backend URL:

```text
http://localhost:8080
```

## 🔗 API Integration

The frontend communicates with the Spring Boot backend through REST APIs.

| Module | HTTP Method | Endpoint |
|---|---|---|
| Login | POST | `/api/auth/login` |
| Register | POST | `/api/auth/register` |
| Patients | GET | `/api/patients` |
| Add Patient | POST | `/api/patients` |
| Doctors | GET | `/api/doctors` |
| Add Doctor | POST | `/api/doctors` |
| Appointments | GET | `/api/appointments` |
| Book Appointment | POST | `/api/appointments` |
| Dashboard | GET | `/api/dashboard/admin` |

*These are proposed API endpoints and must match the actual Spring Boot implementation.*

## 🔐 User Roles

| Role | Responsibilities |
|---|---|
| Admin | Manage clinic operations, doctors, patients and appointments |
| Doctor | Manage schedules and patient appointments |
| Receptionist | Register patients and manage appointment bookings |

## 📅 Appointment Status

- PENDING
- CONFIRMED
- COMPLETED
- CANCELLED

## 🎨 Design

The application follows a modern healthcare dashboard design with:

- Teal-based color palette
- Responsive layouts
- Interactive charts
- Reusable UI components
- Clean navigation
- Light and dark themes

## 🔒 Security

- Spring Security integration
- JWT authentication
- Role-based authorization
- Protected frontend routes
- Backend request validation
- Secure database access

Never commit database passwords, JWT secrets, or other credentials to GitHub.

## 🧪 Testing

Frontend:

```bash
npm run build
```

Backend:

```bash
mvn test
```

## 🚧 Project Status

**Development in Progress**

The frontend and backend are developed as separate modules and integrated through RESTful APIs.

## 👨‍💻 Contributors

Add project team members and their contributions here.

## 📄 License

This project is developed for educational and academic purposes.
