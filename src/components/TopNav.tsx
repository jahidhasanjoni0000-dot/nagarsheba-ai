import { ArrowLeft, LogIn, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import type { AuthUser } from '../types/complaint';

interface TopNavProps {
  currentUser: AuthUser | null;
  canGoBack: boolean;
  onBack: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function TopNav({
  currentUser,
  canGoBack,
  onBack,
  onOpenLogin,
  onLogout,
}: TopNavProps) {
  const isOfficer = currentUser?.role === 'officer';

  return (
    <header className="sticky top-0 z-30 min-h-16 bg-[#0B1930] border-b border-[#162C51]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Back Button + Emblem + Brand + Badge */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label="Go back one step"
            title={canGoBack ? 'Go back' : 'At start screen'}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
              canGoBack
                ? 'bg-[#162C51] text-white border-[#1E3A6A] hover:bg-[#1D3761] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400'
                : 'bg-[#0F213E] text-slate-500 border-[#162C51] opacity-60 cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div
            className="w-8 h-8 rounded-lg bg-[#162C51] border border-[#1E3A6A] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-4 h-4 text-white"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 21h18" />
              <path d="M5 21V7l7-4 7 4v14" />
              <path d="M9 21v-6h6v6" />
              <path d="M12 7v4" />
            </svg>
          </div>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-base sm:text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
              NagarSheba AI
            </span>
            <span className="hidden lg:inline-flex items-center px-2.5 py-0.5 text-xs font-medium text-sky-200 bg-[#162C51] border border-[#1E3A6A] rounded-md whitespace-nowrap shrink-0">
              v1.0 • Smart Urban Triage
            </span>
          </div>
        </div>

        {/* Right: Strict Role-Isolated Indicator + Auth Session Controls */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {currentUser ? (
            <>
              <div
                aria-label="Active Portal View"
                className="inline-flex items-center p-1 bg-[#0F213E] border border-[#162C51] rounded-lg shrink-0"
              >
                {isOfficer ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md bg-[#162C51] text-white border border-[#24457A] whitespace-nowrap shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                    <span>Authority Command Center</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md bg-[#162C51] text-white border border-[#24457A] whitespace-nowrap shrink-0">
                    <UserCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                    <span>Citizen Portal</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 pl-1">
                <div className="hidden sm:flex items-center gap-2">
                  <span className="text-xs font-semibold text-white whitespace-nowrap">
                    {currentUser.name}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-md border whitespace-nowrap ${
                      isOfficer
                        ? 'bg-sky-900/60 text-sky-200 border-sky-700/60'
                        : 'bg-[#162C51] text-sky-200 border-[#24457A]'
                    }`}
                  >
                    {isOfficer ? 'Authority Officer' : 'Verified Citizen'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-100 hover:text-white bg-[#162C51] hover:bg-[#1D3761] border border-[#1E3A6A] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] border border-blue-500/40 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Login / Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
