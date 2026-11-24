import { useCallback, useEffect, useState } from 'react';
import { AuthCard } from './components/AuthCard';
import { AuthorityCommandCenter } from './components/AuthorityCommandCenter';
import { CitizenPortal } from './components/CitizenPortal';
import { EvidenceModal } from './components/EvidenceModal';
import { TopNav } from './components/TopNav';
import {
  API_BASE_URL as SERVICE_API_BASE_URL,
  addComplaintComment,
  deleteCommentOfficialReply,
  fetchComplaints,
  replyToComplaintComment,
  submitComplaint,
  updateComplaintStatus,
} from './services/complaintsApi';
import type {
  AuthUser,
  CommentSubmissionInput,
  ComplaintRecord,
  ComplaintStatus,
  ComplaintSubmissionInput,
  OfficialReplyInput,
  TriageReceipt,
} from './types/complaint';

export const API_BASE_URL = 'http://127.0.0.1:8000';

const AUTH_SESSION_KEY = 'nagarsheba_auth_session_v1';

function loadStoredSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (
      parsed &&
      typeof parsed.name === 'string' &&
      (parsed.role === 'citizen' || parsed.role === 'officer')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    loadStoredSession()
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [isLoadingComplaints, setIsLoadingComplaints] = useState(true);
  const [latestReceipt, setLatestReceipt] = useState<TriageReceipt | null>(null);
  const [evidenceComplaint, setEvidenceComplaint] = useState<ComplaintRecord | null>(
    null
  );

  const loadComplaints = useCallback(async () => {
    setIsLoadingComplaints(true);
    try {
      const result = await fetchComplaints();
      setComplaints(result.complaints);
    } finally {
      setIsLoadingComplaints(false);
    }
  }, []);

  useEffect(() => {
    void SERVICE_API_BASE_URL;
    void loadComplaints();
  }, [loadComplaints]);

  const persistSession = (user: AuthUser | null) => {
    try {
      if (user) {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(AUTH_SESSION_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    persistSession(user);
    setIsAuthModalOpen(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setLatestReceipt(null);
    persistSession(null);
    setIsAuthModalOpen(false);
  };

  const canGoBack = Boolean(evidenceComplaint || isAuthModalOpen || currentUser);

  const handleGoBack = () => {
    if (evidenceComplaint) {
      setEvidenceComplaint(null);
      return;
    }
    if (isAuthModalOpen) {
      setIsAuthModalOpen(false);
      return;
    }
    if (currentUser) {
      handleLogout();
    }
  };

  const handleSubmitReport = async (input: ComplaintSubmissionInput) => {
    const attributedInput: ComplaintSubmissionInput = {
      ...input,
      submitted_by: currentUser?.name ?? input.submitted_by ?? 'Verified Citizen',
    };
    const result = await submitComplaint(attributedInput);
    setLatestReceipt(result.receipt);
    setComplaints(result.complaints);
  };

  const handleUpdateStatus = async (id: string, status: ComplaintStatus) => {
    const result = await updateComplaintStatus(id, status);
    setComplaints(result.complaints);
    if (result.updated && latestReceipt?.complaint.id === id) {
      setLatestReceipt({
        ...latestReceipt,
        complaint: result.updated,
      });
    }
  };

  const handleAddComment = async (id: string, input: CommentSubmissionInput) => {
    const attributedComment: CommentSubmissionInput = {
      author: currentUser?.name ?? input.author,
      text: input.text,
    };
    const result = await addComplaintComment(id, attributedComment);
    setComplaints(result.complaints);
    if (result.updated && latestReceipt?.complaint.id === id) {
      setLatestReceipt({
        ...latestReceipt,
        complaint: result.updated,
      });
    }
  };

  const handleReplyComment = async (
    complaintId: string,
    commentId: string,
    input: OfficialReplyInput
  ) => {
    const result = await replyToComplaintComment(complaintId, commentId, input);
    setComplaints(result.complaints);
    if (result.updated && latestReceipt?.complaint.id === complaintId) {
      setLatestReceipt({
        ...latestReceipt,
        complaint: result.updated,
      });
    }
  };

  const handleDeleteReply = async (complaintId: string, commentId: string) => {
    const result = await deleteCommentOfficialReply(complaintId, commentId);
    setComplaints(result.complaints);
    if (result.updated && latestReceipt?.complaint.id === complaintId) {
      setLatestReceipt({
        ...latestReceipt,
        complaint: result.updated,
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopNav
        currentUser={currentUser}
        canGoBack={canGoBack}
        onBack={handleGoBack}
        onOpenLogin={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {!currentUser ? (
          <AuthCard initialTab="citizen" onLoginSuccess={handleLoginSuccess} />
        ) : currentUser.role === 'officer' ? (
          <AuthorityCommandCenter
            currentUser={currentUser}
            complaints={complaints}
            isLoadingComplaints={isLoadingComplaints}
            onUpdateStatus={handleUpdateStatus}
            onReplyComment={handleReplyComment}
            onDeleteReply={handleDeleteReply}
            onInspectEvidence={(complaint) => setEvidenceComplaint(complaint)}
          />
        ) : (
          <CitizenPortal
            currentUser={currentUser}
            complaints={complaints}
            isLoadingComplaints={isLoadingComplaints}
            latestReceipt={latestReceipt}
            onSubmitReport={handleSubmitReport}
            onAddComment={handleAddComment}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>NagarSheba AI · Smart Urban Civic Complaint Triage</span>
          <span>CivicSphere AI · Bangladesh Municipal Operations</span>
        </div>
      </footer>

      {isAuthModalOpen && !currentUser && (
        <AuthCard
          isModal
          initialTab="citizen"
          onClose={() => setIsAuthModalOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      <EvidenceModal
        complaint={evidenceComplaint}
        onClose={() => setEvidenceComplaint(null)}
      />
    </div>
  );
}
