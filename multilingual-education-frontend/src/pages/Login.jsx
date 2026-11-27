import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  Globe,
  Lock,
  Mail,
  ArrowRight,
  Sparkles,
  Bot,
  CheckCircle2,
} from "lucide-react";
import { supportedLanguages } from "../data/mockData";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("navdeep.g@klu.edu.in");
  const [password, setPassword] = useState("••••••••");
  const [role, setRole] = useState("student");
  const [lang, setLang] = useState("te");

  const handleSubmit = (e) => {
    e.preventDefault();
    // Simulate login and navigate to dashboard
    navigate("/");
  };

  const handleDemoLogin = () => {
    setEmail("navdeep.g@klu.edu.in");
    setPassword("password123");
    navigate("/");
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-4 lg:p-8 relative overflow-hidden">
      {/* Background Glows */}
      <div
        className="absolute top-1/4 -left-32 w-96 h-96 rounded-full blur-3xl pointer-events-none transition-all duration-700"
        style={{ backgroundColor: "var(--theme-bg-glow-1)" }}
      />
      <div
        className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full blur-3xl pointer-events-none transition-all duration-700"
        style={{ backgroundColor: "var(--theme-bg-glow-2)" }}
      />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left Column: Hero Information */}
        <div className="lg:col-span-6 space-y-6 text-left">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold"
            style={{
              backgroundColor: "var(--theme-primary-light)",
              borderColor: "var(--theme-border)",
              color: "var(--theme-primary)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>EduBot · AIML-10 Technical Education Portal</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Multilingual Admission &amp;{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "var(--theme-gradient)" }}
            >
              Technical Education AI
            </span>
          </h1>

          <p className="text-slate-400 text-base leading-relaxed">
            An integrated, professional-quality Multilingual Admission-Assistance Chatbot and 20-course technical learning portal powered by Kaizen AI in English, Telugu, Hindi, Tamil, and any language.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <Bot
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--theme-primary)" }}
              />
              <div>
                <p className="text-xs font-semibold text-white">Kaizen Multilingual AI Tutor</p>
                <p className="text-[11px] text-slate-400">Concepts in native scripts</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">Adaptive Assessments</p>
                <p className="text-[11px] text-slate-400">Instant feedback & analysis</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Login Card */}
        <div className="lg:col-span-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg transition-all duration-300"
                  style={{
                    background: "var(--theme-gradient)",
                    boxShadow: "0 4px 15px var(--theme-primary-glow)",
                  }}
                >
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">EduBot Portal</h2>
                  <p className="text-xs text-slate-400">Sign in to continue</p>
                </div>
              </div>

              {/* Language Selector */}
              <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700">
                <Globe className="w-3.5 h-3.5 text-blue-400" />
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  className="bg-transparent text-slate-200 focus:outline-none cursor-pointer text-xs"
                >
                  {supportedLanguages.map((l) => (
                    <option key={l.id} value={l.id} className="bg-slate-900 text-white">
                      {l.name} ({l.native})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role Toggle */}
              <div>
                <label className="text-xs font-medium text-slate-400 mb-1.5 block">
                  Select Role
                </label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
                  {["student", "faculty", "researcher"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      style={role === r ? { background: "var(--theme-gradient)" } : undefined}
                      className={`py-1.5 text-xs font-semibold capitalize rounded-lg transition-all cursor-pointer ${
                        role === r
                          ? "text-white shadow-xs"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="text-xs font-medium text-slate-400 mb-1.5 block">
                  Institutional Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="student@klu.edu.in"
                    className="w-full bg-slate-950 text-sm text-slate-200 placeholder-slate-600 rounded-xl pl-10 pr-4 py-2.5 border border-slate-800 focus:outline-none focus:border-[var(--theme-primary)] transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-400">
                    Password
                  </label>
                  <a
                    href="#forgot"
                    className="text-xs hover:underline"
                    style={{ color: "var(--theme-primary)" }}
                  >
                    Forgot?
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full bg-slate-950 text-sm text-slate-200 placeholder-slate-600 rounded-xl pl-10 pr-4 py-2.5 border border-slate-800 focus:outline-none focus:border-[var(--theme-primary)] transition-all"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 rounded-xl text-white font-medium text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-[0.99]"
                style={{
                  background: "var(--theme-gradient)",
                  boxShadow: "0 4px 18px var(--theme-primary-glow)",
                }}
              >
                <span>Sign In to EduBot</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Demo Login */}
            <div className="mt-5 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleDemoLogin}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-slate-200 text-xs font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Quick Demo Access (KLU Student)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
