import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Package,
  PackagePlus,
  RefreshCw,
  Tag,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { getStockCategory } from '../../services/aiAgents';
import { formatGBP } from '../../services/invoiceGenerator';
import { Product } from '../../types/b2b';

function RestockModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { restockProduct } = useB2BStore();
  const [qty, setQty] = useState(10);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (qty > 0) {
      restockProduct(product.id, qty);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="b2b-card w-full max-w-sm border-slate-700/80 p-6">
        <h3 className="text-base font-bold text-white">
          + Stock In: {product.name.split('(')[0].trim()}
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Current stock: <strong className="text-white">{product.stock}</strong> units
        </p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Units to Add
            </label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="b2b-input"
              autoFocus
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="b2b-btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="b2b-btn-primary flex-1">
              <PackagePlus className="h-4 w-4" /> Restock +{qty}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function InventoryMonitor() {
  const { products, toggleClearanceDiscount } = useB2BStore();
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [filterCat, setFilterCat] = useState<string>('All');

  const categories = ['All', 'High Stock', 'Low Stock', 'Out of Stock', 'Dead Stock'];

  const filtered = products.filter((p) => {
    if (filterCat === 'All') return true;
    return getStockCategory(p) === filterCat;
  });

  const catConfig = {
    'High Stock': { cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300', icon: Package },
    'Low Stock': { cls: 'border-amber-500/40 bg-amber-500/10 text-amber-300', icon: AlertTriangle },
    'Out of Stock': { cls: 'border-rose-500/40 bg-rose-500/10 text-rose-300', icon: Zap },
    'Dead Stock': { cls: 'border-orange-500/40 bg-orange-500/10 text-orange-300', icon: TrendingDown },
  } as const;

  return (
    <>
      <div className="b2b-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
              <Package className="h-3.5 w-3.5" /> Live Inventory Control (Agent 3 Monitor)
            </div>
            <h3 className="mt-1 font-bold text-white">
              Stock Status — High / Low / Out / Dead Stock
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  filterCat === cat
                    ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                    : 'border-slate-700 bg-slate-800/60 text-slate-400 hover:border-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-800/70">
          {filtered.map((product) => {
            const cat = getStockCategory(product);
            const cfg = catConfig[cat];
            const Icon = cfg.icon;
            const totalWholesaleVal = product.stock * product.basePrice;

            return (
              <div key={product.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{product.name}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cfg.cls}`}
                    >
                      <Icon className="h-3 w-3" />
                      {cat} ({product.stock} units)
                    </span>
                    {product.clearanceDiscountActive && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/50 bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                        <Tag className="h-2.5 w-2.5" /> AI 10% CLEARANCE
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span className="font-mono">{product.sku}</span>
                    <span>Base: {formatGBP(product.basePrice)}</span>
                    <span>Wholesale Value: {formatGBP(totalWholesaleVal)}</span>
                    {product.unsoldDays > 0 && (
                      <span
                        className={
                          product.unsoldDays > 60 ? 'text-orange-400' : 'text-slate-400'
                        }
                      >
                        Unsold: {product.unsoldDays}d
                      </span>
                    )}
                  </div>
                  {cat === 'Dead Stock' && !product.clearanceDiscountActive && (
                    <div className="mt-1.5 flex items-center gap-2 rounded border border-orange-500/30 bg-orange-500/10 px-2.5 py-1.5 text-[11px] text-orange-200">
                      <Bot className="h-3 w-3 shrink-0 text-orange-400" />
                      Agent 3 recommends: Apply 10% AI Clearance Discount to move {product.stock} unsold units.
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {cat === 'Dead Stock' && (
                    <button
                      type="button"
                      onClick={() => toggleClearanceDiscount(product.id)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        product.clearanceDiscountActive
                          ? 'border-orange-500/40 bg-orange-500/15 text-orange-300'
                          : 'border-slate-600 bg-slate-800 text-slate-300 hover:border-orange-500/40'
                      }`}
                    >
                      {product.clearanceDiscountActive ? 'Remove 10% Clearance' : 'Apply 10% Clearance'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setRestockTarget(product)}
                    className="b2b-btn-secondary text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Stock In
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary footer */}
        <div className="border-t border-slate-800 px-5 py-3">
          <div className="flex flex-wrap gap-4 text-xs text-slate-400">
            <span>
              Total Units:{' '}
              <strong className="text-white">
                {products.reduce((s, p) => s + p.stock, 0)}
              </strong>
            </span>
            <span>
              Wholesale Value:{' '}
              <strong className="text-sky-300">
                {formatGBP(products.reduce((s, p) => s + p.stock * p.basePrice, 0))}
              </strong>
            </span>
            <span>
              Low Stock:{' '}
              <strong className="text-amber-300">
                {products.filter((p) => p.stock > 0 && p.stock < 10).length} SKUs
              </strong>
            </span>
            <span>
              Out of Stock:{' '}
              <strong className="text-rose-300">
                {products.filter((p) => p.stock <= 0).length} SKUs
              </strong>
            </span>
            <span>
              Dead Stock:{' '}
              <strong className="text-orange-300">
                {products.filter((p) => p.unsoldDays > 60 && p.stock > 0).length} SKUs
              </strong>
            </span>
          </div>
        </div>
      </div>

      {restockTarget && (
        <RestockModal
          product={restockTarget}
          onClose={() => setRestockTarget(null)}
        />
      )}
    </>
  );
}
