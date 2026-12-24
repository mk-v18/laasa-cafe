import "./Receipt.css";

function Receipt({ bill }) {
  if (!bill) return null;

  const date = bill.createdAt?._seconds
    ? new Date(bill.createdAt._seconds * 1000)
    : new Date();

  return (
    <div className="print-receipt">
      <div className="receipt">
        <div className="receipt-header">
          <h1>LAASA CAFE</h1>
          <p>Cheeryal, Hyderabad</p>
          <p>Food & Beverages</p>
        </div>

        <div className="receipt-info">
          <div>
            <span>Bill No:</span>
            <strong>{bill.billNumber}</strong>
          </div>

          {/* Shown only for table orders */}
          {bill.tableName && (
            <div>
              <span>Table:</span>
              <strong>{bill.tableName}</strong>
            </div>
          )}

          <div>
            <span>Date:</span>
            <span>{date.toLocaleDateString("en-IN")}</span>
          </div>

          <div>
            <span>Time:</span>
            <span>
              {date.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>

        <div className="receipt-line" />

        <div className="receipt-items">
          <div className="receipt-item receipt-item-header">
            <span>S.No</span>
            <span>Item</span>
            <span>Qty</span>
            <span>Amount</span>
          </div>

          {bill.items.map((item, index) => (
            <div className="receipt-item" key={`${item.itemId}-${index}`}>
              <span>{index + 1}</span>
              <span>{item.name}</span>
              <span>{item.quantity}</span>
              <span>₹{Number(item.total).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="receipt-line" />

        <div className="receipt-total">
          <span>TOTAL</span>
          <strong>₹{Number(bill.total).toFixed(2)}</strong>
        </div>

        <div className="receipt-line" />

        <div className="receipt-footer">
          <p>Thank you for visiting!</p>
          <p>Please visit again.</p>
        </div>
      </div>
    </div>
  );
}

export default Receipt;