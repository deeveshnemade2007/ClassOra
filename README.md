# ClassOra – Intelligent Classroom Optimization

### Every Space. Every Schedule. Optimized by AI.

**An intelligent campus scheduling and classroom resource optimization platform designed to improve academic space utilization, simplify classroom allocation, and support smarter institutional decision-making.**

<p align="center">
  <img src="https://img.shields.io/badge/Domain-Smart%20Campus-2563EB?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Platform-Web%20Application-8B5CF6?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Hosting-Firebase-FFCA28?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Status-Prototype-0891B2?style=for-the-badge" />
</p>

---

## 1. Project Overview

**ClassOra** is an intelligent classroom management and academic space optimization platform that aims to transform traditional classroom allocation and timetable management into a more efficient, organized, and data-driven process.

Educational institutions frequently face challenges such as classroom scheduling conflicts, inefficient room allocation, overcrowded classrooms, underutilized infrastructure, and difficulties in managing timetable changes.

ClassOra addresses these challenges through a centralized platform for classroom management, intelligent allocation recommendations, scheduling conflict detection, occupancy simulation, and resource utilization insights.

Rather than simply managing classroom bookings, ClassOra aims to help institutions make smarter decisions about **when, where, and how their academic spaces should be utilized.**

### Our Vision

To transform educational campuses into intelligent, resource-efficient environments where every classroom, timetable, and academic resource is utilized effectively.

---

## 2. Chosen Vertical

**Campus – Smart Education Infrastructure and Resource Optimization**

ClassOra focuses on improving the operational efficiency of educational institutions through intelligent academic scheduling, classroom allocation, and campus resource management.

### Target Audience

- College Administrators
- Department Coordinators
- Faculty Members
- Students
- Facility Managers
- Educational Institutions

---

## 3. Problem Statement

Educational institutions often depend on manual processes and disconnected systems to manage classrooms and academic timetables.

This creates several operational challenges:

- **Timetable Complexity:** Preparing schedules while considering faculty, subjects, divisions, and classroom availability is time-consuming.
- **Classroom Conflicts:** Multiple classes may accidentally be assigned to the same room or faculty member.
- **Capacity Mismatch:** Smaller divisions may occupy large classrooms while larger divisions struggle to find suitable spaces.
- **Underutilized Infrastructure:** Classrooms may remain unused or unnecessarily reserved during available academic hours.
- **Unpredictable Occupancy:** Administrators may lack visibility into actual or expected classroom demand.
- **Inefficient Rescheduling:** Faculty absences, room maintenance, and unexpected changes make manual timetable adjustments difficult.
- **Limited Analytics:** Institutions often lack centralized insights into classroom utilization and resource efficiency.

### The Core Problem

**How can educational institutions intelligently allocate classrooms, optimize academic timetables, identify underutilized spaces, and improve campus infrastructure utilization without requiring expensive infrastructure upgrades?**

---

## 4. Proposed Solution

ClassOra provides a centralized platform for managing academic spaces and supporting better classroom allocation decisions.

The long-term vision combines academic scheduling, constraint-based optimization, occupancy analytics, predictive insights, and intelligent recommendations.

### Core Modules

**1. Intelligent Classroom Allocation**

Recommends suitable classrooms based on student strength, available seating capacity, classroom facilities, and scheduling availability.

**2. Classroom Management**

Allows administrators to manage classroom information, seating capacities, facilities, and availability.

**3. Scheduling Conflict Detection**

Identifies scheduling conflicts and helps prevent incompatible classroom assignments.

**4. Classroom Occupancy Simulation**

Demonstrates classroom occupancy scenarios through simulated student entry and exit activities.

**5. Underutilized Classroom Detection**

Helps identify opportunities to improve classroom capacity utilization through schedule-based analysis.

**6. Admin Dashboard**

Provides administrative controls for reviewing allocation requests, managing campus information, and maintaining application records.

**7. Data Backup and Restoration**

Supports exporting campus records into JSON files and restoring previously exported records.

**8. Predictive Occupancy Analytics – Planned**

Future integration of historical data and machine learning models to estimate classroom demand and occupancy.

**9. AI-Based Timetable Optimization – Planned**

Future integration of constraint programming to generate optimized academic timetables.

**10. Smart Rescheduling – Planned**

Future recommendations for alternative classroom assignments when rooms become unavailable or academic schedules change.

---

## 5. Current Implemented Features

The current prototype includes the following functionality:

| Feature                  | Description                                         | Status      |
| ------------------------ | --------------------------------------------------- | ----------- |
| Dashboard                | Classroom and scheduling overview                   | Implemented |
| Classroom Management     | Add, edit, filter, and delete rooms across A/B/C-Wing | Implemented |
| Classroom Allocation     | Recommend rooms and suggest conflict-free alt slots | Implemented |
| Weekly Timetable         | Interactive Mon–Sat grid with CSV export            | Implemented |
| Conflict Detection       | Identify room, faculty, division, capacity & eq     | Implemented |
| Occupancy Simulation     | Demonstrate simulated occupancy & cancellations     | Implemented |
| Library Occupancy        | Track student entry/exit across 300 library seats   | Implemented |
| Schedule-Based Analytics | Building bars, weekly slot heatmap & underuse check | Implemented |
| Admin Dashboard          | Approvals queue, class shifting & passcode settings | Implemented |
| Allocation Requests      | Review, batch-approve, or reject requests           | Implemented |
| JSON Export              | Download campus data backups                        | Implemented |
| JSON Import              | Restore campus data from backups                    | Implemented |
| Cloud Database           | Shared institutional data storage           | Planned     |
| User Authentication      | Secure multi-user authentication            | Planned     |
| ML Occupancy Prediction  | Predict classroom demand                    | Planned     |
| OR-Tools Optimization    | Constraint-based timetable generation       | Planned     |
| IoT Integration          | Real-time sensor-based occupancy            | Planned     |

**Important:** Occupancy simulation is not real-time physical occupancy monitoring. Current analytics are based on application and timetable data, not independently measured campus sensor readings.

---

## 6. Intelligent Classroom Allocation

ClassOra aims to improve classroom allocation by evaluating room suitability before recommending an assignment.

### Allocation Parameters

- Student strength
- Classroom capacity
- Time-slot availability
- Classroom facilities
- Room type
- Existing schedule
- Resource availability

### Allocation Logic

The current prototype evaluates available classroom information and provides allocation recommendations based on its implemented rules.

The intended optimization model will consider:

**Hard Constraints – Must Be Satisfied**

- A classroom cannot host multiple classes simultaneously.
- A faculty member cannot teach multiple classes simultaneously.
- A division cannot attend multiple classes simultaneously.
- Classroom capacity must accommodate assigned students.
- Required facilities must be available.
- Classes must be scheduled during available periods.

**Soft Constraints – Optimized Where Possible**

- Minimize unused seating capacity.
- Balance faculty workload.
- Reduce student timetable gaps.
- Distribute subjects across the week.
- Minimize unnecessary classroom changes.
- Improve overall classroom utilization.

### Future Optimization Engine

The planned optimization engine will use **Google OR-Tools CP-SAT** to solve timetable scheduling constraints and optimize classroom allocation.

---

## 7. Occupancy Monitoring and Analytics

ClassOra includes an occupancy simulation feature to demonstrate how classroom occupancy may change during academic activities.

### Current Capabilities

- Simulated student entry and exit.
- Dynamic occupancy changes.
- Classroom availability scenarios.
- Schedule-based utilization analysis.
- Identification of potentially underutilized spaces.

### Future Predictive Analytics

The planned prediction module may use:

- Timetable information.
- Student division strength.
- Historical occupancy.
- Day of the week.
- Time of day.
- Academic calendar.
- Previous classroom usage patterns.

Machine learning models such as Random Forest and Gradient Boosting can be evaluated for occupancy prediction.

Model performance should be assessed using suitable validation data and metrics such as MAE and RMSE.

**Data Transparency:** Simulated readings are demonstration values. Actual classroom occupancy confirmation requires reliable physical sensors or another verified occupancy data source.

---

## 8. How ClassOra Works

### Main Workflow

1. **Institution Setup:** Administrators configure classroom information and academic requirements.
2. **Classroom Management:** Classroom capacities and available facilities are maintained.
3. **Scheduling:** Academic classes and timetable information are entered.
4. **Classroom Allocation:** The system evaluates available rooms and recommends suitable options.
5. **Conflict Detection:** Scheduling information is checked for incompatible assignments.
6. **Occupancy Simulation:** Simulated occupancy scenarios demonstrate classroom usage.
7. **Resource Analysis:** Schedule-based insights help identify potential utilization improvements.
8. **Administrative Review:** Allocation requests can be reviewed and approved or rejected.
9. **Data Backup:** Campus records can be exported and restored using JSON files.

### Example Scenario

A division containing 58 students requires a classroom.

Available classrooms:

| Classroom | Capacity | Availability |
| --------- | -------: | ------------ |
| A-101     |       40 | Available    |
| A-102     |       60 | Available    |
| A-103     |       90 | Available    |
| A-104     |       70 | Unavailable  |

The system eliminates A-101 because its capacity is insufficient and A-104 because it is unavailable.

It then evaluates the remaining suitable rooms and can recommend A-102 because it provides sufficient capacity with less unused seating than A-103.

The final recommendation should also consider other scheduling constraints and required facilities.

---

## 9. Technology Stack

### Currently Implemented

| Component         | Technology       | Purpose                       |
| ----------------- | ---------------- | ----------------------------- |
| Frontend          | HTML5            | Application structure         |
| Styling           | CSS3             | Responsive user interface     |
| Application Logic | JavaScript       | Application functionality     |
| Browser Storage   | localStorage     | Local campus data persistence |
| Data Backup       | JSON             | Export and restoration        |
| Hosting           | Firebase Hosting | Public website deployment     |
| Version Control   | Git and GitHub   | Source code management        |
| CI/CD             | GitHub Actions   | Automated deployment workflow |

### Planned Technologies

| Component          | Technology                  | Intended Purpose               |
| ------------------ | --------------------------- | ------------------------------ |
| Frontend Framework | React / Next.js             | Scalable frontend architecture |
| Backend            | Python, FastAPI             | API and business logic         |
| Database           | Firebase Firestore          | Centralized cloud data storage |
| Authentication     | Firebase Authentication     | Secure user authentication     |
| Optimization       | Google OR-Tools CP-SAT      | Timetable optimization         |
| Machine Learning   | Scikit-learn, XGBoost       | Occupancy prediction           |
| Data Processing    | Pandas, NumPy               | Data preparation and analysis  |
| Visualization      | Recharts                    | Analytics and charts           |
| IoT                | ESP32 and occupancy sensors | Physical occupancy monitoring  |

*The planned technologies are part of the proposed development roadmap and are not claimed as currently integrated.*

---

## 10. System Architecture

### Current Architecture

The current application follows a lightweight browser-based architecture.

```mermaid
flowchart TD
    A[Administrator / User] --> B[ClassOra Web Application]
    B --> C[HTML and CSS Interface]
    B --> D[JavaScript Application Logic]
    D --> E[Classroom Management]
    D --> F[Allocation Recommendations]
    D --> G[Conflict Detection]
    D --> H[Occupancy Simulation]
    D --> I[Schedule-Based Analytics]
    E --> J[Browser localStorage]
    F --> J
    G --> J
    H --> J
    I --> J
    J --> K[JSON Export / Import]
    B --> L[Firebase Hosting]
```

### Proposed Future Architecture

```mermaid
flowchart TD
    A[Students / Faculty / Administrators] --> B[ClassOra Web Application]
    B --> C[Authentication Layer]
    C --> D[Backend API]
    D --> E[Firebase Firestore]
    D --> F[Allocation Engine]
    D --> G[OR-Tools Optimization Engine]
    D --> H[Machine Learning Module]
    I[IoT Occupancy Sensors] --> J[IoT Data Processing]
    J --> D
    F --> K[Recommendations]
    G --> K
    H --> K
    K --> B
```

---

## 11. Data Management and Security

### Current Data Management

The current prototype stores application records using browser `localStorage`.

This provides local persistence without requiring a backend server.

The application also supports:

- JSON data export.
- JSON data import.
- Restoration of previously exported records.
- Clearing locally stored campus data.

### Current Limitations

- Data is stored separately in each browser.
- Records are not automatically synchronized between devices.
- Clearing browser storage may remove locally saved records.
- The current administrative passcode mechanism is client-side and should not be treated as secure authentication.
- No centralized cloud database or multi-user authorization is currently integrated.

### Planned Cloud Data Management

Future versions will use Firebase Firestore and Firebase Authentication for centralized data storage and access management.

Security improvements will include:

- Role-based access control.
- Secure authentication.
- Firestore security rules.
- Validated server-side operations.
- Protected administrative actions.
- Audit logging.

Sensitive credentials and private configuration files must never be committed to the public repository.

---

## 12. Deployment

ClassOra is currently hosted using **Firebase Hosting** and its source code is maintained on GitHub.

### Live Application

**Website:** [https://classora-ba5ff.web.app](https://classora-ba5ff.web.app)

### GitHub Repository

**Repository:** [https://github.com/deeveshnemade2007/ClassOra](https://github.com/deeveshnemade2007/ClassOra)

### Run Locally

#### Prerequisites

- Git
- A modern web browser
- Node.js and Firebase CLI for deployment

#### Step 1: Clone the Repository

```bash
git clone https://github.com/deeveshnemade2007/ClassOra.git
cd ClassOra
```

#### Step 2: Open the Application

The current prototype is a static HTML application.

Open:

```text
public/index.html
```

in a browser, or serve `public/` using VS Code Live Server or a local HTTP server.

#### Run Unit Tests

```bash
npm test
```

Runs the Node.js unit test suite (`tests/engine.test.mjs`) for the scheduling, conflict detection, utilization, backup validation, and CSV export engine (`public/js/engine.js`).

#### Step 3: Install Firebase CLI

```bash
npm install -g firebase-tools
```

#### Step 4: Login to Firebase

```bash
firebase login
```

#### Step 5: Deploy

```bash
firebase deploy --only hosting
```

After successful deployment, Firebase provides the hosted application URL.

### Automated GitHub Deployment

The repository is configured with GitHub Actions workflows for Firebase Hosting.

The intended deployment process is:

1. Developer pushes changes to the `main` branch.
2. GitHub Actions detects the push.
3. Firebase Hosting deployment workflow executes.
4. Updated application files are deployed to Firebase Hosting.

Pull request workflows are also configured for preview deployments.

Deployment credentials are stored in GitHub repository secrets rather than directly in source code.

---

## 13. Assumptions and Limitations

### Assumptions

- Academic scheduling information is entered by authorized users.
- Classroom capacities and facilities are maintained accurately.
- Faculty availability and division strength are updated.
- Timetable constraints are configurable according to institutional requirements.
- Simulation can demonstrate occupancy scenarios before physical sensor integration.
- Administrators review important allocation decisions.

### Current Limitations

- The current prototype uses browser-based local storage rather than centralized cloud data.
- Occupancy simulation does not represent actual physical classroom occupancy.
- Current analytics are schedule-based rather than sensor-confirmed.
- Advanced machine learning prediction is not yet integrated.
- Full constraint-based timetable generation is not yet implemented.
- Secure multi-user authentication and role-based authorization are not yet integrated.
- Institutional ERP and IoT integrations require further development.

---

## 14. Future Scope

ClassOra has significant potential for expansion into a complete intelligent campus infrastructure platform.

### Planned Improvements

**1. Firebase Firestore Integration**

Centralized campus records and data synchronization across devices.

**2. Secure Authentication**

Separate access for administrators, faculty members, and students.

**3. AI Timetable Generation**

Constraint-based timetable optimization using Google OR-Tools CP-SAT.

**4. Predictive Occupancy Analytics**

Machine learning models for estimating future classroom demand.

**5. IoT-Based Occupancy Monitoring**

ESP32-based occupancy monitoring using appropriate sensors.

**6. Smart Rescheduling**

Automated alternative classroom recommendations during timetable disruptions.

**7. Advanced Analytics Dashboard**

Department-wise, building-wise, and time-slot-wise utilization insights.

**8. Campus ERP Integration**

Integration with existing institutional academic and administrative systems.

**9. Energy-Aware Classroom Allocation**

Better resource utilization through consideration of electricity and other infrastructure requirements.

**10. Multi-Campus Management**

Extending the platform to support multiple educational campuses.

---

## 15. Expected Impact

ClassOra aims to help educational institutions:

- Reduce manual classroom allocation effort.
- Prevent scheduling conflicts.
- Improve classroom capacity matching.
- Identify potentially underutilized infrastructure.
- Improve visibility into campus resource utilization.
- Support faster scheduling decisions.
- Encourage efficient use of existing educational infrastructure.

Actual impact should be measured through institutional pilots using baseline and post-implementation data rather than assumed performance improvements.

---

## 16. Why ClassOra?

Traditional classroom management focuses on assigning rooms and preparing schedules.

ClassOra aims to go further by connecting classroom management, scheduling, optimization, occupancy analysis, and intelligent recommendations in one platform.

Its long-term innovation focuses on:

- Intelligent classroom capacity matching.
- Constraint-based academic timetable generation.
- Predictive occupancy analytics.
- Underutilized space detection.
- Explainable allocation recommendations.
- Approval-based intelligent rescheduling.
- Data-driven campus resource optimization.

**ClassOra doesn't just manage classrooms. It aims to make every academic space more useful, efficient, and intelligent.**

---

## 17. Project Links

| Resource          | Link                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------- |
| Live Application  | [ClassOra](https://classora-ba5ff.web.app)                                              |
| GitHub Repository | [ClassOra on GitHub](https://github.com/deeveshnemade2007/ClassOra)                     |
| Firebase Console  | [Firebase Project](https://console.firebase.google.com/project/classora-ba5ff/overview) |

---

---

<p align="center">
  <strong>ClassOra – Every Space. Every Schedule. Optimized by AI.</strong>
</p>

<p align="center">
  Built to make campus infrastructure smarter, scheduling simpler, and resource utilization more efficient.
</p>