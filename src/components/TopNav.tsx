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
    <header className="sticky top-0 z-30 min-h-16 bg-white border-b border-[#E2E8F0]">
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
                ? 'bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-slate-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]'
                : 'bg-[#F8FAFC] text-[#94A3B8] border-[#E2E8F0] opacity-60 cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div
            className="w-8 h-8 rounded-lg bg-[#0F172A] flex items-center justify-center shrink-0"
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
            <span className="text-base sm:text-lg font-semibold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0">
              NagarSheba AI
            </span>
            <span className="hidden lg:inline-flex items-center px-2 py-0.5 text-xs font-medium text-[#475569] bg-slate-100 border border-[#E2E8F0] rounded-md whitespace-nowrap shrink-0">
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
                className="inline-flex items-center p-1 bg-slate-100 border border-[#E2E8F0] rounded-lg shrink-0"
              >
                {isOfficer ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md bg-[#0F172A] text-white border border-[#0F172A] whitespace-nowrap shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Authority Command Center</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md bg-white text-[#0F172A] border border-[#E2E8F0] whitespace-nowrap shrink-0">
                    <UserCheck className="w-3.5 h-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
                    <span>Citizen Portal</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 pl-1">
                <div className="hidden sm:flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                    {currentUser.name}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-md border whitespace-nowrap ${
                      isOfficer
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {isOfficer ? 'Authority Officer' : 'Verified Citizen'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
