import { useEffect, useMemo, useState } from "react";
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

export default function MenuHome() {
  const [cart, setCart] = useState({})
  const [cartOpen, setCartOpen] = useState(false)
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [printing, setPrinting] = useState(false);
  const [bill, setBill] = useState(null); // holds the bill returned by the backend, drives the print-only Receipt below

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const cartItems = useMemo(() => flatItems.filter((item) => cart[item.id] > 0), [flatItems, cart])

  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0)
  const cartTotal = flatItems.reduce((sum, item) => sum + (cart[item.id] || 0) * item.price, 0)

  const updateQty = (id, delta) => {
    setCart((prev) => {
      const next = { ...prev }
      const current = next[id] || 0
      const updated = Math.max(0, current + delta)
      if (updated === 0) {
        delete next[id]
      } else {
        next[id] = updated
      }
      return next
    })
  }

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

    const timer = setTimeout(() => {
      window.print();
    }, 300);

    // FIX: clear the bill once the print dialog closes, so the Receipt
    // node doesn't sit in the DOM indefinitely after printing finishes
    // (avoids stale a11y/tab-order artifacts and stale data if this ever
    // re-renders before the next sale completes).
    const handleAfterPrint = () => setBill(null);
    window.addEventListener("afterprint", handleAfterPrint);

    return () => {
      clearTimeout(timer);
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
      setError("");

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

      console.log("Bill created:", response);

      // FIX: guard against a slightly different response shape
      // (some endpoints return the bill at the top level instead of
      // nested under `bill`) so a print never silently fails.
      const billData = response.bill || response;

      // Store generated bill (triggers auto-print via useEffect above,
      // so we don't also call window.print() here — that would double-print)
      setBill(billData);

      // Close cart
      setCartOpen(false);

      // Clear cart
      setCart({});

    } catch (error) {
      console.error("Print bill error:", error);
      setError(error.message || "Failed to create bill");
    } finally {
      setPrinting(false);
    }
  };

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
      <div className="mh-page-head">
        <h1>Menu Items</h1>
      </div>

      <main className={`mh-main ${cartCount > 0 ? 'mh-main--with-cart' : ''}`}>
        {categories.filter((cat) => cat.items.length > 0).map((cat) => (
          <section key={cat.id} className="mh-section">
            <div className="mh-section-head">
              <span className="mh-section-icon">{ICONS[cat.icon] || ICONS.restaurant}</span>
              <h2>{cat.name}</h2>
              <span className="mh-section-count">{cat.items.length} items</span>
            </div>

            <div className="mh-grid">
              {cat.items.map((item) => {
                const qty = cart[item.id] || 0
                const veg = isVeg(item.name)
                return (
                  <div key={item.id} className={`mh-card ${!item.available ? 'mh-card--unavailable' : ''}`}>
                    <div className={`mh-card-media mh-card-media--${cat.id}`}>
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="mh-product-image"
                        />
                      ) : (
                        <span className="mh-card-media-icon">
                          {ICONS[cat.icon] || ICONS.restaurant}
                        </span>
                      )}
                      <VegMark veg={veg} />
                      {!item.available && <span className="mh-card-oos">Out of Stock</span>}
                    </div>

                    <div className="mh-card-body">
                      <span className="mh-card-name">{item.name}</span>
                      {item.quantity && <span className="mh-card-qty">{item.quantity}</span>}

                      <div className="mh-card-footer">
                        <span className="mh-card-price">₹{item.price}</span>

                        {item.available ? (
                          qty === 0 ? (
                            <button className="mh-add-btn" onClick={() => updateQty(item.id, 1)}>
                              Add
                            </button>
                          ) : (
                            <div className="mh-stepper">
                              <button aria-label="Decrease quantity" onClick={() => updateQty(item.id, -1)}>
                                &minus;
                              </button>
                              <span>{qty}</span>
                              <button aria-label="Increase quantity" onClick={() => updateQty(item.id, 1)}>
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
              })}
            </div>
          </section>
        ))}
      </main>

      {cartCount > 0 && (
        <div className="mh-cart-bar">
          <div className="mh-cart-bar-inner">
            <span className="mh-cart-bar-count">{cartCount} item{cartCount > 1 ? 's' : ''} added</span>
            <span className="mh-cart-bar-total">₹{cartTotal}</span>
            <button className="mh-cart-bar-btn" onClick={() => setCartOpen(true)}>
              View Cart
            </button>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="mh-cart-overlay" onClick={() => setCartOpen(false)}>
          <div className="mh-cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mh-cart-drawer-head">
              <h2>Your Cart</h2>
              <button className="mh-cart-close" aria-label="Close cart" onClick={() => setCartOpen(false)}>
                &times;
              </button>
            </div>

            {cartItems.length === 0 ? (
              <p className="mh-cart-empty">Your cart is empty.</p>
            ) : (
              <>
                <div className="mh-cart-items">
                  {cartItems.map((item) => {
                    const qty = cart[item.id]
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
                    <span className="mh-cart-drawer-total">₹{cartTotal}</span>
                  </div>
                  <button
                    className="mh-print-btn"
                    onClick={handlePrintBill}
                    disabled={printing}
                  >
                    {printing ? "Preparing Bill..." : "Print Bill"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* PRINT ONLY: renders once `bill` is set by handlePrintBill, then
          auto-prints via the useEffect above and clears itself on afterprint */}
      <div className="print-container">
        <Receipt bill={bill} />
      </div>
    </div>
  )
}