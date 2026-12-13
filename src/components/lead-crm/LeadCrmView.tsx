import { TradeApplicationForm } from './TradeApplicationForm';

export function LeadCrmView({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="b2b-card px-6 py-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
          ApexUK Wholesale • Public trade onboarding
        </p>
        <h1 className="mt-1 text-2xl font-bold text-white">
          Apply for a UK B2B Trade Account
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Submit your company details for local demo qualification. Applications are added to the
          private CEO/Admin CRM pipeline.
        </p>
      </div>
      <div>
        <TradeApplicationForm isAuthenticated={isAuthenticated} />
      </div>
    </div>
  );
}
