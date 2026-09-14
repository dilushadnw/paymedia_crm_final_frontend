import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { riskService } from "../../services/riskService";
import type { RiskResponse, RiskMitigationResponse, RiskReviewResponse } from "../../types/risk";
import { ShieldAlert, ArrowLeft, Plus, CheckCircle2, Clock } from "lucide-react";

export default function RiskDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [risk, setRisk] = useState<RiskResponse | null>(null);
  const [mitigations, setMitigations] = useState<RiskMitigationResponse[]>([]);
  const [reviews, setReviews] = useState<RiskReviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Forms
  const [showMitigationForm, setShowMitigationForm] = useState(false);
  const [mitigationForm, setMitigationForm] = useState({
    strategy: "MITIGATE",
    responsePlan: "",
    contingencyPlan: "",
    progressPercentage: 0,
  });

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    reviewDate: new Date().toISOString().split("T")[0],
    reviewNotes: "",
  });

  useEffect(() => {
    if (id) fetchDetails();
  }, [id]);

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const [riskRes, mitRes, revRes] = await Promise.all([
        riskService.getRiskById(id!),
        riskService.getMitigations(id!),
        riskService.getReviews(id!),
      ]);

      if (riskRes.success && riskRes.data) setRisk(riskRes.data);
      if (mitRes.success && mitRes.data) setMitigations(mitRes.data);
      if (revRes.success && revRes.data) setReviews(revRes.data);
    } catch (err: any) {
      setError(err.message || "Failed to load risk details");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: any) => {
    if (!risk) return;
    try {
      const res = await riskService.updateRiskStatus(risk.id, newStatus);
      if (res.success && res.data) setRisk(res.data);
    } catch (err: any) {
      alert(err.message || "Failed to update risk status");
    }
  };

  const handleAddMitigation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!risk) return;
    try {
      const res = await riskService.addMitigation(risk.id, mitigationForm);
      if (res.success) {
        setShowMitigationForm(false);
        fetchDetails();
      }
    } catch (err: any) {
      alert(err.message || "Failed to add mitigation strategy");
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!risk) return;
    try {
      const res = await riskService.addReview(risk.id, reviewForm);
      if (res.success) {
        setShowReviewForm(false);
        fetchDetails();
      }
    } catch (err: any) {
      alert(err.message || "Failed to log review");
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100 max-w-5xl mx-auto">
        <button
          onClick={() => navigate("/risk-management")}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} /> Back to Risk Register
        </button>

        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading risk workspace...</div>
        ) : error || !risk ? (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-center gap-2">
            <ShieldAlert size={18} /> {error || "Risk record not found."}
          </div>
        ) : (
          <>
            {/* Risk Title & Status Control */}
            <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-blue-400">{risk.riskCode}</span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      Score: {risk.score} ({risk.priority})
                    </span>
                  </div>
                  <h1 className="text-xl font-bold text-white mt-1">{risk.title}</h1>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Status:</span>
                  <select
                    value={risk.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="bg-[#0f1117] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="MITIGATING">MITIGATING</option>
                    <option value="ESCALATED">ESCALATED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/5 text-xs">
                <div>
                  <div className="text-gray-500 uppercase font-semibold">Category</div>
                  <div className="text-white font-medium mt-0.5">{risk.categoryName || "N/A"}</div>
                </div>
                <div>
                  <div className="text-gray-500 uppercase font-semibold">Probability / Impact</div>
                  <div className="text-white font-medium mt-0.5">{risk.probability} / {risk.impact}</div>
                </div>
                <div>
                  <div className="text-gray-500 uppercase font-semibold">Risk Owner</div>
                  <div className="text-white font-medium mt-0.5">{risk.ownerName || "Unassigned"}</div>
                </div>
                <div>
                  <div className="text-gray-500 uppercase font-semibold">Target Project</div>
                  <div className="text-white font-medium mt-0.5">{risk.projectName || "General"}</div>
                </div>
              </div>
            </div>

            {/* Mitigations Section */}
            <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-blue-400" /> Mitigation Strategies ({mitigations.length})
                </h2>
                <button
                  onClick={() => setShowMitigationForm(!showMitigationForm)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-xs font-medium rounded-xl transition-all"
                >
                  <Plus size={14} /> Add Strategy
                </button>
              </div>

              {showMitigationForm && (
                <form onSubmit={handleAddMitigation} className="p-4 bg-[#0f1117] rounded-xl border border-white/10 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Strategy Type</label>
                    <select
                      value={mitigationForm.strategy}
                      onChange={(e) => setMitigationForm({ ...mitigationForm, strategy: e.target.value })}
                      className="w-full bg-[#161922] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
                    >
                      <option value="MITIGATE">MITIGATE</option>
                      <option value="AVOID">AVOID</option>
                      <option value="TRANSFER">TRANSFER</option>
                      <option value="ACCEPT">ACCEPT</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Response Plan *</label>
                    <textarea
                      rows={2}
                      value={mitigationForm.responsePlan}
                      onChange={(e) => setMitigationForm({ ...mitigationForm, responsePlan: e.target.value })}
                      className="w-full bg-[#161922] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
                      required
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMitigationForm(false)}
                      className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded-xl"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="px-4 py-1.5 bg-blue-500 text-white text-xs font-medium rounded-xl">
                      Save Strategy
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {mitigations.length === 0 ? (
                  <p className="text-xs text-gray-500">No mitigation strategies registered for this risk.</p>
                ) : (
                  mitigations.map((m) => (
                    <div key={m.id} className="p-3 bg-[#0f1117] rounded-xl border border-white/5 space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-blue-400">{m.strategy}</span>
                        <span className="text-gray-400">{m.progressPercentage}% Progress</span>
                      </div>
                      <p className="text-xs text-gray-300">{m.responsePlan}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Reviews Log Section */}
            <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Clock size={18} className="text-blue-400" /> Review History Log ({reviews.length})
                </h2>
                <button
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-xs font-medium rounded-xl transition-all"
                >
                  <Plus size={14} /> Log Review
                </button>
              </div>

              {showReviewForm && (
                <form onSubmit={handleAddReview} className="p-4 bg-[#0f1117] rounded-xl border border-white/10 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Review Notes</label>
                    <textarea
                      rows={2}
                      value={reviewForm.reviewNotes}
                      onChange={(e) => setReviewForm({ ...reviewForm, reviewNotes: e.target.value })}
                      className="w-full bg-[#161922] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReviewForm(false)}
                      className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded-xl"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="px-4 py-1.5 bg-blue-500 text-white text-xs font-medium rounded-xl">
                      Save Review
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {reviews.length === 0 ? (
                  <p className="text-xs text-gray-500">No review logs available.</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r.id} className="p-3 bg-[#0f1117] rounded-xl border border-white/5 flex justify-between items-center text-xs">
                      <div>
                        <div className="text-white font-medium">{r.reviewerName || "Reviewer"}</div>
                        <div className="text-gray-400">{r.reviewNotes || "Periodic review completed."}</div>
                      </div>
                      <span className="text-gray-500 font-mono">{r.reviewDate}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
