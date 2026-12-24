import { useEffect, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { auth } from "../firebase";
import { tableRequest } from "../services/api";
import Receipt from "../components/Receipt";
import MenuHome from "./MenuHome";
import "./Dashboard.css"; // reuses the dashboard cards and receipt popup styles
import "./Tables.css";

export default function Tables() {
  const [tables, setTables] = useState([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ordering, setOrdering] = useState(null); // table whose menu is open
  const [viewing, setViewing] = useState(null); // table whose bill is previewed
  const [asking, setAsking] = useState(false); // "is the table completed?" dialog

  const call = async (...args) =>
    tableRequest(await auth.currentUser.getIdToken(), ...args);

  const load = async () => {
    try {
      setTables((await call()).tables);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Run a change, then always reload so the screen matches the server
  const run = async (...args) => {
    setBusy(true);
    setError("");
    try {
      await call(...args);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      await load();
      setBusy(false);
    }
  };

  const closeBill = () => {
    setViewing(null);
    setAsking(false);
    load(); // the card must know about a newly given bill number
  };

  const addTable = async (e) => {
    e.preventDefault();
    if (await run("", "POST", { name })) setName("");
  };

  const printBill = async () => {
    setBusy(true);
    setError("");
    try {
      // Get the bill number (new on first print, same one afterwards)
      const { billNumber } = await call(`/${viewing.id}/bill-number`, "POST", {
        version: viewing.order.version,
      });
      // Put it on the receipt before the print dialog opens
      flushSync(() => setViewing({ ...viewing, order: { ...viewing.order, billNumber } }));
    } catch (e) {
      setError(e.message);
      closeBill();
      return;
    } finally {
      setBusy(false);
    }

    // Ask only after the print dialog has closed
    window.addEventListener("afterprint", () => setAsking(true), { once: true });
    window.print();
  };

  const complete = async () => {
    await run(`/${viewing.id}/complete`, "POST", { version: viewing.order.version });
    closeBill();
  };

  const cancelOrder = (table) => {
    if (window.confirm(`Cancel the order for ${table.name}? It will not be counted as a sale.`)) {
      run(`/${table.id}/order`, "DELETE");
    }
  };

  const removeTable = (table) => {
    if (window.confirm(`Remove ${table.name}?`)) run(`/${table.id}`, "DELETE");
  };

  // The normal menu, in "table order" mode
  if (ordering) {
    return (
      <MenuHome
        table={ordering}
        onBack={() => {
          setOrdering(null);
          load();
        }}
        onSave={async (items) => {
          // Errors are shown inside the menu's cart panel
          await call(`/${ordering.id}/order`, "PUT", {
            items,
            version: ordering.order?.version || 0,
          });
          setOrdering(null);
          await load();
        }}
      />
    );
  }

  const occupied = tables.filter((t) => t.order).length;

  // e.g. "3 items" for an occupied table
  const itemCount = (order) => order.items.reduce((sum, l) => sum + l.quantity, 0);

  // Time the order was first saved
  const since = (order) =>
    order.createdAt?._seconds
      ? new Date(order.createdAt._seconds * 1000).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
      : "";

  return (
    <div className="dashboard-page tables-page">
      <div className="dashboard-header">
        <div>
          <h1>Tables</h1>
          <p>
            {tables.length - occupied} free, {occupied} occupied
          </p>
        </div>
        <button className="dashboard-refresh" onClick={load}>↻ Refresh</button>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      {/* Left aligned, same width as the menu search bar */}
      <form className="table-add" onSubmit={addTable}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New table name, e.g. Table 3"
          maxLength={30}
          aria-label="New table name"
          required
        />
        <button disabled={busy}>Add table</button>
      </form>

      {loading ? (
        <p className="dashboard-loading">Loading tables...</p>
      ) : tables.length === 0 ? (
        <p className="dashboard-empty">No tables yet. Add your first table.</p>
      ) : (
        <div className="table-grid">
          {tables.map((table) => {
            const { order } = table;
            return (
              <div key={table.id} className={`table-card ${order ? "table-card--busy" : ""}`}>
                <div className="table-head">
                  <h2>{table.name}</h2>
                  <span className="table-status">{order ? "Occupied" : "Free"}</span>
                </div>

                {order ? (
                  <>
                    <div className="table-body">
                      <strong className="table-total">₹{order.total.toFixed(2)}</strong>
                      <span>
                        {itemCount(order)} {itemCount(order) === 1 ? "item" : "items"}
                        {since(order) && `, since ${since(order)}`}
                      </span>
                    </div>
                    <div className="table-actions">
                      <button className="table-btn" disabled={busy} onClick={() => setOrdering(table)}>Edit</button>
                      <button className="table-btn table-btn--solid" disabled={busy} onClick={() => setViewing(table)}>View bill</button>
                    </div>
                    <button className="table-link" disabled={busy} onClick={() => cancelOrder(table)}>Cancel order</button>
                  </>
                ) : (
                  <>
                    {/* Only a free table can start a new order */}
                    <button className="table-take" disabled={busy} onClick={() => setOrdering(table)}>
                      + Take order
                    </button>
                    <button className="table-link" disabled={busy} onClick={() => removeTable(table)}>Remove table</button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewing && createPortal(
        <div className="receipt-modal-overlay">
          <div className="receipt-modal">
            <div className="receipt-modal-header">
              <h2>{viewing.name} bill</h2>
              <button onClick={closeBill} aria-label="Close">×</button>
            </div>

            <div className="receipt-preview">
              <Receipt bill={{
                ...viewing.order,
                billNumber: viewing.order.billNumber || "Given at print",
                tableName: viewing.name,
              }} />
            </div>

            {asking ? (
              <>
                <p className="table-question">Is {viewing.name} completed and empty now?</p>
                <div className="receipt-modal-actions">
                  <button onClick={complete} disabled={busy}>{busy ? "Saving..." : "Yes"}</button>
                  <button className="secondary" onClick={closeBill} disabled={busy}>No</button>
                </div>
              </>
            ) : (
              <div className="receipt-modal-actions">
                <button onClick={printBill} disabled={busy}>Print Bill</button>
                <button className="secondary" onClick={closeBill}>Close</button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}