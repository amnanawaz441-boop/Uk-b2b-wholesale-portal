# UK B2B Electronics Wholesale & Agentic AI Management System

An enterprise-grade UK Electronics Wholesale B2B Management System featuring an **Agentic AI workflow** and **Human-in-the-Loop** warehouse controls. Built with React, Vite, TypeScript, Tailwind CSS, and Lucide Icons.

## Features

- **Role Switcher & Demo Login**: Seamlessly switch between 4 role-based views (`Lead / CRM`, `UK B2B Buyer`, `Warehouse Mate`, `CEO Command Center`) with real-time shared state.
- **View 0 — B2B Lead Generation & Agentic CRM**:
  - Public "Apply for UK B2B Trade Account" form (Company Name, UK VAT Number, Contact Email, Estimated Monthly Volume in £).
  - Simulated AI Lead Qualification Agent that verifies UK business details, scores leads (`Hot` / `Warm`), assigns Net-30 credit limits, updates the live CRM Pipeline Table, and logs actions to the CEO Audit Trail.
- **View 1 — UK B2B Buyer Portal**:
  - Live Product Catalog with SKU, live stock count, MOQ, tiered volume pricing (`5–19` vs `20+` units), and 12/24-month warranty info.
  - Smart Cart & Quantity Editor with inline AI Inventory Agent alerts for low/out-of-stock items, 20% UK VAT calculation, service charges, and payment mode selection (`Net-30`, `Net-60`, `COD`) with a visual Credit Limit Bar and overdue lock simulation.
  - Live Buyer History & Warranty/RMA Tab with downloadable UK VAT invoices and Serial/IMEI RMA claims.
- **View 2 — Warehouse Mate Dashboard (Human-in-the-Loop)**:
  - Incoming Orders & RMA Approval Queue with AI Customer History & Risk Report badges.
  - **Approve & Dispatch** modal to assign unique IMEI/Serial numbers, deduct live stock, generate UK 20% VAT invoices, and notify buyers.
  - **Reject Order** workflow requiring a reason and dispatching automated alerts to the Buyer and CEO.
  - Live Stock Monitor categorizing `High Stock`, `Low Stock (<10)`, `Out of Stock`, and `Dead Stock (>60 days)` with a `+ Stock In / Restock` modal and 1-click AI Warehouse Summary.
- **View 3 — CEO Command Center**:
  - Auto-updating KPI cards (New CRM Leads, Yesterday's Sales, Net Profit after 20% VAT, Approved/Pending/Rejected Orders).
  - User Management, Master Stock Inventory & End-of-Day Summary generator, and Immutable Live Audit Logs.
  - Sticky **CEO AI Copilot** panel with a live 1-minute alert ticker and interactive Q&A chat.
- **Webhook Settings**: Configure external n8n / Make.com webhook URLs while running 100% interactively out of the box.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, Lucide React
- **State & Services**: React Context (`B2BStoreContext`), simulated AI Agents (`aiAgents.ts`), UK VAT Invoice Generator (`invoiceGenerator.ts`), Webhook Service (`webhookService.ts`)

## How to Run

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm run dev
   ```

3. **Build for production**:
   ```bash
   npm run build
   ```

4. **Preview the production build locally**:
   ```bash
   npm run preview
   ```

## Screenshots

_Add screenshots of the 4 role views here:_
- `View 0: Lead / CRM Pipeline`
- `View 1: UK B2B Buyer Portal`
- `View 2: Warehouse Mate Dashboard`
- `View 3: CEO Command Center & AI Copilot`
