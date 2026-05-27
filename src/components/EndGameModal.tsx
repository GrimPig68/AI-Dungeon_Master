"use client";

type EndGameModalProps = {
  campaignName: string;
  scenarioName: string;
  summary: string;
  status: "completed" | "failed";
  onStartNewCampaign: () => void;
  onReturnHome: () => void;
};

export function EndGameModal({
  campaignName,
  scenarioName,
  summary,
  status,
  onStartNewCampaign,
  onReturnHome,
}: EndGameModalProps) {
  const won = status === "completed";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-indigo-950/60 p-4 sm:items-center">
      <div className="w-full max-w-xl rounded-[2rem] border border-white/30 bg-white p-6 shadow-2xl">
        <p
          className={`text-sm font-black uppercase tracking-[0.25em] ${won ? "text-emerald-600" : "text-rose-600"}`}
        >
          {won ? "Adventure complete" : "Campaign ended"}
        </p>
        <h2 className="mt-2 text-3xl font-black text-indigo-950">{campaignName}</h2>
        <p className="mt-1 text-sm font-semibold text-slate-500">{scenarioName}</p>
        <p className="mt-4 text-base font-semibold leading-7 text-slate-700">
          {summary || (won ? "The party achieved the scenario goal." : "This tale has concluded.")}
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            className="rounded-2xl bg-amber-400 px-4 py-3 text-sm font-black text-indigo-950"
            onClick={onStartNewCampaign}
            type="button"
          >
            Start new campaign
          </button>
          <button
            className="rounded-2xl border-2 border-indigo-200 bg-white px-4 py-3 text-sm font-black text-indigo-950"
            onClick={onReturnHome}
            type="button"
          >
            Return home
          </button>
        </div>
      </div>
    </div>
  );
}
