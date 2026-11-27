import {
  User,
  Mail,
  GraduationCap,
  Globe,
  Brain,
  Flame,
  Zap,
} from "lucide-react";
import { currentUser } from "../data/mockData";

export default function Profile() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
          Account
        </p>

        <h1 className="mt-1 text-2xl font-bold text-white">My Profile</h1>

        <p className="mt-1 text-sm text-slate-400">
          Manage your student information and learning preferences.
        </p>
      </div>

      {/* Main Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 text-center">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="mx-auto h-24 w-24 rounded-full object-cover ring-4 ring-blue-500/20"
          />

          <h2 className="mt-4 text-xl font-bold text-white">
            {currentUser.name}
          </h2>

          <p className="mt-1 text-sm text-slate-400">{currentUser.role}</p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 text-xs text-blue-400">
            <GraduationCap size={14} />
            {currentUser.institution}
          </div>

          {/* XP */}
          <div className="mt-6 rounded-xl bg-slate-950/70 border border-slate-800 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-amber-400">
                <Flame size={16} />
                Learning Streak
              </span>

              <span className="font-bold text-white">
                {currentUser.streakDays} days
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-blue-400">
                <Zap size={16} />
                XP
              </span>

              <span className="font-bold text-white">{currentUser.xp}</span>
            </div>
          </div>
        </div>

        {/* Information */}
        <div className="lg:col-span-2 rounded-2xl bg-slate-900/80 border border-slate-800 p-6">
          <h2 className="text-base font-bold text-white">
            Personal Information
          </h2>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <InfoCard icon={User} label="Full Name" value={currentUser.name} />

            <InfoCard icon={Mail} label="Email" value={currentUser.email} />

            <InfoCard
              icon={GraduationCap}
              label="Role"
              value={currentUser.role}
            />

            <InfoCard icon={Globe} label="Preferred Language" value="Telugu" />

            <InfoCard
              icon={Brain}
              label="Learning Track"
              value={currentUser.learningTrack}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-4 rounded-xl bg-slate-950/60 border border-slate-800 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] text-slate-500">{label}</p>

        <p className="mt-1 text-sm font-medium text-slate-200 truncate">
          {value}
        </p>
      </div>
    </div>
  );
}
