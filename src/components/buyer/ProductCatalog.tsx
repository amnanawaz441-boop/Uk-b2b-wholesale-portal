import {
  AlertTriangle,
  Bot,
  Layers,
  Package,
  PackagePlus,
  Tag,
  Zap,
} from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { calculateUnitPricing, getStockCategory } from '../../services/aiAgents';
import { formatGBP } from '../../services/invoiceGenerator';
import { Product } from '../../types/b2b';

function StockBadge({ product }: { product: Product }) {
  const cat = getStockCategory(product);
  if (cat === 'High Stock') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
        <Package className="h-3 w-3" /> {product.stock} in stock
      </span>
    );
  }
  if (cat === 'Low Stock') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
        <AlertTriangle className="h-3 w-3" /> Low: {product.stock} left
      </span>
    );
  }
  if (cat === 'Dead Stock') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 text-[11px] font-semibold text-orange-300">
        <Tag className="h-3 w-3" /> {product.stock} (Clearance)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
      <Zap className="h-3 w-3" /> Out of Stock
    </span>
  );
}

export function ProductCatalog() {
  const { products, cart, addToCart, updateCartQuantity, removeFromCart } = useB2BStore();

  const getCartQty = (productId: string) =>
    cart.find((c) => c.productId === productId)?.quantity ?? 0;

  const handleQtyChange = (product: Product, qty: number) => {
    const safeQty = Math.max(product.moq, qty);
    if (getCartQty(product.id) > 0) {
      updateCartQuantity(product.id, safeQty);
    }
  };

  const handleAddToCart = (product: Product) => {
    const qty = getCartQty(product.id) > 0 ? getCartQty(product.id) : product.moq;
    addToCart(product.id, qty);
  };

  const handleRemove = (productId: string) => removeFromCart(productId);

  return (
    <div className="b2b-card overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        <Layers className="h-5 w-5 text-sky-400" />
        <div>
          <h3 className="font-bold text-white">UK Electronics Wholesale Catalog — GBP (£)</h3>
          <p className="text-xs text-slate-400">
            Live stock • MOQ enforced • Tiered volume pricing (5–19 / 20+) • 20% UK VAT applies
            at checkout
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-800/70">
        {products.map((product) => {
          const inCart = getCartQty(product.id) > 0;
          const qty = inCart ? getCartQty(product.id) : product.moq;
          const pricing = calculateUnitPricing(product, qty);
          const isOos = product.stock <= 0;
          const lowStock = product.stock > 0 && product.stock < 10;

          return (
            <div key={product.id} className="px-5 py-4 hover:bg-slate-800/20">
              <div className="flex flex-wrap items-start justify-between gap-4">
                {/* Product info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white leading-tight">{product.name}</span>
                    {product.clearanceDiscountActive && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/50 bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                        <Tag className="h-2.5 w-2.5" /> AI 10% CLEARANCE
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span className="font-mono">{product.sku}</span>
                    <span>MOQ: {product.moq}</span>
                    <span>{product.warrantyMonths}-Month Warranty</span>
                    <StockBadge product={product} />
                  </div>

                  {/* Tiered pricing */}
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded border border-slate-700 bg-slate-800/60 px-2 py-0.5 text-slate-300">
                      Base: {formatGBP(product.basePrice)}
                    </span>
                    <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-sky-200">
                      5–19 units: {formatGBP(product.tier5to19Price)}
                    </span>
                    <span className="rounded border border-sky-600/40 bg-sky-600/10 px-2 py-0.5 text-sky-200 font-semibold">
                      20+ bulk: {formatGBP(product.tier20PlusPrice)}
                    </span>
                    {product.clearanceDiscountActive && (
                      <span className="rounded border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 text-orange-200 font-semibold">
                        Clearance: {formatGBP(Number((product.basePrice * 0.9).toFixed(2)))}
                      </span>
                    )}
                  </div>

                  {/* Low/out-of-stock AI alert */}
                  {(isOos || lowStock) && (
                    <div className="mt-2 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                      <Bot className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>
                        <strong>AI Inventory Agent Alert:</strong>{' '}
                        {isOos ? 'Out of Stock!' : 'Low Stock!'} Estimated Restock:{' '}
                        {product.restockEtaDays} Business Days. Pre-order available.
                      </span>
                    </div>
                  )}
                </div>

                {/* Cart controls */}
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <div className="text-right">
                    <div className="text-lg font-bold text-sky-300">
                      {formatGBP(pricing.unitPrice)}
                      <span className="text-xs font-normal text-slate-400">/unit</span>
                    </div>
                    <div className="text-[11px] text-slate-400">{pricing.tierLabel}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {inCart ? (
                      <>
                        <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900">
                          <button
                            type="button"
                            onClick={() =>
                              handleQtyChange(product, Math.max(product.moq, qty - 1))
                            }
                            className="px-2.5 py-1.5 text-slate-300 hover:text-white"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={product.moq}
                            value={qty}
                            onChange={(e) =>
                              handleQtyChange(product, parseInt(e.target.value) || product.moq)
                            }
                            className="w-14 bg-transparent text-center text-sm font-semibold text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleQtyChange(product, qty + 1)}
                            className="px-2.5 py-1.5 text-slate-300 hover:text-white"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemove(product.id)}
                          className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          Remove
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        className="b2b-btn-primary text-xs"
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        {isOos ? 'Pre-Order' : 'Add to Cart'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
