import { useState, useEffect } from "react";
import api from "../../config/axios";
import { AdminLayout } from "./AdminDashboard";
import toast from "react-hot-toast";

const STATUSES = [
  "PLACED", "CONFIRMED", "PREPARING",
  "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"
];

const STATUS_CONFIG = {
  PLACED:           { color: "#3b82f6", bg: "#eff6ff", icon: "🧾" },
  CONFIRMED:        { color: "#8b5cf6", bg: "#f5f3ff", icon: "✅" },
  PREPARING:        { color: "#f97316", bg: "#fff7ed", icon: "👨‍🍳" },
  OUT_FOR_DELIVERY: { color: "#f59e0b", bg: "#fffbeb", icon: "🛵" },
  DELIVERED:        { color: "#1a9e3f", bg: "#e6f7ec", icon: "✓"  },
  CANCELLED:        { color: "#ef4444", bg: "#fef2f2", icon: "✗"  },
};

// ── Next logical status for quick-accept button ──
const NEXT_STATUS = {
  PLACED:           "CONFIRMED",
  CONFIRMED:        "PREPARING",
  PREPARING:        "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

export default function AdminOrders() {
  const [orders,     setOrders]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState("ALL");
  const [expandedId, setExpandedId] = useState(null);
  const [updating,   setUpdating]   = useState(null);
  const [search,     setSearch]     = useState("");

  useEffect(() => { fetchOrders(); }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res  = await api.get("/orders");
      const data = res.data?.data || res.data?.content || res.data || [];
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Failed to load orders.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fixed: status sent as query param, not body
  const handleStatusUpdate = async (orderId, newStatus) => {
    setUpdating(orderId);
    try {
      await api.put(`/orders/${orderId}/status?status=${newStatus}`);
      // ✅ Update locally — no need to refetch entire list
      setOrders((prev) =>
        prev.map((o) => o.id === orderId ? { ...o, status: newStatus } : o)
      );
      toast.success(`Order #${orderId} → ${newStatus.replace(/_/g, " ")}`);
    } catch {
      toast.error("Failed to update status. Try again.");
    } finally {
      setUpdating(null);
    }
  };

  const filtered = orders.filter((o) => {
    const matchesFilter = filter === "ALL" || o.status?.toUpperCase() === filter;
    const matchesSearch = !search ||
      String(o.id).includes(search) ||
      o.deliveryName?.toLowerCase().includes(search.toLowerCase()) ||
      o.deliveryPhone?.includes(search);
    return matchesFilter && matchesSearch;
  });

  return (
    <AdminLayout active="Orders">
      <style>{`
        .ka-orders-toolbar {
          display:flex; gap:12px; margin-bottom:16px;
          flex-wrap:wrap; align-items:center;
        }
        .ka-search-input {
          flex:1; min-width:200px; padding:10px 14px;
          border:1.5px solid #e2e8f0; border-radius:10px;
          font-family:'DM Sans',sans-serif; font-size:14px;
          outline:none; transition:border-color .2s;
        }
        .ka-search-input:focus { border-color:#4f46e5; }
        .ka-refresh-btn {
          padding:10px 16px; border-radius:10px;
          border:1.5px solid #e2e8f0; background:#fff;
          font-family:'DM Sans',sans-serif; font-size:13px;
          font-weight:600; color:#475569; cursor:pointer;
          transition:all .15s; white-space:nowrap;
        }
        .ka-refresh-btn:hover { border-color:#4f46e5; color:#4f46e5; }

        .ka-filter-chips {
          display:flex; gap:8px; overflow-x:auto;
          scrollbar-width:none; margin-bottom:20px; padding-bottom:2px;
        }
        .ka-filter-chips::-webkit-scrollbar { display:none; }
        .ka-fchip {
          flex-shrink:0; padding:6px 14px; border-radius:20px;
          border:1.5px solid #e2e8f0; background:#fff;
          font-family:'DM Sans',sans-serif; font-size:12px;
          font-weight:600; color:#64748b; cursor:pointer;
          transition:all .2s; white-space:nowrap;
        }
        .ka-fchip:hover  { border-color:#4f46e5; color:#4f46e5; }
        .ka-fchip.active { background:#4f46e5; color:#fff; border-color:#4f46e5; }

        /* Order card */
        .ka-order-card {
          background:#fff; border-radius:16px;
          border:1.5px solid #e2e8f0;
          margin-bottom:12px; overflow:hidden;
          transition:box-shadow .2s;
        }
        .ka-order-card:hover { box-shadow:0 4px 16px rgba(0,0,0,0.06); }
        .ka-order-card.new-order { border-color:#4f46e5; box-shadow:0 0 0 3px rgba(79,70,229,0.08); }

        .ka-order-head {
          padding:14px 18px; display:flex; align-items:center;
          justify-content:space-between; gap:12px;
          cursor:pointer; flex-wrap:wrap;
        }
        .ka-order-head-left  { display:flex; flex-direction:column; gap:3px; }
        .ka-order-head-right { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }

        .ka-order-id   { font-size:14px; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:6px; }
        .ka-order-meta { font-size:12px; color:#64748b; }
        .ka-order-total { font-size:15px; font-weight:800; color:#0f172a; }

        .ka-status-badge {
          display:inline-flex; align-items:center; gap:5px;
          padding:4px 12px; border-radius:20px;
          font-size:11px; font-weight:700;
        }

        /* ✅ Quick Accept button */
        .ka-accept-btn {
          padding:7px 14px; border-radius:9px; border:none;
          background:#4f46e5; color:#fff;
          font-family:'DM Sans',sans-serif; font-size:12px;
          font-weight:700; cursor:pointer; transition:background .15s;
          white-space:nowrap;
        }
        .ka-accept-btn:hover    { background:#4338ca; }
        .ka-accept-btn:disabled { background:#94a3b8; cursor:not-allowed; }
        .ka-accept-btn.green    { background:#1a9e3f; }
        .ka-accept-btn.green:hover { background:#127a30; }

        /* Status dropdown */
        .ka-status-select {
          padding:7px 10px; border:1.5px solid #e2e8f0;
          border-radius:9px; font-family:'DM Sans',sans-serif;
          font-size:12px; font-weight:600; color:#0f172a;
          background:#f8fafc; outline:none; cursor:pointer;
          transition:border-color .2s;
        }
        .ka-status-select:focus    { border-color:#4f46e5; }
        .ka-status-select:disabled { opacity:0.5; cursor:not-allowed; }

        .ka-chevron { font-size:12px; color:#94a3b8; transition:transform .25s; }
        .ka-chevron.open { transform:rotate(180deg); }

        /* Expanded body */
        .ka-order-body {
          padding:0 18px 18px; border-top:1px solid #f1f5f9;
          animation:ka-expand .2s ease;
        }
        @keyframes ka-expand { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }

        .ka-order-item { display:flex; align-items:center; gap:12px; padding:11px 0; border-bottom:1px solid #f7f8fa; }
        .ka-order-item:last-of-type { border-bottom:none; }
        .ka-item-img { width:46px; height:46px; border-radius:9px; background:#f1f5f9; display:flex; align-items:center; justify-content:center; font-size:22px; overflow:hidden; flex-shrink:0; }
        .ka-item-img img { width:100%; height:100%; object-fit:cover; }
        .ka-item-info { flex:1; min-width:0; }
        .ka-item-name { font-size:13px; font-weight:600; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .ka-item-qty  { font-size:12px; color:#64748b; }
        .ka-item-price { font-size:13px; font-weight:700; color:#0f172a; }

        /* ✅ Order summary — shows subtotal + delivery */
        .ka-order-summary-box {
          background:#f8fafc; border-radius:12px;
          padding:12px 14px; margin-top:12px;
        }
        .ka-summary-row { display:flex; justify-content:space-between; font-size:13px; color:#64748b; margin-bottom:6px; }
        .ka-summary-row:last-child { margin-bottom:0; }
        .ka-summary-row.total { font-size:14px; font-weight:800; color:#0f172a; padding-top:8px; border-top:1px solid #e2e8f0; margin-top:8px; }

        /* Address */
        .ka-order-address {
          margin-top:10px; padding:12px 14px;
          background:#f8fafc; border-radius:12px;
          font-size:13px; color:#64748b; line-height:1.6;
        }
        .ka-order-address strong { color:#0f172a; font-weight:700; display:block; margin-bottom:4px; }

        /* Payment chip */
        .ka-payment-chip {
          display:inline-flex; align-items:center; gap:5px;
          background:#f1f5f9; border-radius:8px;
          padding:4px 10px; font-size:12px; font-weight:600;
          color:#475569; margin-top:10px;
        }

        /* Empty */
        .ka-empty { text-align:center; padding:80px 24px; background:#fff; border-radius:16px; border:1.5px solid #e2e8f0; }
        .ka-empty-icon { font-size:56px; margin-bottom:14px; }
        .ka-empty h3 { font-family:'Syne',sans-serif; font-size:18px; font-weight:800; color:#0f172a; margin:0 0 6px; }
        .ka-empty p  { font-size:14px; color:#64748b; margin:0; }

        .ka-skeleton { background:linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%); background-size:200% 100%; animation:ka-shimmer 1.4s infinite; border-radius:16px; margin-bottom:12px; }
        @keyframes ka-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

        .ka-updating-spinner { width:14px; height:14px; border:2px solid #e2e8f0; border-top-color:#4f46e5; border-radius:50%; animation:ka-spin .7s linear infinite; display:inline-block; }
        @keyframes ka-spin { to{transform:rotate(360deg)} }
      `}</style>

      {/* Toolbar */}
      <div className="ka-orders-toolbar">
        <input
          className="ka-search-input"
          placeholder="🔍 Search by order ID or customer name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="ka-refresh-btn" onClick={fetchOrders}>
          🔄 Refresh
        </button>
      </div>

      {/* Filter chips */}
      <div className="ka-filter-chips">
        <button
          className={`ka-fchip ${filter === "ALL" ? "active" : ""}`}
          onClick={() => setFilter("ALL")}
        >
          All ({orders.length})
        </button>
        {STATUSES.map((s) => {
          const cfg   = STATUS_CONFIG[s];
          const count = orders.filter((o) => o.status?.toUpperCase() === s).length;
          return (
            <button
              key={s}
              className={`ka-fchip ${filter === s ? "active" : ""}`}
              onClick={() => setFilter(s)}
            >
              {cfg.icon} {s.replace(/_/g, " ")} ({count})
            </button>
          );
        })}
      </div>

      {/* Orders */}
      {loading ? (
        Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="ka-skeleton" style={{ height: 80 }} />
        ))
      ) : filtered.length === 0 ? (
        <div className="ka-empty">
          <div className="ka-empty-icon">📭</div>
          <h3>No orders found</h3>
          <p>{filter === "ALL" ? "No orders placed yet." : `No ${filter.replace(/_/g, " ")} orders.`}</p>
        </div>
      ) : (
        filtered.map((order) => {
          const status    = order.status?.toUpperCase() || "PLACED";
          const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG.PLACED;
          const isOpen    = expandedId === order.id;
          const items     = order.items || order.orderItems || [];
          const nextStatus = NEXT_STATUS[status]; // what button shows

          // ✅ Correct backend field names
          const total      = order.totalAmount || order.total || 0;
          const dateStr    = order.orderDate   || order.createdAt;
          const deliveryFee = total >= 199 ? 0 : 30;

          // ✅ New order highlight — placed in last 30 mins
          const isNew = dateStr &&
            (Date.now() - new Date(dateStr).getTime()) < 30 * 60 * 1000;

          return (
            <div
              key={order.id}
              className={`ka-order-card ${isNew && status === "PLACED" ? "new-order" : ""}`}
            >
              <div
                className="ka-order-head"
                onClick={() => setExpandedId(isOpen ? null : order.id)}
              >
                {/* Left */}
                <div className="ka-order-head-left">
                  <div className="ka-order-id">
                    🧾 Order #{order.id}
                    {isNew && status === "PLACED" && (
                      <span style={{ fontSize:10, fontWeight:800, background:"#4f46e5", color:"#fff", padding:"2px 8px", borderRadius:20 }}>
                        NEW
                      </span>
                    )}
                  </div>
                  <div className="ka-order-meta">
                    {dateStr
                      ? new Date(dateStr).toLocaleDateString("en-IN", {
                          day:"numeric", month:"short", year:"numeric",
                          hour:"2-digit", minute:"2-digit",
                        })
                      : "—"
                    }
                    {order.deliveryName && ` · 👤 ${order.deliveryName}`}
                    {order.deliveryPhone && ` · 📞 ${order.deliveryPhone}`}
                  </div>
                </div>

                {/* Right — stop propagation so clicks don't toggle expand */}
                <div
                  className="ka-order-head-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Status badge */}
                  <span
                    className="ka-status-badge"
                    style={{ background: statusCfg.bg, color: statusCfg.color }}
                  >
                    {statusCfg.icon} {status.replace(/_/g, " ")}
                  </span>

                  {/* ✅ Quick accept button — moves to next status in one click */}
                  {nextStatus && (
                    <button
                      className={`ka-accept-btn ${nextStatus === "DELIVERED" ? "green" : ""}`}
                      disabled={updating === order.id}
                      onClick={() => handleStatusUpdate(order.id, nextStatus)}
                    >
                      {updating === order.id
                        ? <span className="ka-updating-spinner" />
                        : `→ ${nextStatus.replace(/_/g, " ")}`
                      }
                    </button>
                  )}

                  {/* Full status dropdown for any manual override */}
                  <select
                    className="ka-status-select"
                    value={status}
                    disabled={updating === order.id}
                    onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                    ))}
                  </select>

                  <div className="ka-order-total">₹{total.toFixed(2)}</div>
                  <div className={`ka-chevron ${isOpen ? "open" : ""}`}>▾</div>
                </div>
              </div>

              {/* Expanded body */}
              {isOpen && (
                <div className="ka-order-body">

                  {/* Items */}
                  {items.length === 0 ? (
                    <div style={{ padding:"16px 0", color:"#94a3b8", fontSize:13 }}>
                      No item details available
                    </div>
                  ) : items.map((item, i) => (
                    <div className="ka-order-item" key={i}>
                      <div className="ka-item-img">
                        {item.imageUrl || item.img
                          ? <img src={item.imageUrl || item.img} alt={item.name} />
                          : "🛍️"
                        }
                      </div>
                      <div className="ka-item-info">
                        <div className="ka-item-name">{item.name}</div>
                        <div className="ka-item-qty">Qty: {item.quantity}</div>
                      </div>
                      <div className="ka-item-price">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}

                  {/* ✅ Summary with delivery fee */}
                  <div className="ka-order-summary-box">
                    <div className="ka-summary-row">
                      <span>Subtotal ({items.length} items)</span>
                      <span>₹{total.toFixed(2)}</span>
                    </div>
                    <div className="ka-summary-row">
                      <span>Delivery fee</span>
                      <span style={{ color: deliveryFee === 0 ? "#1a9e3f" : "inherit" }}>
                        {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                      </span>
                    </div>
                    <div className="ka-summary-row total">
                      <span>Grand Total</span>
                      <span>₹{(total + deliveryFee).toFixed(2)}</span>
                    </div>
                  </div>

                  {/* ✅ Payment method */}
                  {order.paymentMethod && (
                    <div className="ka-payment-chip">
                      💳 Payment: {order.paymentMethod}
                    </div>
                  )}

                  {/* ✅ Address — reads flat backend fields */}
                  {(order.deliveryName || order.deliveryStreet) && (
                    <div className="ka-order-address">
                      <strong>📍 Delivery Address</strong>
                      {order.deliveryName   && <span>{order.deliveryName}<br /></span>}
                      {order.deliveryPhone  && <span>📞 {order.deliveryPhone}<br /></span>}
                      {order.deliveryStreet && <span>{order.deliveryStreet}, </span>}
                      {order.deliveryCity   && <span>{order.deliveryCity} </span>}
                      {order.deliveryPincode && <span>— {order.deliveryPincode}</span>}
                    </div>
                  )}

                </div>
              )}
            </div>
          );
        })
      )}
    </AdminLayout>
  );
}