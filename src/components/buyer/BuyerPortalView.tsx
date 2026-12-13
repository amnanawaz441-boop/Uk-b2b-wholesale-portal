import { useState } from 'react';
import { ClipboardList, ShoppingCart, Users } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { BuyerHistoryTab } from './BuyerHistoryTab';
import { ProductCatalog } from './ProductCatalog';
import { SmartCartPanel } from './SmartCartPanel';

export function BuyerPortalView() {
  const { buyers, activeBuyerId, setActiveBuyerId, activeBuyer, cart } = useB2BStore();
  const [tab, setTab] = useState<'catalog' | 'history'>('catalog');

  return (
    <div className="space-y-5">
      {/* Buyer Selector Header */}
      <div className="b2b-card px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
              <Users className="h-3.5 w-3.5" /> Active Buyer Account
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <span className="text-lg font-bold text-white">{activeBuyer.companyName}</span>
              <span className="font-mono text-xs text-slate-400">{activeBuyer.vatNumber}</span>
              <span className="text-xs text-slate-400">{activeBuyer.email}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Switch Demo Buyer:</label>
              <select
                value={activeBuyerId}
                onChange={(e) => setActiveBuyerId(e.target.value)}
                className="b2b-input w-auto py-1.5 text-xs"
              >
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.companyName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="mt-4 flex gap-2 border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
              tab === 'catalog'
                ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            Catalog & Smart Cart
            {cart.length > 0 && (
              <span className="rounded-full bg-sky-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {cart.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
              tab === 'history'
                ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            Order History & RMA
          </button>
        </div>
      </div>

      {tab === 'catalog' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <ProductCatalog />
          </div>
          <div className="xl:col-span-4">
            <SmartCartPanel />
          </div>
        </div>
      ) : (
        <BuyerHistoryTab />
      )}
    </div>
  );
}
