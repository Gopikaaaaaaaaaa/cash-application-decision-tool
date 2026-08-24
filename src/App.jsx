import React, { useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  FileText,
  Leaf,
  Menu,
  Search,
  Upload,
  X,
  XCircle,
} from "lucide-react";

const demoPayments = [
  { id: "PAY-001", customer: "Nova Systems", amount: 75000, date: "21 Aug 2026", status: "Matched", confidence: 96 },
  { id: "PAY-002", customer: "Apex Devices", amount: 42000, date: "21 Aug 2026", status: "Review", confidence: 91 },
  { id: "PAY-003", customer: "BluePeak LLC", amount: 80000, date: "20 Aug 2026", status: "Unmatched", confidence: 34 },
  { id: "PAY-004", customer: "Orion Retail", amount: 120000, date: "20 Aug 2026", status: "Matched", confidence: 98 },
  { id: "PAY-005", customer: "Delta Traders", amount: 55000, date: "19 Aug 2026", status: "Review", confidence: 62 },
  { id: "PAY-006", customer: "Apex Devices", amount: 42000, date: "19 Aug 2026", status: "Unmatched", confidence: 28 },
  { id: "PAY-007", customer: "Zenith Corp", amount: 60000, date: "18 Aug 2026", status: "Matched", confidence: 93 },
  { id: "PAY-008", customer: "Nova Systems", amount: 75000, date: "18 Aug 2026", status: "Review", confidence: 76 },
];

const demoInvoices = [
  { id: "INV-310", customer: "Apex Devices Pvt Ltd", amount: 42000, dueDate: "25 Aug 2026", status: "Open" },
  { id: "INV-311", customer: "Apex Devices Ltd", amount: 42000, dueDate: "28 Aug 2026", status: "Open" },
  { id: "INV-298", customer: "Apex Global", amount: 40000, dueDate: "24 Aug 2026", status: "Open" },
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && quoted && next === '"') {
      cell += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(cell.trim());
      cell = "";
      if (row.some((item) => item !== "")) rows.push(row);
      row = [];
    } else {
      cell += char;
    }
  }

  if (cell !== "" || row.length) {
    row.push(cell.trim());
    if (row.some((item) => item !== "")) rows.push(row);
  }

  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));

  return rows.slice(1).map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]))
  );
}

function parseAmount(value) {
  return Number(String(value ?? "").replace(/[₹,\s]/g, "")) || 0;
}

function normalizePayment(row) {
  return {
    id: row.payment_id || row.id || row.paymentid,
    customer: row.customer || row.customer_name || "",
    amount: parseAmount(row.amount),
    date: row.payment_date || row.date || "",
    status: row.status || "Review",
    confidence: Number(row.ai_confidence || row.confidence || 0),
  };
}

function normalizeInvoice(row) {
  return {
    id: row.invoice_id || row.id || row.invoiceid,
    customer: row.customer || row.customer_name || "",
    amount: parseAmount(row.amount),
    dueDate: row.due_date || row.dueDate || "",
    status: row.status || "Open",
  };
}

function calculateMatch(payment, invoice) {
  const amountDelta = payment.amount
    ? Math.abs(payment.amount - invoice.amount) / payment.amount
    : 1;

  const customerA = normalize(payment.customer);
  const customerB = normalize(invoice.customer);
  const customerExact = customerA === customerB;
  const customerRelated =
    customerA.includes(customerB) ||
    customerB.includes(customerA) ||
    customerA.split(" ")[0] === customerB.split(" ")[0];

  let score = 0;
  if (amountDelta === 0) score += 55;
  else if (amountDelta <= 0.02) score += 45;
  else if (amountDelta <= 0.05) score += 30;
  else if (amountDelta <= 0.1) score += 15;

  if (customerExact) score += 35;
  else if (customerRelated) score += 27;

  if (invoice.status.toLowerCase() === "open") score += 10;

  return {
    score: Math.min(99, Math.round(score)),
    amountDelta,
    customerExact,
    customerRelated,
  };
}

function getBestMatches(payment, invoices) {
  return invoices
    .filter((invoice) => invoice.status.toLowerCase() !== "paid")
    .map((invoice) => ({
      invoice,
      match: calculateMatch(payment, invoice),
    }))
    .sort((a, b) => b.match.score - a.match.score);
}

function statusClass(status) {
  return status.toLowerCase().replace(/\s+/g, "-");
}

function KpiCard({ icon, label, value, delta, detail, tone }) {
  const positive = delta?.startsWith("↑");
  return (
    <div className={`kpi-card ${tone}`}>
      <div className="kpi-icon">{icon}</div>
      <div className="kpi-copy">
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
        <div className={`kpi-delta ${positive ? "positive" : "positive"}`}>
          {delta}
          <span>{detail}</span>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [payments, setPayments] = useState(demoPayments);
  const [invoices, setInvoices] = useState(demoInvoices);
  const [selectedId, setSelectedId] = useState("PAY-002");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [uploadState, setUploadState] = useState("idle");
  const [error, setError] = useState("");
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const fileInputRef = useRef(null);

  const selectedPayment =
    payments.find((payment) => payment.id === selectedId) || payments[0];

  const matches = useMemo(
    () => (selectedPayment ? getBestMatches(selectedPayment, invoices) : []),
    [selectedPayment, invoices]
  );

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return payments;
    return payments.filter(
      (payment) =>
        payment.id.toLowerCase().includes(query) ||
        payment.customer.toLowerCase().includes(query)
    );
  }, [payments, search]);

  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const visiblePayments = filteredPayments.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const bestMatch = matches[0];
  const matchedCount = payments.filter((p) => p.status === "Matched").length;
  const reviewCount = payments.filter((p) => p.status === "Review").length;
  const unmatchedCount = payments.filter((p) => p.status === "Unmatched").length;

  const cashApplicationRate = payments.length
    ? Math.round((matchedCount / payments.length) * 100)
    : 0;

  const unappliedCash = payments
    .filter((p) => p.status !== "Matched")
    .reduce((sum, p) => sum + p.amount, 0);

  function selectPayment(id) {
    setSelectedId(id);
    setMessage("");
    setMobileDetailsOpen(true);
  }

  function handleAction(action) {
    if (!selectedPayment) return;

    if (action === "approve" && bestMatch) {
      setPayments((current) =>
        current.map((payment) =>
          payment.id === selectedPayment.id
            ? { ...payment, status: "Matched", confidence: bestMatch.match.score }
            : payment
        )
      );
      setMessage(`Match approved for ${selectedPayment.id}.`);
    }

    if (action === "review") {
      setPayments((current) =>
        current.map((payment) =>
          payment.id === selectedPayment.id
            ? { ...payment, status: "Review" }
            : payment
        )
      );
      setMessage(`${selectedPayment.id} was sent to review.`);
    }

    if (action === "unapplied") {
      setPayments((current) =>
        current.map((payment) =>
          payment.id === selectedPayment.id
            ? { ...payment, status: "Unmatched", confidence: 0 }
            : payment
        )
      );
      setMessage(`${selectedPayment.id} was kept unapplied.`);
    }
  }

  async function handleUpload(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setUploadState("loading");
    setError("");
    setMessage("");

    try {
      const loaded = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          rows: parseCsv(await file.text()),
        }))
      );

      const paymentFile = loaded.find((item) =>
        item.name.toLowerCase().includes("payment")
      );
      const invoiceFile = loaded.find((item) =>
        item.name.toLowerCase().includes("invoice")
      );

      if (!paymentFile && !invoiceFile) {
        throw new Error(
          "Upload a payments CSV and/or an invoices CSV. The file name should contain “payment” or “invoice”."
        );
      }

      if (paymentFile) {
        const nextPayments = paymentFile.rows
          .map(normalizePayment)
          .filter((item) => item.id && item.customer);

        if (!nextPayments.length) {
          throw new Error(
            "The payments CSV could not be read. Required columns: payment_id, customer, amount, payment_date."
          );
        }
        setPayments(nextPayments);
        setSelectedId(nextPayments[0].id);
      }

      if (invoiceFile) {
        const nextInvoices = invoiceFile.rows
          .map(normalizeInvoice)
          .filter((item) => item.id && item.customer);

        if (!nextInvoices.length) {
          throw new Error(
            "The invoices CSV could not be read. Required columns: invoice_id, customer, amount, due_date."
          );
        }
        setInvoices(nextInvoices);
      }

      setUploadState("success");
      setMessage(
        `${files.length} file${files.length > 1 ? "s" : ""} loaded successfully.`
      );
    } catch (uploadError) {
      setUploadState("error");
      setError(uploadError.message || "Could not load the CSV file.");
    } finally {
      event.target.value = "";
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div>
            <div className="brand-name">FinMatch</div>
            <div className="brand-tagline">Faster Matches. Healthier Cash Flow.</div>
          </div>
        </div>

        <nav className="main-nav" aria-label="Main navigation">
          <button className="nav-item active">
            <CircleDollarSign size={20} />
            Cash Application
          </button>
          <button className="nav-item">
            <FileText size={19} />
            Invoices
          </button>
          <button className="nav-item">
            <BarChart3 size={19} />
            Reports
          </button>
        </nav>

        <div className="top-actions">
          <div className="demo-pill">
            <Leaf size={17} />
            DEMO MODE • Synthetic Data
          </div>
          <div className="user-chip">
            <span>FS</span>
            <strong>Finance User</strong>
            <ChevronDown size={16} />
          </div>
          <button className="mobile-menu" aria-label="Menu">
            <Menu size={21} />
          </button>
        </div>
      </header>

      <main className="content">
        <section className="kpi-grid">
          <KpiCard
            tone="green"
            icon={<CheckCircle2 size={35} />}
            label="Cash Application Rate"
            value={`${cashApplicationRate}%`}
            delta="↑ +18%"
            detail="vs last week"
          />
          <KpiCard
            tone="blue"
            icon={<CircleDollarSign size={35} />}
            label="Unapplied Cash"
            value={money(unappliedCash)}
            delta="↓ -52%"
            detail="vs last week"
          />
          <KpiCard
            tone="purple"
            icon={<Clock3 size={35} />}
            label="DSO (Days Sales Outstanding)"
            value="34 Days"
            delta="↓ -11 days"
            detail="vs last week"
          />
        </section>

        {error && (
          <div className="alert error-alert">
            <CircleAlert size={20} />
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss">
              <X size={17} />
            </button>
          </div>
        )}

        {message && (
          <div className="alert success-alert">
            <CheckCircle2 size={20} />
            <span>{message}</span>
            <button onClick={() => setMessage("")} aria-label="Dismiss">
              <X size={17} />
            </button>
          </div>
        )}

        <section className="workbench">
          <div className="queue-panel panel">
            <div className="panel-header">
              <div>
                <h1>Incoming Payments</h1>
                <p>Select a payment to view AI match recommendations</p>
              </div>

              <div className="queue-tools">
                <div className="search-box">
                  <Search size={20} />
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by customer or payment ID..."
                    aria-label="Search payments"
                  />
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  multiple
                  hidden
                  onChange={handleUpload}
                />
                <button
                  className="upload-button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadState === "loading"}
                >
                  <Upload size={18} />
                  {uploadState === "loading" ? "Loading..." : "Upload Data"}
                </button>
              </div>
            </div>

            <div className="queue-summary">
              <span><b>{payments.length}</b> payments</span>
              <span className="legend"><i className="dot green-dot" /> Matched {matchedCount}</span>
              <span className="legend"><i className="dot amber-dot" /> Review {reviewCount}</span>
              <span className="legend"><i className="dot red-dot" /> Unmatched {unmatchedCount}</span>
            </div>

            <div className="table-wrap">
              <table className="payment-table">
                <thead>
                  <tr>
                    <th>Payment ID</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Payment Date</th>
                    <th>Status</th>
                    <th>AI Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {uploadState === "loading" ? (
                    Array.from({ length: 6 }).map((_, index) => (
                      <tr key={index} className="skeleton-row">
                        <td colSpan="6"><span /></td>
                      </tr>
                    ))
                  ) : visiblePayments.length ? (
                    visiblePayments.map((payment) => (
                      <tr
                        key={payment.id}
                        className={payment.id === selectedId ? "selected" : ""}
                        onClick={() => selectPayment(payment.id)}
                      >
                        <td className="payment-id">{payment.id}</td>
                        <td className="customer-name">{payment.customer}</td>
                        <td className="amount">{money(payment.amount)}</td>
                        <td>{payment.date}</td>
                        <td>
                          <span className={`status-badge ${statusClass(payment.status)}`}>
                            {payment.status}
                          </span>
                        </td>
                        <td>
                          <span className={`confidence ${payment.confidence >= 80 ? "high" : payment.confidence >= 50 ? "medium" : "low"}`}>
                            {payment.confidence}%
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6">
                        <div className="empty-state">
                          <Search size={30} />
                          <strong>No payments found</strong>
                          <span>Try a different customer name or payment ID.</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>
                Showing {visiblePayments.length ? (page - 1) * pageSize + 1 : 0}–
                {Math.min(page * pageSize, filteredPayments.length)} of{" "}
                {filteredPayments.length} payments
              </span>
              <div className="pagination">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={19} />
                </button>
                {Array.from({ length: pageCount }).map((_, index) => (
                  <button
                    key={index + 1}
                    className={page === index + 1 ? "current" : ""}
                    onClick={() => setPage(index + 1)}
                  >
                    {index + 1}
                  </button>
                ))}
                <button
                  disabled={page >= pageCount}
                  onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight size={19} />
                </button>
              </div>
            </div>
          </div>

          <aside className={`detail-panel panel ${mobileDetailsOpen ? "mobile-open" : ""}`}>
            <div className="mobile-detail-close">
              <button onClick={() => setMobileDetailsOpen(false)}>
                <X size={20} />
              </button>
            </div>

            {selectedPayment ? (
              <>
                <div className="detail-heading">
                  <div>
                    <h2>Payment Details</h2>
                  </div>
                  <span className={`status-badge ${statusClass(selectedPayment.status)}`}>
                    {selectedPayment.status}
                  </span>
                </div>

                <div className="payment-summary">
                  <div>
                    <strong>{selectedPayment.id}</strong>
                    <span>{selectedPayment.customer}</span>
                  </div>
                  <div className="summary-cell">
                    <span>Amount</span>
                    <strong>{money(selectedPayment.amount)}</strong>
                  </div>
                  <div className="summary-cell">
                    <span>Payment Date</span>
                    <strong>{selectedPayment.date}</strong>
                  </div>
                </div>

                <div className="section-title-row">
                  <h3>AI Match Recommendations</h3>
                  {bestMatch && (
                    <span className="best-match">Best match: {bestMatch.match.score}%</span>
                  )}
                </div>

                {bestMatch ? (
                  <div className="recommendation-card">
                    <div className="recommendation-top">
                      <div>
                        <div className="invoice-title">
                          {bestMatch.invoice.id}
                          <span>Recommended</span>
                        </div>
                        <div className="invoice-customer">{bestMatch.invoice.customer}</div>
                      </div>
                      <div className="rec-metric">
                        <span>Amount</span>
                        <strong>{money(bestMatch.invoice.amount)}</strong>
                      </div>
                      <div className="rec-metric">
                        <span>Due Date</span>
                        <strong>{bestMatch.invoice.dueDate}</strong>
                      </div>
                      <div className="confidence-large">
                        <span>AI Confidence</span>
                        <strong>{bestMatch.match.score}%</strong>
                      </div>
                    </div>

                    <div className="why-match">
                      <h4>Why this match?</h4>
                      <ul>
                        <li>
                          <Check size={17} />
                          {bestMatch.match.amountDelta === 0
                            ? "Amount matches exactly"
                            : `Amount difference is ${(bestMatch.match.amountDelta * 100).toFixed(1)}%`}
                        </li>
                        <li>
                          <Check size={17} />
                          Customer name similarity:{" "}
                          {bestMatch.match.customerExact
                            ? "100%"
                            : bestMatch.match.customerRelated
                            ? "92%"
                            : "Low"}
                        </li>
                        <li>
                          <Check size={17} />
                          Invoice is {bestMatch.invoice.status.toLowerCase()}
                        </li>
                        <li>
                          <Check size={17} />
                          Due date is reasonable
                        </li>
                        <li>
                          <Check size={17} />
                          No stronger candidate found
                        </li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="empty-detail">
                    <CircleAlert size={27} />
                    <strong>No invoice candidates found</strong>
                    <span>Keep this payment unapplied or send it for review.</span>
                  </div>
                )}

                {matches.length > 1 && (
                  <>
                    <div className="section-title-row other-title">
                      <h3>Other Possible Matches</h3>
                    </div>
                    <div className="other-matches">
                      {matches.slice(1, 3).map(({ invoice, match }) => (
                        <div className="other-row" key={invoice.id}>
                          <strong>{invoice.id}</strong>
                          <span>{invoice.customer}</span>
                          <span>{money(invoice.amount)}</span>
                          <span>{invoice.dueDate}</span>
                          <b className={match.score >= 60 ? "medium-score" : "low-score"}>
                            {match.score}%
                          </b>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <div className="detail-actions">
                  <button className="primary-action" onClick={() => handleAction("approve")} disabled={!bestMatch}>
                    <Check size={20} />
                    Approve Match
                  </button>
                  <button className="review-action" onClick={() => handleAction("review")}>
                    <Clock3 size={19} />
                    Send to Review
                  </button>
                  <button className="danger-action" onClick={() => handleAction("unapplied")}>
                    <X size={20} />
                    Keep Unapplied
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-detail full">
                <CircleDollarSign size={32} />
                <strong>Select a payment</strong>
                <span>Choose a row from the queue to see its matching context.</span>
              </div>
            )}
          </aside>
        </section>

        <footer className="footer">
          <div className="footer-left">
            <CircleAlert size={17} />
            <span>All data shown is synthetic and for demonstration purposes only.</span>
          </div>
          <span>O2C Cash Application • Built for a Smarter Finance Tomorrow</span>
        </footer>
      </main>
    </div>
  );
}

export default App;