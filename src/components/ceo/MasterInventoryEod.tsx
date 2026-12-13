import { useState } from 'react';
import { Bot, Download, Package } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { getStockCategory } from '../../services/aiAgents';
import { formatGBP } from '../../services/invoiceGenerator';

export function MasterInventoryEod() {
  const { products, generateCeoEndOfDaySummary } = useB2BStore();
  const [eodReport, setEodReport] = useState('');
  const [generated, setGenerated] = useState(false);

  const handleGenerate = () => {
    setEodReport(generateCeoEndOfDaySummary());
    setGenerated(true);
  };

  const handleDownload = () => {
    const blob = new Blob([eodReport], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ApexUK-EOD-Report-${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const catColors: Record<string, string> = {
    'High Stock': 'text-emerald-300',
    'Low Stock': 'text-amber-300',
    'Out of Stock': 'text-rose-300',
    'Dead Stock': 'text-orange-300',
  };

  return (
    <div className="space-y-5">
      {/* Master Stock Table */}
      <div className="b2b-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-sky-400" />
            <h3 className="font-bold text-white">Master Stock Inventory</h3>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>
              Total:{' '}
              <strong className="text-white">
                {products.reduce((s, p) => s + p.stock, 0)} units
              </strong>
            </span>
            <span>
              Value:{' '}
              <strong className="text-sky-300">
                {formatGBP(products.reduce((s, p) => s + p.stock * p.basePrice, 0))}
              </strong>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3">Product / SKU</th>
                <th className="px-3 py-3">Stock</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Base Price</th>
                <th className="px-3 py-3">Wholesale Value</th>
                <th className="px-3 py-3">Unsold Days</th>
                <th className="px-3 py-3">Clearance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {products.map((p) => {
                const cat = getStockCategory(p);
                return (
                  <tr key={p.id} className="hover:bg-slate-800/20">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-white">
                        {p.name.split('(')[0].trim()}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">{p.sku}</div>
                    </td>
                    <td className="px-3 py-3 font-bold text-white">{p.stock}</td>
                    <td className={`px-3 py-3 font-semibold ${catColors[cat] ?? 'text-slate-300'}`}>
                      {cat}
                    </td>
                    <td className="px-3 py-3 text-slate-300">{formatGBP(p.basePrice)}</td>
                    <td className="px-3 py-3 font-semibold text-sky-300">
                      {formatGBP(p.stock * p.basePrice)}
                    </td>
                    <td
                      className={`px-3 py-3 ${
                        p.unsoldDays > 60 ? 'text-orange-400 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {p.unsoldDays}d
                    </td>
                    <td className="px-3 py-3">
                      {p.clearanceDiscountActive ? (
                        <span className="rounded-full border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                          10% ON
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* End-of-Day Summary Generator */}
      <div className="b2b-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-sky-400" />
            <div>
              <h3 className="font-bold text-white">End-of-Day Summary Generator</h3>
              <p className="text-xs text-slate-400">
                AI-generated executive EOD report covering revenue, VAT, profit, inventory & CRM.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {generated && (
              <button
                type="button"
                onClick={handleDownload}
                className="b2b-btn-secondary text-xs"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </button>
            )}
            <button type="button" onClick={handleGenerate} className="b2b-btn-primary text-xs">
              <Bot className="h-3.5 w-3.5" />
              {generated ? 'Regenerate EOD Report' : 'Generate EOD Report'}
            </button>
          </div>
        </div>

        {generated && (
          <div className="mt-4 rounded-xl border border-sky-500/30 bg-slate-950/80 p-4">
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-200">
              {eodReport}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
