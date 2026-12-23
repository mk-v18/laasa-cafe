import { useEffect, useMemo, useState } from "react";
import { auth } from "../firebase";
import { getBills } from "../services/api";
import { createPortal, flushSync } from "react-dom";
import Receipt from "../components/Receipt";
import ItemsReport from "../components/ItemsReport";
import "./Dashboard.css";

function getBillDate(bill) {
  if (!bill?.createdAt) {
    return null;
  }

  if (bill.createdAt._seconds) {
    return new Date(bill.createdAt._seconds * 1000);
  }

  if (bill.createdAt.seconds) {
    return new Date(bill.createdAt.seconds * 1000);
  }

  const date = new Date(bill.createdAt);

  return Number.isNaN(date.getTime()) ? null : date;
}

function isSameDay(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

function formatDate(date) {
  if (!date) return "-";

  return date.toLocaleDateString("en-IN");
}

function formatTime(date) {
  if (!date) return "-";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Dashboard() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("today");

  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [selectedBill, setSelectedBill] = useState(null);

  // Controls the "items sold" report popup
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const user = auth.currentUser;

      if (!user) {
        throw new Error("You are not logged in.");
      }

      const token = await user.getIdToken();

      const data = await getBills(token);

      setBills(data.bills || []);
    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------
  // FILTER BILLS
  // --------------------------------

  const filteredBills = useMemo(() => {
    const now = new Date();

    return bills.filter((bill) => {
      const billDate = getBillDate(bill);

      if (!billDate) {
        return false;
      }

      // TODAY
      if (filter === "today") {
        return isSameDay(billDate, now);
      }

      // YESTERDAY
      if (filter === "yesterday") {
        const yesterday = new Date();

        yesterday.setDate(yesterday.getDate() - 1);

        return isSameDay(billDate, yesterday);
      }

      // ALL
      if (filter === "all") {
        return true;
      }

      // CUSTOM DATE
      if (filter === "custom") {
        if (!customFrom && !customTo) {
          return true;
        }

        const fromDate = customFrom
          ? new Date(`${customFrom}T00:00:00`)
          : null;

        const toDate = customTo
          ? new Date(`${customTo}T23:59:59.999`) // include the whole last second
          : null;

        if (fromDate && billDate < fromDate) {
          return false;
        }

        if (toDate && billDate > toDate) {
          return false;
        }

        return true;
      }

      return true;
    });
  }, [bills, filter, customFrom, customTo]);

  // --------------------------------
  // STATS
  // --------------------------------

  const stats = useMemo(() => {
    const sales = filteredBills.reduce(
      (sum, bill) => sum + Number(bill.total || 0),
      0
    );

    const billCount = filteredBills.length;

    const items = filteredBills.reduce(
      (sum, bill) =>
        sum +
        (bill.items || []).reduce(
          (itemSum, item) =>
            itemSum + Number(item.quantity || 0),
          0
        ),
      0
    );

    return {
      sales,
      bills: billCount,
      items,
    };
  }, [filteredBills]);

  // --------------------------------
  // ALL ITEMS SOLD (+ TOP 5)
  // --------------------------------

  const soldItems = useMemo(() => {
    const itemMap = {};

    filteredBills.forEach((bill) => {
      (bill.items || []).forEach((item) => {
        const itemId = item.itemId || item.name;

        if (!itemMap[itemId]) {
          itemMap[itemId] = {
            id: itemId, // unique React key (names can repeat)
            name: item.name,
            quantity: 0,
            sales: 0,
          };
        }

        itemMap[itemId].quantity += Number(
          item.quantity || 0
        );

        itemMap[itemId].sales += Number(
          item.total || 0
        );
      });
    });

    // Every item, best sellers first; ties are ordered by amount
    return Object.values(itemMap).sort(
      (a, b) => b.quantity - a.quantity || b.sales - a.sales
    );
  }, [filteredBills]);

  const topItems = soldItems.slice(0, 5);

  // --------------------------------
  // RECENT BILLS
  // --------------------------------

  const recentBills = filteredBills.slice(0, 5);

  // --------------------------------
  // FILTER LABEL
  // --------------------------------

  const filterLabel = {
    today: "Today",
    yesterday: "Yesterday",
    all: "All Time",
    custom: "Custom",
  }[filter];

  // Real date(s) for the report heading, so a printout is still clear later
  const reportPeriod = (() => {
    const day = (value) => formatDate(new Date(`${value}T00:00:00`));
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    if (filter === "today") return formatDate(new Date());
    if (filter === "yesterday") return formatDate(yesterday);
    if (filter === "custom" && (customFrom || customTo)) {
      if (customFrom === customTo) return day(customFrom);
      return `${customFrom ? day(customFrom) : "Start"} to ${
        customTo ? day(customTo) : "Today"
      }`;
    }
    return "All Time";
  })();

  // Open the report first (flushSync renders it immediately), then print
  const printReport = () => {
    flushSync(() => setShowReport(true));
    window.print();
  };

  // --------------------------------
  // LOADING
  // --------------------------------

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-loading">
          Loading dashboard...
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">

      {/* HEADER */}

      <div className="dashboard-header">

        <div>
          <p className="dashboard-eyebrow">
            CAFE MANAGEMENT
          </p>

          <h1>Dashboard</h1>

          <p>
            Sales, billing and business overview.
          </p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={loadDashboard}
        >
          ↻ Refresh
        </button>

      </div>

      {/* ERROR */}

      {error && (
        <div className="dashboard-error">
          {error}
        </div>
      )}

      {/* FILTER */}

      <div className="dashboard-filters">

        <button
          className={
            filter === "today"
              ? "dashboard-filter active"
              : "dashboard-filter"
          }
          onClick={() => setFilter("today")}
        >
          Today
        </button>

        <button
          className={
            filter === "yesterday"
              ? "dashboard-filter active"
              : "dashboard-filter"
          }
          onClick={() => setFilter("yesterday")}
        >
          Yesterday
        </button>

        <button
          className={
            filter === "all"
              ? "dashboard-filter active"
              : "dashboard-filter"
          }
          onClick={() => setFilter("all")}
        >
          All Time
        </button>

        <button
          className={
            filter === "custom"
              ? "dashboard-filter active"
              : "dashboard-filter"
          }
          onClick={() => setFilter("custom")}
        >
          Custom Date
        </button>

      </div>

      {/* CUSTOM DATE */}

      {filter === "custom" && (
        <div className="dashboard-custom-filter">

          <div>
            <label>From</label>

            <input
              type="date"
              value={customFrom}
              onChange={(e) =>
                setCustomFrom(e.target.value)
              }
            />
          </div>

          <div>
            <label>To</label>

            <input
              type="date"
              value={customTo}
              onChange={(e) =>
                setCustomTo(e.target.value)
              }
            />
          </div>

        </div>
      )}

      {/* STATS */}

      <div className="dashboard-stats">

        <div className="dashboard-stat">

          <span>Total Sales</span>

          <strong>
            ₹{stats.sales.toFixed(2)}
          </strong>

          <small>
            {filterLabel}
          </small>

        </div>

        <div className="dashboard-stat">

          <span>Total Bills</span>

          <strong>
            {stats.bills}
          </strong>

          <small>
            {filterLabel}
          </small>

        </div>

        <div className="dashboard-stat">

          <span>Items Sold</span>

          <strong>
            {stats.items}
          </strong>

          <small>
            {filterLabel}
          </small>

        </div>

      </div>

      {/* TOP ITEMS + RECENT BILLS */}

      <div className="dashboard-grid">

        {/* TOP ITEMS */}

        <div className="dashboard-card">

          <div className="dashboard-card-header">

            <div>
              <h2>Top Selling Items</h2>

              <span>
                {filterLabel}
              </span>
            </div>

          </div>

          {topItems.length === 0 ? (

            <p className="dashboard-empty">
              No sales for this period.
            </p>

          ) : (

            <div className="top-items">

              {topItems.map((item, index) => (

                <div
                  className="top-item"
                  key={item.id}
                >

                  <span className="top-item-rank">
                    {index + 1}
                  </span>

                  <div className="top-item-info">

                    <span className="top-item-name">
                      {item.name}
                    </span>

                    <small>
                      ₹{item.sales.toFixed(2)}
                    </small>

                  </div>

                  <strong>
                    {item.quantity}
                  </strong>

                </div>

              ))}

            </div>

          )}

        </div>

        {/* RECENT BILLS */}

        <div className="dashboard-card">

          <div className="dashboard-card-header">

            <div>
              <h2>Recent Bills</h2>

              <span>
                {filterLabel}
              </span>
            </div>

          </div>

          {recentBills.length === 0 ? (

            <p className="dashboard-empty">
              No bills found.
            </p>

          ) : (

            <div className="recent-bills">

              {recentBills.map((bill) => {

                const date = getBillDate(bill);

                return (
                  <div
                    className="recent-bill"
                    key={bill.id}
                  >

                    <div>

                      <strong>
                        {bill.billNumber}
                      </strong>

                      <small>
                        {formatDate(date)}{" "}
                        {formatTime(date)}
                      </small>

                    </div>

                    <strong>
                      ₹
                      {Number(
                        bill.total || 0
                      ).toFixed(2)}
                    </strong>

                  </div>
                );

              })}

            </div>

          )}

        </div>

      </div>

      {/* ALL ITEMS SOLD */}

      <div className="dashboard-card dashboard-items-sold">

        <div className="dashboard-card-header">
          <div>
            <h2>All Items Sold</h2>
            <span>{reportPeriod}</span>
          </div>

          <div className="items-sold-actions">
            <button
              className="bill-view-btn"
              onClick={() => setShowReport(true)}
              disabled={soldItems.length === 0}
            >
              View
            </button>
            <button
              className="bill-view-btn"
              onClick={printReport}
              disabled={soldItems.length === 0}
            >
              Print
            </button>
          </div>
        </div>

        {soldItems.length === 0 ? (
          <p className="dashboard-empty">No sales for this period.</p>
        ) : (
          <div className="bill-table-wrapper">
            <table className="bill-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Item</th>
                  <th>Qty Sold</th>
                  <th>Amount</th>
                </tr>
              </thead>

              <tbody>
                {soldItems.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>{item.name}</td>
                    <td>{item.quantity}</td>
                    <td>₹{item.sales.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>

              {/* Grand total for the selected period */}
              <tfoot>
                <tr>
                  <td colSpan={2}>Total ({soldItems.length} different items)</td>
                  <td>{stats.items}</td>
                  <td>₹{stats.sales.toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

      </div>

      {/* BILL HISTORY */}

      <div className="dashboard-card dashboard-bill-history">

        <div className="dashboard-card-header">

          <div>
            <h2>Bill History</h2>

            <span>
              {filteredBills.length} bills
            </span>
          </div>

        </div>

        {filteredBills.length === 0 ? (

          <p className="dashboard-empty">
            No bills found for this period.
          </p>

        ) : (

          <div className="bill-table-wrapper">

            <table className="bill-table">

              <thead>
                <tr>
                  <th>Bill No.</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {filteredBills.map((bill) => {

                  const date = getBillDate(bill);

                  const itemCount =
                    (bill.items || []).reduce(
                      (sum, item) =>
                        sum +
                        Number(item.quantity || 0),
                      0
                    );

                  return (
                    <tr key={bill.id}>

                      <td>
                        <strong>
                          {bill.billNumber}
                        </strong>
                      </td>

                      <td>
                        <div className="bill-date">

                          <span>
                            {formatDate(date)}
                          </span>

                          <small>
                            {formatTime(date)}
                          </small>

                        </div>
                      </td>

                      <td>
                        {itemCount}
                      </td>

                      <td>
                        <strong>
                          ₹
                          {Number(
                            bill.total || 0
                          ).toFixed(2)}
                        </strong>
                      </td>

                      <td>

                        <button
                          className="bill-view-btn"
                          onClick={() =>
                            setSelectedBill(bill)
                          }
                        >
                          View
                        </button>

                      </td>

                    </tr>
                  );

                })}

              </tbody>

            </table>

          </div>

        )}

      </div>

      {/* ITEMS SOLD REPORT MODAL */}

      {showReport && createPortal(
        <div
          className="receipt-modal-overlay"
          onClick={() => setShowReport(false)}
        >
          <div
            className="receipt-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="receipt-modal-header">
              <h2>Items Sold</h2>
              <button onClick={() => setShowReport(false)}>×</button>
            </div>

            <div className="receipt-preview">
              <ItemsReport
                items={soldItems}
                period={reportPeriod}
                billCount={stats.bills}
                totalQuantity={stats.items}
                totalSales={stats.sales}
              />
            </div>

            <div className="receipt-modal-actions">
              <button onClick={() => window.print()}>Print Report</button>
              <button
                className="secondary"
                onClick={() => setShowReport(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* RECEIPT MODAL */}

      {selectedBill && createPortal(

        <div
          className="receipt-modal-overlay"
          onClick={() => setSelectedBill(null)}
        >

          <div
            className="receipt-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="receipt-modal-header">

              <h2>
                Bill {selectedBill.billNumber}
              </h2>

              <button
                onClick={() =>
                  setSelectedBill(null)
                }
              >
                ×
              </button>

            </div>

            <div className="receipt-preview">

              <Receipt bill={selectedBill} />

            </div>

            <div className="receipt-modal-actions">

              <button
                onClick={() => window.print()}
              >
                Print Bill
              </button>

              <button
                className="secondary"
                onClick={() =>
                  setSelectedBill(null)
                }
              >
                Close
              </button>

            </div>

          </div>

        </div>,
        document.body
      )}

    </div>
  );
}

export default Dashboard;