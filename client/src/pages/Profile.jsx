import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import Navbar from "../components/common/Navbar";
import { User, Sparkles, Check, BookOpen, GraduationCap, MapPin, X, Plus } from "lucide-react";
import { useToast } from "../components/ui/toastContext";

const SKILLS_SUGGESTIONS = [
  "DSA",
  "System Design",
  "React",
  "Node.js",
  "Python",
  "Machine Learning",
  "DevOps",
  "Docker",
  "AWS",
  "MongoDB",
  "SQL",
  "Java",
  "Spring Boot",
  "TypeScript",
  "GraphQL",
  "Redis",
  "Kubernetes",
  "C++",
  "Operating Systems",
  "DBMS",
  "Computer Networks",
  "OOP",
  "Low Level Design",
  "High Level Design",
];

const ROLE_SUGGESTIONS = [
  "SDE-1",
  "SDE-2",
  "Backend Engineer",
  "Frontend Engineer",
  "Full Stack Engineer",
  "DevOps Engineer",
  "ML Engineer",
  "Data Engineer",
  "Mobile Developer",
];

const Profile = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || "",
    bio: user?.bio || "",
    college: user?.college || "",
    city: user?.city || "",
    skillsOffered: user?.skillsOffered || [],
    skillsWanted: user?.skillsWanted || [],
    targetRoles: user?.targetRoles || [],
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const toast = useToast();
  const [error, setError] = useState("");
  const [skillInput, setSkillInput] = useState({ offered: "", wanted: "" });
  const [addingRole, setAddingRole] = useState(false);
  const [customRole, setCustomRole] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Skill tag handlers
  const addSkill = (type, skill) => {
    const key = type === "offered" ? "skillsOffered" : "skillsWanted";
    const trimmed = skill.trim();
    if (!trimmed || form[key].includes(trimmed)) return;
    setForm({ ...form, [key]: [...form[key], trimmed] });
    setSkillInput({ ...skillInput, [type]: "" });
  };

  const removeSkill = (type, skill) => {
    const key = type === "offered" ? "skillsOffered" : "skillsWanted";
    setForm({ ...form, [key]: form[key].filter((s) => s !== skill) });
  };

  const handleSkillKeyDown = (e, type) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill(type, skillInput[type]);
    }
  };

  // Role tag handlers
  const toggleRole = (role) => {
    if (form.targetRoles.includes(role)) {
      setForm({
        ...form,
        targetRoles: form.targetRoles.filter((r) => r !== role),
      });
    } else {
      setForm({ ...form, targetRoles: [...form.targetRoles, role] });
    }
  };

  // Roles the user typed themselves (not in the preset list)
  const customRoles = form.targetRoles.filter(
    (r) => !ROLE_SUGGESTIONS.some((s) => s.toLowerCase() === r.toLowerCase())
  );

  const addCustomRole = () => {
    const trimmed = customRole.trim().replace(/\s+/g, " ");
    if (!trimmed) return;
    // Reuse a preset if it matches (e.g. "sde-1" -> "SDE-1"), and skip duplicates
    const preset = ROLE_SUGGESTIONS.find((s) => s.toLowerCase() === trimmed.toLowerCase());
    const role = preset || trimmed;
    if (!form.targetRoles.some((r) => r.toLowerCase() === role.toLowerCase())) {
      setForm({ ...form, targetRoles: [...form.targetRoles, role] });
    }
    setCustomRole("");
    setAddingRole(false);
  };

  const cancelCustomRole = () => {
    setCustomRole("");
    setAddingRole(false);
  };

  const handleRoleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCustomRole();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelCustomRole();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      const response = await api.put("/users/me", form);
      setUser(response.data.user);
      setSuccess(true);
      toast.success("Your profile has been updated", { title: "Saved" });
      setTimeout(() => setSuccess(false), 3500);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      {/* Navbar */}
      <Navbar customTitle="Profile Settings" />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="mb-6">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-accent-text mb-2">
            <User className="w-3.5 h-3.5" />
            Profile configuration
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Candidate Profile
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Carefully specify your teach and learn skills. Our peer matching algorithm computes complementarity based on these entries.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic info */}
          <Section title="Basic Information" subtitle="Your public identity displayed to matched peers.">
            <div className="grid md:grid-cols-2 gap-4">
              <InputField
                label="Full Name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Uday Gundu"
                required
              />
              <InputField
                label="City / Location"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="e.g. Hyderabad, India"
              />
            </div>
            <InputField
              label="College / Organization"
              name="college"
              value={form.college}
              onChange={handleChange}
              placeholder="e.g. JNTU Hyderabad / Tech University"
            />
            <div>
              <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
                Bio <span className="text-ink-subtle font-normal lowercase">(max 200 characters)</span>
              </label>
              <textarea
                name="bio"
                value={form.bio}
                onChange={handleChange}
                placeholder="Final year computer science student targeting SDE-1 backend roles with focus on distributed systems and DSA..."
                maxLength={200}
                rows={3}
                className="w-full px-4 py-2.5 bg-subtle border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink placeholder:text-ink-faint resize-none"
              />
              <p className="text-xs text-ink-subtle mt-1 text-right">
                {form.bio.length}/200
              </p>
            </div>
          </Section>

          {/* Target roles */}
          <Section
            title="Target Roles"
            subtitle="What job profiles are you actively preparing interviews for?"
          >
            <div className="flex flex-wrap gap-2">
              {ROLE_SUGGESTIONS.map((role) => {
                const isSelected = form.targetRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleRole(role)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${isSelected
                      ? "bg-accent text-accent-fg"
                      : "bg-muted text-ink-muted hover:bg-muted"
                      }`}
                  >
                    {role}
                  </button>
                );
              })}

              {/* Custom roles added by the user */}
              {customRoles.map((role) => (
                <span
                  key={role}
                  className="pl-3.5 pr-1.5 py-1.5 rounded-full text-xs font-semibold bg-accent text-accent-fg flex items-center gap-1"
                >
                  <span>{role}</span>
                  <button
                    type="button"
                    onClick={() => toggleRole(role)}
                    className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-black/15"
                    aria-label={`Remove ${role}`}
                    title={`Remove ${role}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {/* Add a custom role */}
              {addingRole ? (
                <span className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    onKeyDown={handleRoleKeyDown}
                    placeholder="e.g. Site Reliability Engineer"
                    maxLength={40}
                    autoFocus
                    aria-label="Custom role name"
                    className="w-56 px-3.5 py-1.5 bg-subtle border border-line rounded-full text-xs focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink placeholder:text-ink-faint"
                  />
                  <button
                    type="button"
                    onClick={addCustomRole}
                    disabled={!customRole.trim()}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-accent hover:bg-accent-hover text-accent-fg disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={cancelCustomRole}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-muted"
                    aria-label="Cancel adding role"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingRole(true)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-dashed border-line-strong text-ink-muted hover:text-ink hover:border-ink-subtle flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add custom role</span>
                </button>
              )}
            </div>
          </Section>

          {/* Skills offered */}
          <Section
            title="Skills You Can Teach (Strengths)"
            subtitle="The technologies and concepts you feel confident testing and coaching others on."
          >
            <SkillInput
              type="offered"
              skills={form.skillsOffered}
              input={skillInput.offered}
              suggestions={SKILLS_SUGGESTIONS}
              onInputChange={(v) =>
                setSkillInput({ ...skillInput, offered: v })
              }
              onAdd={(s) => addSkill("offered", s)}
              onRemove={(s) => removeSkill("offered", s)}
              onKeyDown={(e) => handleSkillKeyDown(e, "offered")}
              theme="teach"
            />
          </Section>

          {/* Skills wanted */}
          <Section
            title="Skills You Want to Learn (Growth Areas)"
            subtitle="The subjects you want your mock interviewers to drill and evaluate you on."
          >
            <SkillInput
              type="wanted"
              skills={form.skillsWanted}
              input={skillInput.wanted}
              suggestions={SKILLS_SUGGESTIONS}
              onInputChange={(v) => setSkillInput({ ...skillInput, wanted: v })}
              onAdd={(s) => addSkill("wanted", s)}
              onRemove={(s) => removeSkill("wanted", s)}
              onKeyDown={(e) => handleSkillKeyDown(e, "wanted")}
              theme="learn"
            />
          </Section>

          {/* Notifications */}
          {error && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs px-4 py-3 rounded-lg">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-semibold px-4 py-3 rounded-lg flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>Profile details updated successfully! Complementary scores refreshed.</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-accent-fg font-bold py-3 rounded-lg text-sm transition-all"
          >
            {loading ? "Saving changes..." : "Save Profile & Preferences"}
          </button>
        </form>
      </main>
    </div>
  );
};

// ── Reusable Section ──
const Section = ({ title, subtitle, children }) => (
  <div className="bg-surface rounded-xl border border-line p-6">
    <h3 className="text-sm font-bold text-ink mb-0.5">{title}</h3>
    {subtitle && <p className="text-xs text-ink-subtle mb-4">{subtitle}</p>}
    <div className="space-y-4">{children}</div>
  </div>
);

const InputField = ({ label, name, value, onChange, placeholder, required }) => (
  <div>
    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
      {label}
    </label>
    <input
      type="text"
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      className="w-full px-4 py-2.5 bg-subtle border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink placeholder:text-ink-faint transition-all"
    />
  </div>
);

const SkillInput = ({
  skills,
  input,
  suggestions,
  onInputChange,
  onAdd,
  onRemove,
  onKeyDown,
  theme,
}) => {
  const isTeach = theme === "teach";
  const filtered = suggestions.filter(
    (s) => s.toLowerCase().includes(input.toLowerCase()) && !skills.includes(s),
  );

  return (
    <div className="space-y-3">
      {/* Added skills */}
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill, i) => (
            <span
              key={i}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${isTeach
                ? "bg-accent-soft text-accent-text border border-accent/30"
                : "bg-muted text-ink-muted border border-line"
                }`}
            >
              <span>{skill}</span>
              <button
                type="button"
                onClick={() => onRemove(skill)}
                className="hover:opacity-75 p-0.5 rounded-full"
                title={`Remove ${skill}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a skill and press Enter..."
          className="flex-1 px-4 py-2.5 bg-subtle border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink placeholder:text-ink-faint"
        />
        {input && (
          <button
            type="button"
            onClick={() => onAdd(input)}
            className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-accent-fg rounded-lg text-xs font-semibold"
          >
            Add
          </button>
        )}
      </div>

      {/* Suggestions */}
      {input && filtered.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {filtered.slice(0, 8).map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onAdd(s)}
              className="px-2.5 py-1 bg-muted hover:bg-muted text-ink-muted text-xs font-medium rounded-lg transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3 text-ink-subtle" />
              <span>{s}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Profile;
