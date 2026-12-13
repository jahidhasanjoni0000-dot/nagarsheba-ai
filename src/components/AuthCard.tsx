import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { AuthUser, Department } from '../types/complaint';

type AuthTab = 'citizen' | 'officer';
type CitizenAuthMode = 'login' | 'register';

interface StoredCitizenAccount {
  id: string;
  name: string;
  identifier: string;
  nid?: string;
  password: string;
}

const CITIZEN_ACCOUNTS_KEY = 'nagarsheba_citizen_accounts_v1';

const DEPARTMENTS: Department[] = [
  'WASA',
  'City Corporation',
  'Roads & Highways',
  'DESCO',
];

function loadCitizenAccounts(): StoredCitizenAccount[] {
  try {
    const raw = localStorage.getItem(CITIZEN_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredCitizenAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCitizenAccounts(accounts: StoredCitizenAccount[]): void {
  try {
    localStorage.setItem(CITIZEN_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

function isValidBdPhoneOrEmail(value: string): boolean {
  const cleaned = value.replace(/[\s-]+/g, '');
  const isBdPhone = /^(?:\+?88)?01[3-9]\d{8}$/.test(cleaned);
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
  return isBdPhone || isEmail;
}

function isValidNidNumber(value: string): boolean {
  const digits = value.replace(/[\s-]+/g, '');
  return /^(\d{10}|\d{13}|\d{17})$/.test(digits);
}

interface AuthCardProps {
  initialTab?: AuthTab;
  noticeMessage?: string | null;
  isModal?: boolean;
  onClose?: () => void;
  onLoginSuccess: (user: AuthUser) => void;
}

export function AuthCard({
  initialTab = 'citizen',
  noticeMessage = null,
  isModal = false,
  onClose,
  onLoginSuccess,
}: AuthCardProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab);
  const [citizenMode, setCitizenMode] = useState<CitizenAuthMode>('login');

  // Citizen fields
  const [fullName, setFullName] = useState('');
  const [citizenIdentifier, setCitizenIdentifier] = useState('');
  const [citizenNid, setCitizenNid] = useState('');
  const [citizenPassword, setCitizenPassword] = useState('');
  const [showCitizenPassword, setShowCitizenPassword] = useState(false);

  // Officer fields
  const [officerIdentifier, setOfficerIdentifier] = useState('officer@dncc.gov.bd');
  const [officerDepartment, setOfficerDepartment] =
    useState<Department>('City Corporation');
  const [officerPasscode, setOfficerPasscode] = useState('');
  const [showOfficerPasscode, setShowOfficerPasscode] = useState(false);

  const [error, setError] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
    setError('');
    setShowCitizenPassword(false);
    setShowOfficerPasscode(false);
  }, [initialTab]);

  useEffect(() => {
    if (!isModal || !onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModal, onClose]);

  const handleCitizenSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanIdentifier = citizenIdentifier.trim();
    const cleanPassword = citizenPassword.trim();
    const cleanName = fullName.trim();
    const cleanNid = citizenNid.trim();

    if (!cleanIdentifier || !isValidBdPhoneOrEmail(cleanIdentifier)) {
      setError(
        'Please enter a valid 11-digit BD mobile number (01XXXXXXXXX) or email address.'
      );
      return;
    }
    if (cleanPassword.length < 4) {
      setError('Please enter a password (at least 4 characters).');
      return;
    }

    const accounts = loadCitizenAccounts();
    const normalizedId = cleanIdentifier.toLowerCase();

    if (citizenMode === 'register') {
      if (cleanName.length < 3) {
        setError('Please enter your full name (at least 3 characters).');
        return;
      }

      if (cleanNid && !isValidNidNumber(cleanNid)) {
        setError('NID must be 10, 13, or 17 digits (or leave blank if unavailable).');
        return;
      }

      const duplicate = accounts.find(
        (acc) => acc.identifier.toLowerCase() === normalizedId
      );
      if (duplicate) {
        setError('An account with this Phone/Email already exists. Please switch to Sign In.');
        return;
      }

      const newAccount: StoredCitizenAccount = {
        id: cleanNid
          ? `NID-${cleanNid.slice(-4)}-${Date.now().toString(36).toUpperCase()}`
          : `CIT-${Date.now().toString(36).toUpperCase()}`,
        name: cleanName,
        identifier: cleanIdentifier,
        nid: cleanNid || undefined,
        password: cleanPassword,
      };
      saveCitizenAccounts([...accounts, newAccount]);
      setError('');
      onLoginSuccess({
        id: newAccount.id,
        name: newAccount.name,
        identifier: newAccount.identifier,
        role: 'citizen',
      });
      return;
    }

    // Sign In mode
    const matched = accounts.find(
      (acc) =>
        acc.identifier.toLowerCase() === normalizedId &&
        acc.password === cleanPassword
    );
    if (!matched) {
      setError(
        'Invalid credentials. Please check your Phone/Email and password, or register a new Citizen account.'
      );
      return;
    }

    setError('');
    onLoginSuccess({
      id: matched.id,
      name: matched.name,
      identifier: matched.identifier,
      role: 'citizen',
    });
  };

  const handleOfficerSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanOfficerId = officerIdentifier.trim();
    if (!cleanOfficerId) {
      setError('Please enter your Municipal Officer ID or official email.');
      return;
    }
    if (officerPasscode.trim() !== 'admin123') {
      setError('Invalid municipal officer passcode. Please verify your credentials.');
      return;
    }

    const derivedName = cleanOfficerId.includes('@')
      ? `Officer ${cleanOfficerId.split('@')[0].replace(/[._-]+/g, ' ')}`
      : `Officer ${cleanOfficerId}`;

    setError('');
    onLoginSuccess({
      id: `OFF-${Date.now().toString(36).toUpperCase()}`,
      name: derivedName.replace(/\b\w/g, (ch) => ch.toUpperCase()),
      identifier: cleanOfficerId,
      role: 'officer',
      department: officerDepartment,
    });
  };

  const cardContent = (
    <div className="w-full max-w-lg bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg bg-[#0F172A] flex items-center justify-center shrink-0"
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
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
              NagarSheba AI Portal Access
            </h1>
            <p className="text-xs text-[#64748B] mt-0.5">
              Municipal Civic Triage &amp; Operations Authentication
            </p>
          </div>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Role Tabs */}
      <div className="px-6 pt-5">
        {noticeMessage && (
          <div className="mb-4 flex items-start gap-2.5 px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{noticeMessage}</span>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Select authentication role"
          className="grid grid-cols-2 p-1 bg-slate-100 border border-[#E2E8F0] rounded-lg gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'citizen'}
            onClick={() => {
              setActiveTab('citizen');
              setError('');
              setShowCitizenPassword(false);
            }}
            className={`py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'citizen'
                ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                : 'text-[#475569] hover:text-[#0F172A] border border-transparent'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Citizen Login / Register</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'officer'}
            onClick={() => {
              setActiveTab('officer');
              setError('');
              setShowOfficerPasscode(false);
            }}
            className={`py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'officer'
                ? 'bg-[#0F172A] text-white border border-[#0F172A]'
                : 'text-[#475569] hover:text-[#0F172A] border border-transparent'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Authority Officer Login</span>
          </button>
        </div>
      </div>

      {/* Tab Body */}
      <div className="p-6">
        {activeTab === 'citizen' ? (
          <form onSubmit={handleCitizenSubmit} className="space-y-4" noValidate>
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="text-xs font-medium text-[#475569]">
                {citizenMode === 'login'
                  ? 'Sign in to submit road hazards & post live updates'
                  : 'Create a verified Citizen account'}
              </span>
              <div className="inline-flex items-center p-0.5 bg-slate-100 border border-[#E2E8F0] rounded-md">
                <button
                  type="button"
                  onClick={() => {
                    setCitizenMode('login');
                    setError('');
                    setShowCitizenPassword(false);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    citizenMode === 'login'
                      ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                      : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCitizenMode('register');
                    setError('');
                    setShowCitizenPassword(false);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    citizenMode === 'register'
                      ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                      : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
                  }`}
                >
                  Register
                </button>
              </div>
            </div>

            {citizenMode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="citizen-full-name"
                    className="block text-sm font-medium text-[#0F172A] mb-1.5"
                  >
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="citizen-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="e.g., Rahim Ahmed"
                    className="w-full px-3.5 py-2.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="citizen-nid"
                    className="block text-sm font-medium text-[#0F172A] mb-1.5"
                  >
                    NID / Citizen ID{' '}
                    <span className="text-xs font-normal text-[#64748B]">
                      (Optional · Boosts Report Trust Score)
                    </span>
                  </label>
                  <div className="relative">
                    <BadgeCheck
                      className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="citizen-nid"
                      type="text"
                      inputMode="numeric"
                      value={citizenNid}
                      onChange={(e) => {
                        setCitizenNid(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="10, 13, or 17-digit National ID"
                      className="w-full pl-9 pr-3.5 py-2.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="citizen-identifier"
                className="block text-sm font-medium text-[#0F172A] mb-1.5"
              >
                Mobile Number / Email <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="citizen-identifier"
                  type="text"
                  value={citizenIdentifier}
                  onChange={(e) => {
                    setCitizenIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g., 01711000000 or rahim@citizen.bd"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="citizen-password"
                className="block text-sm font-medium text-[#0F172A] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="citizen-password"
                  type={showCitizenPassword ? 'text' : 'password'}
                  value={citizenPassword}
                  onChange={(e) => {
                    setCitizenPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-10 py-2.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowCitizenPassword((prev) => !prev)}
                  aria-label={showCitizenPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] focus:outline-none cursor-pointer"
                >
                  {showCitizenPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
              >
                {error}
              </div>
            )}

            <div className="pt-1">
              <button
                type="submit"
                className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] rounded-lg transition-colors cursor-pointer"
              >
                {citizenMode === 'register' ? (
                  <>
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Register &amp; Enter Citizen Portal</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Sign In to Citizen Portal</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleOfficerSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="officer-id-email"
                className="block text-sm font-medium text-[#0F172A] mb-1.5"
              >
                Officer ID / Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="officer-id-email"
                  type="text"
                  value={officerIdentifier}
                  onChange={(e) => {
                    setOfficerIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="officer@dncc.gov.bd"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="officer-department"
                className="block text-sm font-medium text-[#0F172A] mb-1.5"
              >
                Department
              </label>
              <div className="relative">
                <Building2
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="officer-department"
                  value={officerDepartment}
                  onChange={(e) => setOfficerDepartment(e.target.value as Department)}
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="officer-passcode-input"
                className="block text-sm font-medium text-[#0F172A] mb-1.5"
              >
                Passcode
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="officer-passcode-input"
                  type={showOfficerPasscode ? 'text' : 'password'}
                  value={officerPasscode}
                  onChange={(e) => {
                    setOfficerPasscode(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter municipal officer passcode"
                  className="w-full pl-9 pr-10 py-2.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowOfficerPasscode((prev) => !prev)}
                  aria-label={showOfficerPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] focus:outline-none cursor-pointer"
                >
                  {showOfficerPasscode ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
              >
                {error}
              </div>
            )}

            <div className="pt-1">
              <button
                type="submit"
                className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Sign In to Authority Command Center</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-label="NagarSheba AI Authentication"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        {cardContent}
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-9rem)] flex items-center justify-center py-6">
      {cardContent}
    </div>
  );
}
