import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { auth } from "../firebase";
import { getItems, getCategories, createBill } from "../services/api";
import Receipt from "../components/Receipt"; // adjust this path if Receipt.jsx lives elsewhere
import '../pages/MenuHome.css'

const ICONS = {
  restaurant: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M5.5 2.5v6.2a1.8 1.8 0 001.8 1.8v7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 2.5v4.4M7.3 2.5v4.4" strokeLinecap="round" />
      <path d="M14 2.5c-1.3 0-2.2 1.5-2.2 4.1 0 1.9.7 3.1 1.7 3.5v7.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  momos: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3 10.5c0-3 3.1-5.3 7-5.3s7 2.3 7 5.3-3.1 4.8-7 4.8-7-1.8-7-4.8z" />
      <path d="M6.6 6.4c.6.9 1 1.9 1 2.9M10 5.4c.3 1 .4 2 .3 3M13.4 6.4c-.6.9-1 1.9-1 2.9" strokeLinecap="round" />
    </svg>
  ),
  coffee: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M4.5 8h9l-.9 6.4a1.6 1.6 0 01-1.6 1.4H7a1.6 1.6 0 01-1.6-1.4L4.5 8z" />
      <path d="M13.5 9h1.3a2 2 0 010 4h-1.7" />
      <path d="M7 5.2c.5.5.5 1 0 1.5M9.6 5.2c.5.5.5 1 0 1.5" strokeLinecap="round" />
    </svg>
  ),
  glass: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M4 4.5h12l-5.2 6v4.8M10 15.3H7.2M10 15.3h2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.6 6.3h8.8" strokeLinecap="round" />
    </svg>
  ),
  milkshake: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M6.6 3.6h6.8l-.7 11.4a1.6 1.6 0 01-1.6 1.5H8.9a1.6 1.6 0 01-1.6-1.5L6.6 3.6z" />
      <path d="M6.4 6.4h7.2M12.5 3.6l1.6-1.8" strokeLinecap="round" />
    </svg>
  ),
  wrap: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M4 6.2l7.6-2.6a2 2 0 012.6 1.9v9a2 2 0 01-2.6 1.9L4 13.8" />
      <path d="M4 6.2v7.6M7 7.6v5" strokeLinecap="round" />
    </svg>
  ),
  dessert: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3.2 9.5L10 4l6.8 5.5-3 6.5H6.2l-3-6.5z" strokeLinejoin="round" />
      <path d="M6.6 9.5h6.8" strokeLinecap="round" />
    </svg>
  ),
}

function isVeg(name) {
  const n = name.toLowerCase()
  return !(n.includes('chicken') || n.includes('mutton') || n.includes('egg') || n.includes('fish'))
}

function VegMark({ veg }) {
  return (
    <span className={`veg-mark ${veg ? 'veg-mark--veg' : 'veg-mark--nonveg'}`} title={veg ? 'Veg' : 'Non-veg'}>
      <span className="veg-mark-dot" />
    </span>
  )
}

// One menu card. memo() means only the card whose quantity changed re-renders
// (not the whole menu) when you add items or type in the search box.
const MenuCard = memo(function MenuCard({ item, qty, onChange }) {
  const veg = isVeg(item.name)

  return (
    <div className={`mh-card ${!item.available ? 'mh-card--unavailable' : ''}`}>
      <VegMark veg={veg} />

      <div className="mh-card-body">
        <span className="mh-card-name">{item.name}</span>
        {!item.available && <span className="mh-card-oos">Out of Stock</span>}
        {item.quantity && <span className="mh-card-qty">{item.quantity}</span>}

        <div className="mh-card-footer">
          <span className="mh-card-price">₹{item.price}</span>

          {item.available ? (
            qty === 0 ? (
              <button className="mh-add-btn" onClick={() => onChange(item.id, 1)}>
                Add
              </button>
            ) : (
              <div className="mh-stepper">
                <button aria-label="Decrease quantity" onClick={() => onChange(item.id, -1)}>
                  &minus;
                </button>
                <span>{qty}</span>
                <button aria-label="Increase quantity" onClick={() => onChange(item.id, 1)}>
                  +
                </button>
              </div>
            )
          ) : (
            <button className="mh-add-btn" disabled>
              Add
            </button>
          )}
        </div>
      </div>
    </div>
  )
})

// With a `table` prop this screen takes/edits that table's order (Save)
// instead of printing a counter bill.
export default function MenuHome({ table, onSave, onBack }) {
  // Editing starts with the saved order already in the cart
  const [cart, setCart] = useState(() =>
    Object.fromEntries((table?.order?.items || []).map((l) => [l.itemId, l.quantity]))
  )
  // Save/print errors show in the cart panel, without replacing the whole menu
  const [actionError, setActionError] = useState("")
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [printing, setPrinting] = useState(false);
  const [bill, setBill] = useState(null); // holds the bill returned by the backend, drives the print-only Receipt below

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const flatItems = useMemo(
    () =>
      categories.flatMap((cat) =>
        cat.items.map((item) => ({
          ...item,
          categoryId: cat.id,
          categoryIcon: cat.icon || "restaurant",
        }))
      ),
    [categories]
  );

  // Search index: built once per menu load, so every keystroke is just a
  // fast lookup (no re-processing of the items).
  const searchIndex = useMemo(
    () =>
      categories.flatMap((cat) =>
        cat.items.map((item) => ({
          id: item.id,
          text: `${item.name} ${cat.name} ${item.price}`.toLowerCase(),
        }))
      ),
    [categories]
  )

  // Matching item ids, updated instantly on every keystroke.
  // All typed words must match (any order), e.g. "veg burg".
  const matchedIds = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length === 0) return null
    return new Set(
      searchIndex
        .filter((entry) => words.every((w) => entry.text.includes(w)))
        .map((entry) => entry.id)
    )
  }, [searchIndex, query])

  const visibleCategories = useMemo(
    () =>
      categories
        .map((cat) => ({
          ...cat,
          items: matchedIds ? cat.items.filter((item) => matchedIds.has(item.id)) : cat.items,
        }))
        .filter((cat) => cat.items.length > 0),
    [categories, matchedIds]
  )

  // Saved lines keep their ordered price, and stay listed even if the
  // item has since been deleted from the menu
  const cartSource = useMemo(() => {
    const saved = new Map((table?.order?.items || []).map((l) => [l.itemId, l]))
    const list = flatItems.map((item) =>
      saved.has(item.id) ? { ...item, price: saved.get(item.id).price } : item
    )
    const known = new Set(flatItems.map((item) => item.id))
    saved.forEach((l, id) => {
      if (!known.has(id)) list.push({ id, name: l.name, price: l.price, categoryIcon: "restaurant" })
    })
    return list
  }, [flatItems, table])

  const cartItems = useMemo(() => cartSource.filter((item) => cart[item.id] > 0), [cartSource, cart])

  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0)
  const cartTotal = cartSource.reduce((sum, item) => sum + (cart[item.id] || 0) * item.price, 0)

  // Keep the last non-empty cart so the panel doesn't go blank while it slides closed
  const liveCart = { cartItems, cart, cartCount, cartTotal }
  const lastCartRef = useRef(liveCart)
  if (cartCount > 0) lastCartRef.current = liveCart
  const view = cartCount > 0 ? liveCart : lastCartRef.current

  // Stable function identity so memoized cards don't re-render needlessly.
  // Quantity is capped at 99 (the server enforces the same limit).
  const updateQty = useCallback((id, delta) => {
    setCart((prev) => {
      const next = { ...prev }
      const current = next[id] || 0
      const updated = Math.min(99, Math.max(0, current + delta))
      if (updated === 0) {
        delete next[id]
      } else {
        next[id] = updated
      }
      return next
    })
  }, [])

  const removeItem = (id) => {
    setCart((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  useEffect(() => {
    loadMenu();
  }, []);

  // Trigger browser printing automatically once a bill is generated
  useEffect(() => {
    if (!bill) return;

    // Print as soon as the receipt has been painted (2 frames, ~30ms)
    // instead of waiting a fixed 300ms.
    let frame2;
    const frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => window.print());
    });

    // FIX: clear the bill once the print dialog closes, so the Receipt
    // node doesn't sit in the DOM indefinitely after printing finishes
    // (avoids stale a11y/tab-order artifacts and stale data if this ever
    // re-renders before the next sale completes).
    const handleAfterPrint = () => setBill(null);
    window.addEventListener("afterprint", handleAfterPrint);

    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [bill]);

  const loadMenu = async () => {
    try {
      setLoading(true);
      setError("");

      const user = auth.currentUser;

      if (!user) {
        throw new Error("You are not logged in");
      }

      const token = await user.getIdToken();

      const [categoryData, itemData] = await Promise.all([
        getCategories(token),
        getItems(token),
      ]);

      const fetchedCategories = categoryData.categories || [];
      const fetchedItems = itemData.items || [];

      setItems(fetchedItems);

      // Attach products to their categories
      const groupedCategories = fetchedCategories.map((category) => ({
        ...category,
        items: fetchedItems.filter(
          (item) => item.categoryId === category.id
        ),
      }));

      setCategories(groupedCategories);

    } catch (error) {
      console.error("Load menu error:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Sends the cart to the backend (createBill), which persists the bill
  // and returns the authoritative record (sequential bill number, timestamp,
  // etc). Setting `bill` from that response is what feeds the Receipt
  // component and triggers the auto-print effect above.
  const handlePrintBill = async () => {
    if (cartItems.length === 0) {
      return;
    }

    try {
      setPrinting(true);
      setActionError("");

      const user = auth.currentUser;

      if (!user) {
        throw new Error("You are not logged in.");
      }

      // Get fresh Firebase token
      const token = await user.getIdToken();

      // Prepare cart items for backend
      const saleItems = cartItems.map((item) => ({
        itemId: item.id,
        name: item.name,
        price: Number(item.price),
        quantity: cart[item.id],
      }));

      // Create bill in Firebase
      const response = await createBill(
        {
          items: saleItems,
          total: cartTotal,
        },
        token
      );


      // FIX: guard against a slightly different response shape
      // (some endpoints return the bill at the top level instead of
      // nested under `bill`) so a print never silently fails.
      const billData = response.bill || response;

      // Store generated bill (triggers auto-print via useEffect above,
      // so we don't also call window.print() here — that would double-print)
      setBill(billData);

      // Clear cart
      setCart({});

    } catch (error) {
      console.error("Print bill error:", error);
      setActionError(error.message || "Failed to create bill");
    } finally {
      setPrinting(false);
    }
  };

  // Table mode: save the order to the table (no bill is printed yet)
  const handleSaveOrder = async () => {
    try {
      setPrinting(true)
      setActionError("")
      await onSave(cartItems.map((item) => ({ itemId: item.id, quantity: cart[item.id] })))
    } catch (error) {
      setActionError(error.message)
      setPrinting(false)
    }
  }

  if (loading) {
    return (
      <div className="mh-page">
        <div className="mh-loading">
          Loading menu...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mh-page">
        <div className="mh-error">
          <h2>Unable to load menu</h2>
          <p>{error}</p>

          <button onClick={loadMenu}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mh-page">
      <div className="mh-body">
      <div className="mh-content">
      <div className="mh-page-head" style={{ display: "block", textAlign: "left" }}>
        {table && (
          <button className="mh-cart-clear" onClick={onBack}>&larr; Back to tables</button>
        )}
        <h1 style={{ textAlign: "left" }}>{table ? `Order for ${table.name}` : "Menu Items"}</h1>

        <div
          className="mh-search"
          style={{ width: "100%", maxWidth: "720px", margin: "1.1rem auto 0 0" }}
        >
          <svg className="mh-search-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.2 13.2L17 17" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            className="mh-search-input"
            placeholder="Search items or categories..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search menu"
          />
          {query && (
            <button className="mh-search-clear" aria-label="Clear search" onClick={() => setQuery("")}>
              &times;
            </button>
          )}
        </div>
      </div>

      <main className={`mh-main ${cartCount > 0 ? 'mh-main--with-cart' : ''}`}>
        {matchedIds && visibleCategories.length === 0 && (
          <p className="mh-no-results">No items found for &ldquo;{query}&rdquo;</p>
        )}

        {visibleCategories.map((cat) => (
          <section key={cat.id} className="mh-section">
            <div className="mh-section-head">
              <span className="mh-section-icon">{ICONS[cat.icon] || ICONS.restaurant}</span>
              <h2>{cat.name}</h2>
              <span className="mh-section-count">{cat.items.length} items</span>
            </div>

            <div className="mh-grid">
              {cat.items.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  qty={cart[item.id] || 0}
                  onChange={updateQty}
                />
              ))}
            </div>
          </section>
        ))}
      </main>

      </div>

      {/* Cart panel: opens automatically on the right as soon as an item is added */}
      <div className={`mh-cart-wrap ${cartCount > 0 ? 'mh-cart-wrap--open' : ''}`} aria-hidden={cartCount === 0}>
        <aside className="mh-cart-panel">
          <div className="mh-cart-drawer-head">
            <h2>Your Cart <span className="mh-cart-count">({view.cartCount})</span></h2>
            <button className="mh-cart-clear" onClick={() => setCart({})}>
              Clear
            </button>
          </div>

          <div className="mh-cart-items">
            {view.cartItems.map((item) => {
              const qty = view.cart[item.id]
              return (
                <div key={item.id} className="mh-cart-row">
                  <button
                    className="mh-cart-row-remove"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeItem(item.id)}
                  >
                    &times;
                  </button>

                  <div className="mh-cart-row-top">
                    <div className="mh-cart-row-icon">{ICONS[item.categoryIcon]}</div>
                    <div className="mh-cart-row-info">
                      <span className="mh-cart-row-name">{item.name}</span>
                      <span className="mh-cart-row-price">₹{item.price} each</span>
                    </div>
                  </div>

                  <div className="mh-cart-row-bottom">
                    <div className="mh-stepper mh-stepper--drawer">
                      <button aria-label="Decrease quantity" onClick={() => updateQty(item.id, -1)}>
                        &minus;
                      </button>
                      <span className="mh-qty-value">{qty}</span>
                      <button aria-label="Increase quantity" onClick={() => updateQty(item.id, 1)}>
                        +
                      </button>
                    </div>

                    <span className="mh-cart-row-total">₹{item.price * qty}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mh-cart-drawer-foot">
            <div className="mh-cart-drawer-total-row">
              <span>Total</span>
              <span className="mh-cart-drawer-total">₹{view.cartTotal}</span>
            </div>
            {actionError && <p role="alert">{actionError}</p>}
            <button
              className="mh-print-btn"
              onClick={table ? handleSaveOrder : handlePrintBill}
              disabled={printing}
            >
              {table ? (printing ? "Saving..." : "Save Order") : printing ? "Preparing Bill..." : "Print Bill"}
            </button>
          </div>
        </aside>
      </div>
      </div>

      {/* PRINT ONLY: renders once `bill` is set by handlePrintBill, then
          auto-prints via the useEffect above and clears itself on afterprint */}
      <div className="print-container">
        <Receipt bill={bill} />
      </div>
    </div>
  )
}