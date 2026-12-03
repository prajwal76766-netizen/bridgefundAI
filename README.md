# Saathi — Emergency Money Decision Planner
> **“Make a money decision you can live with.”**  
> *Core Mission: Solve today's emergency without unnecessarily creating tomorrow's financial crisis.*

---

## 1. Executive Summary & Ideathon Pitch

Unexpected emergencies force people to make high-stakes financial choices within minutes: taking high-interest instant personal loans, maxing out credit cards, Buy Now Pay Later (BNPL) schemes, or exhausting all emergency savings. While these choices may address the immediate demand, they often cause immediate default on next week's college tuition, house rent, or grocery commitments.

**Saathi** is a fintech web application built for national-level student ideathons and fintech competitions. Instead of another generic expense tracker or basic loan comparison calculator, Saathi introduces three interconnected, deterministic innovations:

1. **Alternative-First Emergency Solver**: Discovers feasible debt-free paths (payment extensions, hospital triage waivers, institutional hardship grants, employer advances, mutual aid) before suggesting borrowing.
2. **Financial Digital Twin**: A deterministic 7, 30, and 90-day cash balance projection engine modeling exact daily inflows and outflows, reserve buffer protections, and flagging invisible future deficit hazards.
3. **Explainable Decision Engine**: Deterministically ranks emergency strategies using 6 transparent financial metrics (deadline feasibility, true capital cost, essential commitments protection, reserve cushion retention, and repayment timing vs payday).

---

## 2. Architecture & Tech Stack

```
Ideathon 26/
├── .env                       # Environment configuration (Gemini API key, Model, Port)
├── engine/
│   ├── financialEngine.js     # Core deterministic financial simulation & decision engine
│   └── engine.test.js         # Comprehensive unit tests suite (15 test specs)
├── server/
│   ├── server.js              # Native Node.js HTTP server & REST API (CORS, JSON, Static Serving)
│   ├── database.js            # SQLite database initialization, schemas & demo seeds
│   └── saathi.db              # High-performance persistent SQLite database (WAL mode)
├── public/
│   ├── index.html             # Semantic, accessible, mobile-responsive HTML5 SPA shell
│   ├── css/
│   │   └── styles.css         # Custom fintech design system (Forest green, mint, amber, coral)
│   └── js/
│       ├── app.js             # Client SPA controller, reactive state, toast system
│       ├── engine.js          # Browser copy of financial calculation engine (zero-latency)
│       ├── data/
│       │   ├── sampleScenarios.js # 3 Hackathon Demo scenarios (Scenario A, B, C)
│       │   └── assistanceData.js  # 12+ verified & demo assistance directory records
│       └── components/
│           ├── dashboard.js   # Page 1: Hero, quick demo loaders, active assessment
│           ├── assessment.js  # Page 2: 4-step intake wizard & review screen
│           ├── results.js     # Page 3: Explainable rankings & pros/cons breakdown
│           ├── simulator.js   # Page 4: Interactive Digital Twin & "What-If" sliders
│           ├── directory.js   # Page 5: Filterable non-loan assistance database
│           ├── scenarios.js   # Page 6: Saved scenarios & side-by-side comparison
│           ├── chat.js        # Page 7: Saathi Gemini AI Copilot & Chat History
│           ├── about.js       # Page 8: Privacy, assumptions & data purge controls
│           └── charts.js      # Zero-dependency vector SVG cash-flow projection chart
├── test-server-handlers.js    # Integration & SQLite CRUD validation test suite
├── package.json               # Project manifest & run scripts
└── README.md                  # Complete technical and product documentation
```

### Stack Highlights
- **Backend**: Node.js v24 HTTP server, native `node:sqlite` for persistent scenario storage.
- **Frontend**: Vanilla JavaScript (ES6+), custom CSS Design System following fintech design standards (deep forest green `#0F382A`, soft mint `#D1FAE5`, restrained amber `#D97706`, danger coral `#DC2626`).
- **Charts**: Custom vector SVG rendering with zero-balance deficit lines, buffer threshold markers, interactive hover tooltips, and dual before-and-after curves.
- **Testing**: Built-in `node:test` and `node:assert`.

---

## 3. Core Feature Walkthrough

### Page 1: Home Dashboard
- Welcome hero highlighting the core fintech thesis.
- **1-Click Demo Scenarios**: Immediate access for judges to explore realistic medical, education, and delayed-income scenarios.
- Active scenario card summarizing emergency demand, safe savings, and unfunded shortfall.
- Three architectural pillars visual breakdown.

### Page 2: Emergency Assessment Form
- 4-step intuitive intake wizard:
  1. *Emergency Details*: Category, Amount, Deadline in days.
  2. *Savings & Income*: Available savings, Protected reserve buffer, Expected income, Payday, Guaranteed vs Uncertain flag.
  3. *Upcoming Commitments & Debts*: Dynamic rows for Rent, College Tuition, EMIs, and BNPL.
  4. *Review & Simulate*: Validation check, partial data handling explanation, and instant preview.

### Page 3: Decision Results & Explainable Rankings
- Displays emergency required, safe savings, and remaining gap.
- Ranked feasible options with status badges:
  - `Verified Resource` (Green)
  - `User Must Confirm Eligibility` (Amber)
  - `Request Not Yet Approved` (Indigo)
  - `Illustrative Demo Entry` (Slate)
- Detailed financial matrices: Principal, Upfront deducted fees, Interest, Total Outflow, Net Disbursal.
- Explicit bullet points for **"Why Ranked Here"**, **"Why This Helps"**, and **"Risks to Watch"**.
- Transparent warning when no safe option is available, giving practical harm-reduction steps instead of fake affordability scores.

### Page 4: Future Financial Simulator (Digital Twin)
- 7-Day, 30-Day, and 90-Day time horizon views.
- Vector SVG Cash-Flow Projection Chart with hover tooltips and danger lines.
- Real-time "What-If" controls:
  - Borrowing amount slider (₹0 to 150% emergency need).
  - Repayment due date shifter (Day 5 to Day 90).
  - Stress-Test toggle: Delay income by 15 days.
  - Payment Extension toggle: Postpone essential bill by 14 days.
  - Reset to Baseline button.
- Chronological timeline of dated cash-flow events.

### Page 5: Assistance & Alternative Directory
- Search and filter across 6 categories (Medical, Education, Repairs, Travel, Family, General).
- Filter by Verification Status.
- Details: Typical relief range, turnaround days, eligibility conditions, required documents, evidence source, last verified date.
- **1-Click Action**: *"Incorporate into My Assessment"* automatically imports the alternative into the user's active assessment draft.

### Page 6: Saved Scenarios & Side-by-Side Comparison
- Persisted in SQLite database (`saathi.db`) with browser storage synchronization.
- Actions: Open, Rename, Duplicate, Compare, Delete, Export/Print Report.
- **Side-by-Side Comparison Matrix**: Compares two plans across true borrowing costs, safety buffers, and default risk.

### Page 7: Saathi Gemini AI Copilot (1-on-1 Advisory & Chat History)
- **Direct 1-on-1 Financial Advice**: Context-aware advisor grounded in user's active emergency numbers (savings, buffer, gap, upcoming commitments).
- **Persistent Multi-Session Chat History**: Create, switch, rename, and delete conversation threads backed by SQLite.
- **Official Model Catalog Support**:
  - `gemini-2.5-flash`: Fast & Recommended (1M token multimodal context)
  - `gemini-2.5-pro`: Deep Financial Reasoning for complex debts & contract audits
  - `gemini-2.5-flash-lite`: Ultra low-latency rapid counseling
  - `gemini-flash-latest` & `gemini-pro-latest`: Latest stable editions
  - `gemini-3.8-flash`: High-performance preview model
- **Actionable Tools**: 1-click drafting of formal 14-day payment extension requests for hospitals, universities, or landlords, loan trap audits, and negotiation scripts.
- **Resilient Fallback**: Robust local financial counselor fallback ensures continuous operation even when offline.

### Page 8: About, Privacy & Calculation Architecture
- Explanation of Saathi's ethical fintech principles and limitations.
- Mathematical definitions of the Protected Reserve Rule, True Borrowing Cost, and Chronological Balance.
- Privacy guarantee: No bank credentials, passwords, or OTPs collected.
- 1-Click "Purge Workspace Data" control.

---

## 4. Financial Calculation Engine & Mathematical Rigor

1. **Protected Reserve Rule**:
   $$\text{Usable Savings} = \max(0, \text{Available Savings} - \text{Protected Reserve})$$
   $$\text{Funding Gap} = \max(0, \text{Emergency Amount} - \text{Usable Savings})$$
   *If available savings is below the protected reserve, usable savings is strictly ₹0.*

2. **Upfront Fee & Net Disbursal**:
   $$\text{Upfront Fees} = (\text{Principal} \times \text{Fee}\%) + \text{Fixed Fee}$$
   $$\text{Net Disbursed} = \text{Principal} - \text{Upfront Fees}$$
   $$\text{Interest Amount} = \text{Principal} \times \left(\frac{\text{Annual Rate}}{100}\right) \times \left(\frac{\text{Tenure Days}}{365}\right)$$
   $$\text{Total Repayment} = \text{Principal} + \text{Interest Amount}$$
   $$\text{Total True Cost} = \text{Upfront Fees} + \text{Interest Amount}$$

3. **Chronological Cash-Flow Simulation**:
   $$\text{Balance}(t) = \text{Balance}(t-1) + \sum \text{Inflow}(t) - \sum \text{Outflow}(t) - \sum \text{Repayments}(t)$$
   Daily inflows (income, loan disbursals) are executed before daily outflows so morning salary can service afternoon commitments.

---

## 5. Live Demonstration Scenarios

- **Scenario A — Sudden Medical Emergency (₹8,000)**:
  - Emergency need: ₹8,000 within 48 hours.
  - Liquid savings: ₹3,000; Protected reserve: ₹1,000.
  - Upcoming college semester fee: ₹4,000 due on Day 7.
  - Expected salary: ₹7,000 on Day 10.
  - *Outcome*: Engine protects ₹1,000 reserve, uses ₹2,000 safe savings, recommends combining with a 14-day pharmacy payment extension or a small bridge credit line, avoiding default on the Day 7 college fee.

- **Scenario B — Urgent Education Fee (₹12,000)**:
  - Semester exam registration: ₹12,000 due in 3 days.
  - Liquid savings: ₹4,500; Protected reserve: ₹1,500.
  - Hostel rent & mess dues: ₹6,000 due on Day 5.
  - Expected stipend: ₹10,000 on Day 14.
  - *Outcome*: Recommends submitting the University Dean Hardship Staggered Installment Plan to prevent eviction from the hostel.

- **Scenario C — Delayed Income & Vehicle Repair (₹6,500)**:
  - Delivery vehicle engine repair: ₹6,500 needed in 24 hours.
  - Savings: ₹2,000; Protected reserve: ₹1,000.
  - Existing phone EMI: ₹1,500 on Day 8; Room rent: ₹4,500 on Day 7.
  - Client paycheck: ₹12,000 delayed by 15 days (Day 20).
  - *Outcome*: Engine flags that taking an instant loan with repayment on Day 15 triggers a catastrophic deficit of -₹4,800, because repayment occurs prior to delayed paycheck arrival on Day 20.

---

## 6. How to Run the Application

This checkout uses a Python Flask backend. If your terminal is at the parent folder (`ideathon 2.0`), first enter the project subfolder:
```powershell
cd ".\ideathon 2.0"
.\start.bat
```
This starts the server and opens `http://localhost:3000` in your browser. From inside the project subfolder, you can alternatively start the backend directly with:
```powershell
python server.py
```

The Node.js test files and server referenced in the original instructions are not present in this checkout, so those test commands cannot be run here.

---

## 7. Compliance & Ethical Guardrails

- **Zero Fabricated Loans**: Saathi does not fabricate lender rates or claim approvals.
- **Zero Predatory Endorsement**: Loans with upfront fee deductions and repayments due before income are flagged with red warnings.
- **Privacy-First**: No bank credentials, passwords, PAN cards, or OTPs are requested or stored.
- **Decision Support Only**: Clear disclaimer on every page noting that Saathi is an educational decision-support planner, not a registered NBFC or lender.
