import "./Receipt.css";

// Printable "items sold" summary. It reuses the receipt classes, so it
// prints on the same 80mm paper as a customer bill.
function ItemsReport({ items, period, billCount, totalQuantity, totalSales }) {
  return (
    <div className="print-receipt">
      <div className="receipt items-report">
        <div className="receipt-header">
          <h1>LAASA CAFE</h1>
          <p>Items Sold Report</p>
          <p>{period}</p>
        </div>

        <div className="receipt-line" />

        <div className="receipt-items">
          <div className="receipt-item receipt-item-header">
            <span>S.No</span>
            <span>Item</span>
            <span>Qty</span>
            <span>Amount</span>
          </div>

          {items.map((item, index) => (
            <div className="receipt-item" key={item.id}>
              <span>{index + 1}</span>
              <span>{item.name}</span>
              <span>{item.quantity}</span>
              <span>₹{item.sales.toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="receipt-line" />

        <div className="receipt-info">
          <div>
            <span>Total bills:</span>
            <strong>{billCount}</strong>
          </div>
          <div>
            <span>Total items sold:</span>
            <strong>{totalQuantity}</strong>
          </div>
        </div>

        <div className="receipt-line" />

        <div className="receipt-total">
          <span>TOTAL SALES</span>
          <strong>₹{totalSales.toFixed(2)}</strong>
        </div>

        <div className="receipt-footer">
          <p>Printed: {new Date().toLocaleString("en-IN")}</p>
        </div>
      </div>
    </div>
  );
}

export default ItemsReport;