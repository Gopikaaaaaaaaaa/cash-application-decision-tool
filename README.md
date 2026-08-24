# FinMatch — Cash Application Workbench

This is a frontend-only React/Vite template designed for a 3-hour assessment.

## What is included

- One decision-focused Cash Application screen.
- KPI cards.
- Incoming payment queue.
- Green / amber / red status coding.
- Selected-row highlighting.
- Payment detail panel.
- Rule-based match recommendations.
- Explainable match rationale.
- Approve Match / Send to Review / Keep Unapplied actions.
- Search.
- Pagination.
- CSV upload.
- Loading state.
- Empty state.
- Error state.
- Responsive/mobile layout.
- Synthetic demo data.
- No backend and no database.

## Run locally

```bash
npm install
npm run dev
```

Then open the local Vite URL shown in the terminal.

## Build for deployment

```bash
npm run build
```

The production build is generated in `dist/`.

## CSV format

### payments.csv

Required columns:

```text
payment_id,customer,amount,payment_date,status,ai_confidence
```

Example:

```text
PAY-001,Nova Systems,75000,21 Aug 2026,Matched,96
PAY-002,Apex Devices,42000,21 Aug 2026,Review,91
```

`status` and `ai_confidence` can be omitted. The app will use defaults.

### invoices.csv

Required columns:

```text
invoice_id,customer,amount,due_date,status
```

Example:

```text
INV-310,Apex Devices Pvt Ltd,42000,25 Aug 2026,Open
INV-311,Apex Devices Ltd,42000,28 Aug 2026,Open
```

The upload button accepts one or multiple CSV files. If the filename contains `payment`, it is treated as the payments file. If it contains `invoice`, it is treated as the invoices file.

## Matching logic

This demo intentionally uses transparent rules instead of a real ML model.

- Exact amount = strongest amount signal.
- Amount within 2% = strong amount signal.
- Customer name exact/related = customer signal.
- Open invoice = additional signal.
- The final score is capped at 99%.

The right panel explains the signals used for the recommendation so the judge can see why a match was suggested.

## Assessment-safe architecture

```text
finmatch-cash-application/
├── index.html
├── package.json
├── README.md
└── src/
    ├── App.jsx
    ├── main.jsx
    └── styles.css
```

There are deliberately no routing files, backend files, database files, API layers, or unnecessary abstractions. The goal is to keep the assessment implementation fast, readable, and reliable.
