import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../config/axios";
import toast from "react-hot-toast";

// ── All possible steps in order ──
const STEPS = [
  { key: "PLACED",            icon: "🧾", label: "Order Placed",      desc: "We've received your order"            },
  { key: "CONFIRMED",         icon: "✅", label: "Confirmed",          desc: "Your order has been confirmed"        },
  { key: "PREPARING",         icon: "👨‍🍳", label: "Preparing",          desc: "Your order is being packed"           },
  { key: "OUT_FOR_DELIVERY",  icon: "🛵", label: "Out for Delivery",   desc: "Your order is on the way"             },
  { key: "DELIVERED",         icon: "🎉", label: "Delivered",          desc: "Order delivered successfully"         },
];

const CANCELLED = { key: "CANCELLED", icon: "✗", label: "Cancelled", desc: "This order was cancelled" };

function getStepIndex(status) {
  const idx = STEPS.findIndex((s) => s.key === status?.toUpperCase());
  return idx === -1 ? 0 : idx;
}

export default function TrackOrder() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const [order,    setOrder]   = useState(null);
  const [loading,  setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api.get(`/orders/${id}`)
      .then((res) => {
        const data = res.data?.data || res.data;
        setOrder(data);
      })
      .catch(() => toast.error("Failed to load order."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div style={{ fontFamily:"'DM Sans',sans-serif", padding:"60px 24px", textAlign:"center", color:"#6b7280" }}>
        <div style={{ fontSize:40, marginBottom:12 }}>⏳</div>
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ fontFamily:"'DM Sans',sans-serif", padding:"60px 24px", textAlign:"center", color:"#6b7280" }}>
        <div style={{ fontSize:40, marginBottom:12 }}>📭</div>
        Order not found.
        <br />
        <button
          onClick={() => navigate("/orders")}
          style={{ marginTop:16, background:"#1a9e3f", color:"#fff", border:"none", padding:"10px 24px", borderRadius:10, fontFamily:"'DM Sans',sans-serif", fontWeight:700, cursor:"pointer" }}
        >
          Back to Orders
        </button>
      </div>
    );
  }

  const isCancelled  = order.status?.toUpperCase() === "CANCELLED";
  const currentStep  = getStepIndex(order.status);
  const steps        = isCancelled ? [...STEPS.slice(0, currentStep + 1), CANCELLED] : STEPS;
  const activeIndex  = isCancelled ? steps.length - 1 : currentStep;
  const total        = order.totalAmount || order.total || 0;
  const deliveryFee  = total >= 199 ? 0 : 30;
  const items        = order.items || order.orderItems || [];
  const hasAddress   = order.deliveryName || order.deliveryStreet;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Syne:wght@700;800&display=swap');
        :root {
          --kb-green: #1a9e3f; --kb-green-dark: #127a30;
          --kb-green-light: #e6f7ec; --kb-gray: #f7f8fa;
          --kb-border: #e5e7eb; --kb-text: #1a1a1a; --kb-muted: #6b7280;
          --kb-red: #ef4444;
        }
        .kb-track-page { font-family:'DM Sans',sans-serif; background:var(--kb-gray); min-height:100vh; padding:28px 16px 80px; }
        .kb-track-wrap { max-width:680px; margin:0 auto; }

        /* Header */
        .kb-track-header { display:flex; align-items:center; gap:14px; margin-bottom:24px; }
        .kb-back-btn { background:none; border:none; font-family:'DM Sans',sans-serif; font-size:13px; font-weight:600; color:var(--kb-muted); cursor:pointer; padding:0; transition:color .15s; }
        .kb-back-btn:hover { color:var(--kb-green); }
        .kb-track-title { font-family:'Syne',sans-serif; font-size:22px; font-weight:800; color:var(--kb-text); }
        .kb-track-id { font-size:13px; color:var(--kb-muted); font-weight:500; }

        /* Card */
        .kb-track-card { background:#fff; border-radius:16px; border:1.5px solid var(--kb-border); margin-bottom:16px; overflow:hidden; }
        .kb-track-card-head { padding:14px 20px; border-bottom:1px solid #f0f0f0; display:flex; align-items:center; gap:10px; }
        .kb-track-card-icon { width:32px; height:32px; border-radius:8px; background:var(--kb-green-light); display:flex; align-items:center; justify-content:center; font-size:16px; flex-shrink:0; }
        .kb-track-card-head h3 { font-size:15px; font-weight:700; color:var(--kb-text); margin:0; }
        .kb-track-card-body { padding:24px 20px; }

        /* ── Timeline ── */
        .kb-timeline { display:flex; flex-direction:column; gap:0; }
        .kb-timeline-step { display:flex; gap:16px; position:relative; }
        .kb-timeline-step:not(:last-child) .kb-tl-line {
          position:absolute; left:19px; top:40px;
          width:2px; height:calc(100% - 8px);
          background:var(--kb-border);
          z-index:0;
        }
        .kb-timeline-step.done:not(:last-child) .kb-tl-line  { background:var(--kb-green); }
        .kb-timeline-step.active:not(:last-child) .kb-tl-line { background:linear-gradient(to bottom, var(--kb-green), var(--kb-border)); }

        .kb-tl-left { display:flex; flex-direction:column; align-items:center; flex-shrink:0; position:relative; z-index:1; }
        .kb-tl-line { } /* positioned absolutely above */

        .kb-tl-dot {
          width:40px; height:40px; border-radius:50%;
          display:flex; align-items:center; justify-content:center;
          font-size:18px; border:2px solid var(--kb-border);
          background:#fff; flex-shrink:0;
          transition:all .3s;
        }
        .kb-timeline-step.done   .kb-tl-dot { border-color:var(--kb-green); background:var(--kb-green); }
        .kb-timeline-step.active .kb-tl-dot { border-color:var(--kb-green); background:var(--kb-green-light); box-shadow:0 0 0 4px rgba(26,158,63,0.15); }
        .kb-timeline-step.cancelled .kb-tl-dot { border-color:var(--kb-red); background:#fef2f2; }

        .kb-tl-right { padding:8px 0 24px 4px; flex:1; }
        .kb-tl-label {
          font-size:14px; font-weight:700; color:var(--kb-muted);
          margin-bottom:2px; transition:color .3s;
        }
        .kb-timeline-step.done   .kb-tl-label { color:var(--kb-green); }
        .kb-timeline-step.active .kb-tl-label { color:var(--kb-text); font-size:15px; }
        .kb-timeline-step.cancelled .kb-tl-label { color:var(--kb-red); }

        .kb-tl-desc { font-size:12px; color:var(--kb-muted); }
        .kb-timeline-step.active .kb-tl-desc { color:var(--kb-muted); }

        /* Active pulse animation */
        .kb-tl-pulse {
          width:40px; height:40px; border-radius:50%;
          position:absolute;
          background:rgba(26,158,63,0.2);
          animation:kb-pulse 1.5s ease-out infinite;
        }
        @keyframes kb-pulse {
          0%   { transform:scale(1);   opacity:0.7; }
          100% { transform:scale(1.8); opacity:0; }
        }

        /* ETA banner */
        .kb-eta-banner {
          display:flex; align-items:center; gap:10px;
          background:var(--kb-green-light); border-radius:12px;
          padding:14px 16px; margin-bottom:16px;
        }
        .kb-eta-icon { font-size:28px; }
        .kb-eta-text strong { display:block; font-size:15px; font-weight:800; color:var(--kb-text); }
        .kb-eta-text span   { font-size:13px; color:var(--kb-muted); }

        /* Order summary */
        .kb-summary-row { display:flex; justify-content:space-between; font-size:13px; color:#4b5563; margin-bottom:8px; }
        .kb-summary-row.total { font-size:15px; font-weight:800; color:var(--kb-text); padding-top:10px; border-top:1px solid var(--kb-border); margin-top:8px; }

        /* Items */
        .kb-track-item { display:flex; align-items:center; gap:12px; padding:10px 0; border-bottom:1px solid #f7f8fa; }
        .kb-track-item:last-child { border-bottom:none; }
        .kb-track-item-img { width:44px; height:44px; border-radius:8px; background:var(--kb-gray); display:flex; align-items:center; justify-content:center; font-size:20px; overflow:hidden; flex-shrink:0; }
        .kb-track-item-img img { width:100%; height:100%; object-fit:cover; }
        .kb-track-item-name  { font-size:13px; font-weight:600; color:var(--kb-text); }
        .kb-track-item-qty   { font-size:12px; color:var(--kb-muted); }
        .kb-track-item-price { font-size:14px; font-weight:700; color:var(--kb-text); margin-left:auto; }

        /* Address */
        .kb-track-addr { background:var(--kb-gray); border-radius:12px; padding:14px 16px; font-size:13px; color:#4b5563; line-height:1.6; }
        .kb-track-addr strong { display:block; color:var(--kb-text); font-weight:700; margin-bottom:4px; }

        /* Help button */
        .kb-help-btn { width:100%; padding:12px; border-radius:12px; border:1.5px solid var(--kb-border); background:#fff; font-family:'DM Sans',sans-serif; font-size:14px; font-weight:700; color:var(--kb-muted); cursor:pointer; transition:all .15s; margin-top:8px; }
        .kb-help-btn:hover { border-color:var(--kb-green); color:var(--kb-green); background:var(--kb-green-light); }
      `}</style>

      <div className="kb-track-page">
        <div className="kb-track-wrap">

          {/* Header */}
          <div className="kb-track-header">
            <button className="kb-back-btn" onClick={() => navigate("/orders")}>← Back</button>
            <div>
              <div className="kb-track-title">📦 Track Order</div>
              <div className="kb-track-id">Order #{order.id} · {
                order.orderDate
                  ? new Date(order.orderDate).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })
                  : ""
              }</div>
            </div>
          </div>

          {/* ETA banner — only for active orders */}
          {!isCancelled && order.status?.toUpperCase() !== "DELIVERED" && (
            <div className="kb-eta-banner">
              <div className="kb-eta-icon">⚡</div>
              <div className="kb-eta-text">
                <strong>Estimated delivery in 10–15 mins</strong>
                <span>We're working hard to get your order to you fast</span>
              </div>
            </div>
          )}

          {/* ── Timeline card ── */}
          <div className="kb-track-card">
            <div className="kb-track-card-head">
              <div className="kb-track-card-icon">🗺️</div>
              <h3>Order Status</h3>
            </div>
            <div className="kb-track-card-body">
              <div className="kb-timeline">
                {steps.map((step, idx) => {
                  const isDone      = idx < activeIndex;
                  const isActive    = idx === activeIndex;
                  const isCancelStep = step.key === "CANCELLED";
                  const stepClass   = isCancelStep ? "cancelled" : isDone ? "done" : isActive ? "active" : "";

                  return (
                    <div key={step.key} className={`kb-timeline-step ${stepClass}`}>
                      {/* Vertical line */}
                      <div className="kb-tl-line" />

                      <div className="kb-tl-left">
                        {/* Pulse ring on active step */}
                        {isActive && !isCancelStep && (
                          <div className="kb-tl-pulse" />
                        )}
                        <div className="kb-tl-dot">
                          {/* Show checkmark for done, icon for active/pending */}
                          {isDone
                            ? <span style={{ color:"#fff", fontSize:16 }}>✓</span>
                            : <span>{step.icon}</span>
                          }
                        </div>
                      </div>

                      <div className="kb-tl-right">
                        <div className="kb-tl-label">{step.label}</div>
                        <div className="kb-tl-desc">{step.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Delivery address ── */}
          {hasAddress && (
            <div className="kb-track-card">
              <div className="kb-track-card-head">
                <div className="kb-track-card-icon">📍</div>
                <h3>Delivery Address</h3>
              </div>
              <div className="kb-track-card-body">
                <div className="kb-track-addr">
                  <strong>{order.deliveryName}</strong>
                  {order.deliveryPhone  && <span>📞 {order.deliveryPhone}<br /></span>}
                  {order.deliveryStreet && <span>{order.deliveryStreet}, </span>}
                  {order.deliveryCity   && <span>{order.deliveryCity} </span>}
                  {order.deliveryPincode && <span>— {order.deliveryPincode}</span>}
                </div>
              </div>
            </div>
          )}

          {/* ── Items ── */}
          <div className="kb-track-card">
            <div className="kb-track-card-head">
              <div className="kb-track-card-icon">🛍️</div>
              <h3>Items ({items.length})</h3>
            </div>
            <div className="kb-track-card-body">
              {items.map((item, i) => (
                <div className="kb-track-item" key={i}>
                  <div className="kb-track-item-img">
                    {item.imageUrl || item.img
                      ? <img src={item.imageUrl || item.img} alt={item.name} />
                      : "🛍️"
                    }
                  </div>
                  <div>
                    <div className="kb-track-item-name">{item.name}</div>
                    <div className="kb-track-item-qty">Qty: {item.quantity}</div>
                  </div>
                  <div className="kb-track-item-price">
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}

              {/* Summary */}
              <div style={{ marginTop:16, paddingTop:16, borderTop:"1px solid #f0f0f0" }}>
                <div className="kb-summary-row">
                  <span>Subtotal</span><span>₹{total.toFixed(2)}</span>
                </div>
                <div className="kb-summary-row">
                  <span>Delivery fee</span>
                  <span style={{ color: deliveryFee === 0 ? "var(--kb-green)" : "inherit" }}>
                    {deliveryFee === 0 ? "FREE 🎉" : `₹${deliveryFee}`}
                  </span>
                </div>
                {order.paymentMethod && (
                  <div className="kb-summary-row">
                    <span>Payment</span><span>{order.paymentMethod}</span>
                  </div>
                )}
                <div className="kb-summary-row total">
                  <span>Total Paid</span>
                  <span>₹{(total + deliveryFee).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Help button */}
          <button className="kb-help-btn" onClick={() => navigate("/orders")}>
            ← Back to My Orders
          </button>

        </div>
      </div>
    </>
  );
}