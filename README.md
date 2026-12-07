# ClassIQ – Intelligent Classroom Optimization
### Every Space. Every Schedule. Optimized by AI.

<p align="center">
  <strong>AI-Powered Campus Scheduling & Classroom Resource Optimization Platform</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vertical-Campus-2563EB?style=for-the-badge" />
  <img src="https://img.shields.io/badge/AI-Machine%20Learning-8B5CF6?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Optimization-Google%20OR--Tools-16A34A?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Status-Competition%20Project-0891B2?style=for-the-badge" />
</p>

---

## 1. Project Overview

**ClassIQ** is an intelligent campus management and classroom optimization platform that transforms traditional, manually managed academic scheduling into a data-driven and AI-assisted process.

Educational institutions frequently struggle with classroom allocation conflicts, inefficient timetables, overcrowded rooms, underutilized infrastructure, and unpredictable classroom availability.

ClassIQ addresses these challenges through constraint-based timetable optimization, intelligent classroom allocation, occupancy prediction, unused-space detection, and automated scheduling recommendations.

Rather than simply managing classroom bookings, ClassIQ helps institutions make smarter decisions about **when, where, and how their academic spaces should be utilized.**

### Our Vision

To transform educational campuses into intelligent, resource-efficient environments where every classroom, timetable, and academic resource is utilized effectively.

---

## 2. Chosen Vertical

**Campus – Smart Education Infrastructure & Resource Optimization**

ClassIQ focuses on improving the operational efficiency of educational institutions through intelligent academic scheduling and campus space management.

---

## 3. Problem Identified

Educational institutions often depend on manual processes and disconnected systems to manage classrooms and academic timetables.

This creates several operational challenges:

- **Timetable complexity:** Preparing academic schedules while considering faculty, subjects, divisions, and classroom availability is time-consuming.
- **Classroom conflicts:** Multiple classes may accidentally be assigned to the same room or faculty member.
- **Capacity mismatch:** Small classes may occupy large classrooms while larger divisions struggle to find suitable spaces.
- **Underutilized infrastructure:** Classrooms may remain unused or unnecessarily reserved during available academic hours.
- **Unpredictable occupancy:** Administrators often lack visibility into actual or expected classroom demand.
- **Inefficient rescheduling:** Faculty absences, room maintenance, and unexpected changes make manual timetable adjustments difficult.
- **Limited analytics:** Institutions lack centralized insights into classroom utilization and resource efficiency.

### The Core Problem

**How can educational institutions intelligently allocate classrooms, optimize academic timetables, predict room occupancy, and maximize existing campus infrastructure without requiring expensive infrastructure upgrades?**

---

## 4. Target Audience

ClassIQ is designed for:

| Audience | Value Provided |
|---|---|
| College Administrators | Centralized campus scheduling and resource management |
| Department Coordinators | Department-wise timetable and classroom allocation |
| Faculty Members | Accessible schedules and classroom assignments |
| Students | Updated timetables and classroom information |
| Facility Managers | Classroom availability and utilization insights |
| Educational Institutions | Better infrastructure utilization and operational efficiency |

---

## 5. Proposed Solution

ClassIQ provides a centralized, AI-powered platform that combines academic scheduling, classroom management, predictive analytics, and resource optimization.

### Core Modules

**1. AI Timetable Generator**

Generates optimized academic timetables by considering faculty availability, subject requirements, classroom capacity, divisions, laboratory requirements, and institutional scheduling rules.

**2. Intelligent Classroom Allocation**

Recommends suitable classrooms based on student strength, available seating capacity, room facilities, location, and scheduling constraints.

**3. Classroom Occupancy Monitoring**

Displays classroom availability and occupancy through schedule-based estimates, simulated readings, and future IoT integration.

**4. Predictive Occupancy Analytics**

Uses historical and contextual information to estimate future classroom demand and occupancy.

**5. Unused Classroom Detection**

Identifies underutilized spaces, cancelled lecture reservations, excess classroom capacity, and opportunities for better allocation.

**6. AI Optimization Engine**

Evaluates current allocations and recommends improved classroom assignments with explanations and expected utilization benefits.

**7. Conflict Detection**

Identifies faculty double bookings, classroom conflicts, division clashes, capacity violations, and unavailable resources.

**8. Smart Rescheduling**

Suggests alternative classrooms and schedules when faculty members are absent, rooms become unavailable, or academic schedules change.

**9. Campus Resource Analytics**

Provides department-wise, building-wise, and time-slot-wise utilization insights through interactive dashboards and visual reports.

---

## 6. Approach and Decision-Making Logic

ClassIQ combines constraint programming, machine learning, statistical analysis, and rule-based decision-making.

### A. Intelligent Timetable Generation

The timetable generator uses **Google OR-Tools CP-SAT** to solve academic scheduling constraints.

Inputs include:
- Subjects and required weekly lecture hours.
- Faculty availability.
- Division and student strength.
- Classroom capacity.
- Laboratory requirements.
- Working days and time slots.
- Room availability.

**Hard constraints – Must always be satisfied:**
- A faculty member cannot teach two classes simultaneously.
- A classroom cannot host multiple classes simultaneously.
- A division cannot attend multiple classes simultaneously.
- Classroom capacity must accommodate the assigned students.
- Laboratory subjects must use suitable laboratories.
- Classes cannot be scheduled during unavailable periods.

**Soft constraints – Optimized whenever possible:**
- Minimize unused seating capacity.
- Balance faculty workload.
- Reduce student timetable gaps.
- Distribute subjects across the week.
- Minimize unnecessary classroom changes.
- Improve overall classroom utilization.

The solver searches for a feasible schedule and optimizes the selected objectives.

If no feasible solution exists, the system should identify the conflicting constraints rather than publish an invalid timetable.

### B. Smart Classroom Allocation

The allocation engine evaluates available rooms using:

- Capacity suitability.
- Time-slot availability.
- Required equipment.
- Room type.
- Department requirements.
- Faculty availability.
- Building location.

It prioritizes classrooms that satisfy all mandatory requirements while minimizing unnecessary capacity wastage.

### C. Occupancy Prediction

The prediction module uses features such as:

- Timetable information.
- Student division strength.
- Historical occupancy.
- Day of the week.
- Time of day.
- Academic calendar.
- Previous usage patterns.

Machine learning models such as Random Forest and Gradient Boosting can be evaluated to estimate classroom demand.

Model performance is assessed using MAE and RMSE. Prediction quality must be validated against suitable historical or test data.

### D. Unused Classroom Detection

The system compares expected or observed occupancy against classroom capacity and utilization patterns.

Example:

A classroom has 80 seats but is assigned to a division of 18 students.

Estimated capacity utilization:

18 / 80 × 100 = 22.5%

ClassIQ can recommend a smaller suitable classroom if one is available and all scheduling constraints are satisfied.

It also identifies rooms that are scheduled but reported as unused by the occupancy source.

**Important:** A timetable alone cannot prove that a classroom is physically empty. ClassIQ distinguishes schedule-based estimates from sensor-confirmed occupancy.

### E. Optimization Recommendations

Every recommendation considers:

1. Current classroom assignment.
2. Alternative available classrooms.
3. Capacity and facility compatibility.
4. Faculty and division conflicts.
5. Expected utilization improvement.
6. Operational feasibility.

Administrators review and approve recommendations before changes are applied to published schedules.

---

## 7. Technology Stack

| Component | Technology | Purpose |
|---|---|---|
| Frontend | Next.js, React, TypeScript | Responsive application |
| UI | Tailwind CSS, shadcn/ui | Interface design |
| Visualization | Recharts | Analytics and charts |
| Calendar | FullCalendar | Timetable visualization |
| Backend | Python, FastAPI | API and business logic |
| Database | Supabase PostgreSQL | Persistent data storage |
| Authentication | Supabase Auth | User authentication |
| Optimization | Google OR-Tools CP-SAT | Timetable optimization |
| Machine Learning | Scikit-learn, XGBoost | Occupancy prediction |
| Data Processing | Pandas, NumPy | Data preparation and analysis |
| Deployment | Vercel, Render | Application hosting |

---

## 8. How It Works

### Main Workflow

1. **Institution Setup:** Administrators configure departments, buildings, classrooms, subjects, faculty, and divisions.
2. **Academic Requirements:** Scheduling requirements, weekly lecture hours, faculty availability, and time slots are entered.
3. **Timetable Optimization:** The OR-Tools engine evaluates constraints and generates a feasible, optimized timetable.
4. **Classroom Allocation:** The system recommends suitable rooms according to capacity, facilities, and availability.
5. **Occupancy Monitoring:** Classroom occupancy is displayed using the selected data source.
6. **Prediction and Analysis:** The ML module estimates future demand and identifies usage patterns.
7. **Problem Detection:** The system identifies conflicts and potentially underutilized classrooms.
8. **Smart Recommendations:** Alternative room assignments and scheduling improvements are suggested.
9. **Approval and Publishing:** Authorized administrators review and publish timetable changes.
10. **Reporting:** Campus utilization insights and scheduling reports can be generated.

### Example Scenario

A division containing 58 students needs a classroom.

Available classrooms:

| Classroom | Capacity | Availability |
|---|---:|---|
| A-101 | 40 | Available |
| A-102 | 60 | Available |
| A-103 | 90 | Available |
| A-104 | 70 | Unavailable |

ClassIQ eliminates A-101 because its capacity is insufficient and A-104 because it is unavailable.

It then evaluates the remaining suitable rooms and recommends A-102 because it provides sufficient capacity with less unused seating than A-103.

The final recommendation also considers required facilities and other scheduling constraints.

---

## 9. Simulation and Demonstration Environment

ClassIQ is designed to operate even when physical classroom occupancy sensors and institutional historical datasets are unavailable.

A configurable synthetic campus environment can demonstrate the complete workflow.

### Demonstration Dataset

- 3 academic buildings.
- 30 classrooms.
- 5 laboratories.
- 4 departments.
- 12 divisions.
- 30 faculty members.
- Sample academic timetables.
- Synthetic occupancy records.

These values represent illustrative demonstration data, not actual institutional measurements.

### Simulation Capabilities

- Simulated student entry and exit.
- Dynamic classroom occupancy.
- Cancelled lectures.
- Faculty absences.
- Classroom unavailability.
- Overcrowding scenarios.
- Empty classroom scenarios.
- Historical occupancy generation.

Simulation controls include Start, Pause, Resume, Reset, and Speed Adjustment.

All simulated readings are clearly identified as demonstration data and kept distinguishable from real sensor measurements.

---

## 10. Main Features and Usage

| Feature | User Action | System Response |
|---|---|---|
| Dashboard | Open overview | Displays campus scheduling statistics |
| Timetable Generator | Enter academic requirements | Generates an optimized schedule |
| Classroom Allocation | Submit class requirements | Recommends suitable rooms |
| Live Occupancy | Open occupancy dashboard | Displays room occupancy and availability |
| Occupancy Prediction | Select a date or time slot | Estimates future classroom demand |
| Unused Room Detection | Run utilization analysis | Identifies underutilized spaces |
| Conflict Detection | Validate timetable | Reports scheduling conflicts |
| Smart Rescheduling | Select an affected class | Suggests feasible alternatives |
| Resource Analytics | Select department or building | Displays utilization insights |
| Reports | Choose reporting period | Generates downloadable reports |

---

## 11. Database Architecture

ClassIQ uses Supabase PostgreSQL for structured and persistent data management.

Major entities include:

- Profiles and user roles.
- Institutions and departments.
- Academic years and semesters.
- Buildings and classrooms.
- Classroom equipment.
- Faculty and availability.
- Subjects and divisions.
- Timetable entries and versions.
- Classroom bookings.
- Occupancy readings.
- Occupancy predictions.
- Optimization recommendations.
- Scheduling conflicts.
- Maintenance records.
- Notifications.
- Simulation settings.
- Audit logs.

Relationships, foreign keys, indexes, validation constraints, and Row Level Security are used to maintain data integrity and access control.

---

## 12. Deployment Instructions

### Prerequisites

Install:

- Node.js (LTS recommended).
- Python 3.11 or compatible supported version.
- Git.
- Supabase account.

### Step 1: Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <YOUR_PROJECT_FOLDER>
```

### Step 2: Configure the Frontend

```bash
cd frontend
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Run:

```bash
npm run dev
```

Frontend:

```text
http://localhost:3000
```

### Step 3: Configure the Backend

Open a separate terminal:

```bash
cd backend
python -m venv venv
```

Activate the virtual environment.

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create `.env`:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
DATABASE_URL=your_database_connection_string
```

Run FastAPI:

```bash
uvicorn app.main:app --reload
```

Backend:

```text
http://localhost:8000
```

API documentation:

```text
http://localhost:8000/docs
```

### Step 4: Database Setup

1. Create a Supabase project.
2. Execute the provided database migration scripts.
3. Configure authentication.
4. Enable Row Level Security.
5. Add synthetic demonstration records.
6. Configure the required environment variables.

### Step 5: Run the Application

Start the frontend and backend in separate terminals.

Open:

```text
http://localhost:3000
```

For production, deploy the frontend to Vercel and the backend to Render.

Configure production environment variables, database permissions, CORS, and API URLs before deployment.

**Security:** Never commit `.env` files or expose the Supabase service-role key in frontend code. Use secure server-side authentication and authorization.

---

## 13. Assumptions and Limitations

### Assumptions

- Academic scheduling requirements are provided by authorized administrators.
- Classroom capacities and facilities are maintained accurately.
- Faculty availability and division strength are updated.
- Timetable constraints are configurable according to institutional rules.
- Synthetic data is acceptable for demonstrating the system before real data integration.
- Administrators approve changes before publishing updated timetables.

### Limitations

- Occupancy predictions depend on the quality and availability of historical data.
- Synthetic simulation results do not represent actual campus occupancy.
- Timetable optimization quality depends on correctly configured constraints and objective weights.
- Physical occupancy confirmation requires suitable IoT sensors or another reliable occupancy data source.
- External notification services and hardware integrations may require additional configuration.
- Real-world deployment requires institution-specific academic policies, access permissions, and validation.

### Future Scope

- ESP32-based anonymous occupancy monitoring.
- Integration with institutional ERP and student information systems.
- Automated attendance-system integration where authorized.
- Multi-campus scheduling.
- Advanced demand forecasting.
- Energy-aware classroom allocation.
- Mobile application for students and faculty.
- Intelligent examination hall allocation.

---

## 14. Expected Impact

ClassIQ aims to help educational institutions:

- Reduce manual timetable preparation.
- Prevent scheduling conflicts.
- Improve classroom capacity matching.
- Identify unused infrastructure.
- Make classroom allocation more efficient.
- Improve visibility into campus resource utilization.
- Support faster and more informed scheduling decisions.

The actual impact should be measured during institutional pilots using baseline and post-implementation data rather than assumed in advance.

---

## 15. Live Application and Project Links

| Resource | Link |
|---|---|
| Live Application | [Add your deployed application URL] |
| GitHub Repository | [Add your GitHub repository URL] |
| API Documentation | [Add your deployed FastAPI /docs URL] |
| Demo Video | [Add your demonstration video URL] |

**Live Application:** `YOUR_LIVE_APPLICATION_URL`

**GitHub:** `YOUR_GITHUB_REPOSITORY_URL`

---

## 16. Why ClassIQ?

Traditional classroom management focuses on assigning rooms and preparing schedules.

ClassIQ goes further by connecting scheduling, optimization, prediction, and resource analytics into one intelligent decision-making platform.

Its core innovation is the combination of:

- Constraint-based academic timetable generation.
- Intelligent classroom capacity matching.
- Predictive occupancy analytics.
- Underutilized space detection.
- Explainable classroom optimization.
- Approval-based intelligent rescheduling.

**ClassIQ doesn't just manage classrooms. It helps institutions make better decisions about their entire academic space utilization.**

---

<p align="center">
  <strong>ClassIQ – Every Space. Every Schedule. Optimized by AI.</strong>
</p>

<p align="center">
  Built to make campus infrastructure smarter, scheduling simpler, and resource utilization more efficient.
</p>