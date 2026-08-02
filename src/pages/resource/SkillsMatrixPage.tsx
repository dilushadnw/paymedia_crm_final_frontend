import { useEffect, useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { resourceService } from "../../services/resourceService";
import type { Skill, SkillCategory } from "../../types/resource";
import { Cpu, ShieldAlert, Layers } from "lucide-react";

export default function SkillsMatrixPage() {
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [catRes, skillRes] = await Promise.all([
        resourceService.getAllSkillCategories(),
        resourceService.getAllSkills(),
      ]);

      if (catRes.success && catRes.data) setCategories(catRes.data);
      if (skillRes.success && skillRes.data) setSkills(skillRes.data);
    } catch (err: any) {
      setError(err.message || "Failed to load skills matrix");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Cpu className="text-teal-400" size={24} /> Skills Matrix & Domain Catalog
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Technical skills catalog, categories, and competency classifications.
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading skills catalog...</div>
        ) : error ? (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-center gap-2">
            <ShieldAlert size={18} /> {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Categories */}
            <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Layers size={18} className="text-teal-400" /> Skill Categories ({categories.length})
              </h2>
              <div className="space-y-2">
                {categories.length === 0 ? (
                  <p className="text-gray-500 text-sm">No skill categories configured.</p>
                ) : (
                  categories.map((cat) => (
                    <div key={cat.id} className="p-3 bg-[#0f1117] rounded-xl border border-white/5 flex justify-between items-center">
                      <div>
                        <div className="text-sm font-medium text-white">{cat.name}</div>
                        {cat.description && <div className="text-xs text-gray-400">{cat.description}</div>}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Skills Catalog */}
            <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Cpu size={18} className="text-teal-400" /> Skills Catalog ({skills.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {skills.length === 0 ? (
                  <p className="text-gray-500 text-sm">No skills registered.</p>
                ) : (
                  skills.map((skill) => (
                    <span
                      key={skill.id}
                      className="px-3 py-1.5 bg-teal-500/10 border border-teal-500/20 text-teal-400 rounded-xl text-xs font-medium"
                    >
                      {skill.name}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
