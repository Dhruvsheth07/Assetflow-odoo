# AssetFlow — Build Prompt for Antigravity

Copy everything below into Antigravity as your project prompt.

---

## PROJECT BRIEF

Build **AssetFlow**, a full-stack Enterprise Asset & Resource Management System (ERP module). This is NOT industry-specific — any organization with equipment, furniture, vehicles, or shared spaces should be able to use it. Do NOT include purchasing, invoicing, or accounting features — this is explicitly out of scope.

**Tech stack:**
- Frontend: React + TypeScript + Tailwind CSS
- Backend: Node.js + Express.js
- Database: MongoDB (Mongoose)
- Auth: JWT-based, role-based access control
- Deploy-ready structure (separate `/client` and `/server` folders)

Build this as a complete, working, end-to-end application — not a mockup. Every button should work, every form should submit to a real API, every rule below must be enforced on the backend (not just hidden in the UI).

---

## ROLES (enforce strictly — no self-elevation)

1. **Admin** — full access, sets up departments/categories/employee directory, promotes employees
2. **Asset Manager** — registers/allocates assets, approves transfers, maintenance, audit discrepancies, approves returns
3. **Department Head** — views/manages their department's assets, approves department-level allocation/transfer requests, books resources
4. **Employee** — views own allocated assets, books resources, raises maintenance requests, initiates returns/transfers

**Critical rule:** Signup ONLY creates an Employee account. There is no role picker at signup. Roles are assigned ONLY by an Admin, from the Employee Directory screen. Do not let any UI or API path bypass this.

---

## DATA MODELS

Build these as MongoDB schemas with proper relationships (ObjectId refs):

- **User**: name, email, password (hashed), department (ref), role (enum: Employee/DepartmentHead/AssetManager/Admin), status (Active/Inactive)
- **Department**: name, head (ref User), parentDepartment (ref Department, optional — for hierarchy), status
- **AssetCategory**: name, optional custom fields (e.g. warrantyPeriod for Electronics — store as flexible key-value or JSON schema per category)
- **Asset**: name, category (ref), assetTag (auto-generated, e.g. AF-0001), serialNumber, acquisitionDate, acquisitionCost, condition, location, photos/documents (file uploads), isBookable (boolean flag), status (enum: Available/Allocated/Reserved/UnderMaintenance/Lost/Retired/Disposed)
- **Allocation**: asset (ref), allocatedTo (employee or department ref), allocatedDate, expectedReturnDate, actualReturnDate, conditionNotes, status (Active/Returned/Overdue)
- **TransferRequest**: asset (ref), fromHolder, toHolder, requestedBy, status (Requested/Approved/Rejected), approvedBy
- **Booking**: resource/asset (ref), bookedBy, startTime, endTime, status (Upcoming/Ongoing/Completed/Cancelled)
- **MaintenanceRequest**: asset (ref), raisedBy, issueDescription, priority, photo, status (Pending/Approved/Rejected/TechnicianAssigned/InProgress/Resolved), technicianAssigned, approvedBy
- **AuditCycle**: scope (department/location), dateRange, auditors (ref array), status (Open/Closed)
- **AuditItem**: auditCycle (ref), asset (ref), result (Verified/Missing/Damaged), notes
- **Notification**: user (ref), type, message, isRead, createdAt
- **ActivityLog**: user (ref), action, entityType, entityId, timestamp

---

## SCREENS & FEATURES TO BUILD

### 1. Login / Signup
- Email + password login with JWT session
- Signup creates Employee-role account only
- Forgot password flow (can be simplified: email-based reset token)
- Protected routes based on role

### 2. Dashboard (role-aware)
- KPI cards: Assets Available, Assets Allocated, Maintenance Today, Active Bookings, Pending Transfers, Upcoming Returns
- Overdue returns shown separately/highlighted (red) from upcoming ones
- Quick action buttons: Register Asset, Book Resource, Raise Maintenance Request (show/hide based on role permissions)

### 3. Organization Setup (Admin only, 3 tabs)
- **Departments tab**: CRUD, assign Department Head, optional parent department, Active/Inactive toggle
- **Asset Categories tab**: CRUD categories, optional category-specific fields
- **Employee Directory tab**: list all employees (name, email, dept, role, status), and here — ONLY here — Admin can promote an Employee to Department Head or Asset Manager

### 4. Asset Registration & Directory
- Register form: name, category dropdown, auto-generated Asset Tag, serial number, acquisition date, acquisition cost, condition, location, file/photo upload, bookable flag
- Search/filter by tag, serial number, category, status, department, location
- Per-asset detail view showing current status + full allocation history + maintenance history

### 5. Asset Allocation & Transfer
- Allocate asset to employee/department, with optional expected return date
- **Enforce the conflict rule server-side**: if asset is already allocated, block the new allocation, show "currently held by X", and offer a "Request Transfer" button instead
- Transfer workflow: Requested → Approved (by Asset Manager/Dept Head) → Re-allocated, with allocation history auto-updated
- Return flow: mark returned, capture condition check-in notes, status reverts to Available
- Background job or scheduled check: auto-flag allocations past Expected Return Date as Overdue, feeding Dashboard + Notifications

### 6. Resource Booking
- Calendar view showing a resource's existing bookings
- **Enforce overlap validation server-side**: reject any booking whose time range overlaps an existing one for that resource; back-to-back bookings (e.g., ending exactly when another starts) are allowed
- Booking status auto-transitions: Upcoming → Ongoing → Completed based on time; Cancelled on user action
- Cancel/reschedule; reminder notification before slot starts

### 7. Maintenance Management
- Raise request: asset, issue description, priority, photo upload
- Workflow: Pending → Approved/Rejected (Asset Manager only) → Technician Assigned → In Progress → Resolved
- Asset status auto-updates to Under Maintenance on approval, back to Available on Resolved
- Full maintenance history retained per asset

### 8. Asset Audit
- Create Audit Cycle: scope (department/location), date range, assign one or more auditors
- Auditor interface: mark each in-scope asset Verified / Missing / Damaged
- Auto-generate a discrepancy report listing all flagged items
- Close Audit Cycle: locks it, auto-updates asset statuses (e.g., confirmed-missing → Lost)
- Retain audit history per cycle

### 9. Reports & Analytics
- Asset utilization trends (most-used vs idle)
- Maintenance frequency by asset/category
- Assets due for maintenance or nearing retirement
- Department-wise allocation summary
- Resource booking heatmap (peak usage windows)
- Export capability (CSV at minimum)

### 10. Activity Logs & Notifications
- Notification triggers: Asset Assigned, Maintenance Approved/Rejected, Booking Confirmed/Cancelled/Reminder, Transfer Approved, Overdue Return Alert, Audit Discrepancy Flagged
- Full activity log: who did what, when — queryable/filterable
- In-app notification bell with unread count

---

## BUSINESS RULES TO ENFORCE ON THE BACKEND (not just UI)

1. No self-role-assignment at signup — hardcode role to Employee on registration endpoint
2. No double-allocation of a single asset — check current allocation status before allowing a new one
3. No overlapping bookings for the same resource — validate time range against existing bookings
4. Maintenance request must be Approved before asset status flips to Under Maintenance
5. Only Asset Manager can approve maintenance/transfers; only Admin can promote roles
6. Overdue detection (allocations + bookings + maintenance) should run automatically, not rely on manual checks

---

## BUILD ORDER (suggested, for incremental working demos)

1. Auth + role system + protected routing
2. Department/Category/Employee Directory (Org Setup)
3. Asset registration + directory + search
4. Allocation with conflict rule (this is a key demo moment — show it blocking a double-allocation)
5. Resource booking with overlap validation (second key demo moment)
6. Maintenance workflow
7. Dashboard wired to real data (KPIs, overdue highlighting)
8. Notifications + activity log
9. Audit cycles
10. Reports/analytics (can be simplified charts if time-constrained)

---

## DELIVERABLE EXPECTATIONS

- Seed script with sample data (departments, categories, a few users of each role, sample assets) so the app is demoable immediately
- Clean, consistent UI — use a simple design system (cards, tables, modals, status badges color-coded by state)
- README with setup instructions (env vars, how to run client + server, seed command)
- Make sure the two "conflict rule" demos (double-allocation block, booking overlap rejection) work reliably — these are the standout features to show judges
