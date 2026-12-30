import { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Mail,
  Send,
  Users,
} from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  PageHeader,
} from '../components/UI';
import {
  extractErrorMessage,
  networkService,
  profileService,
} from '../services/api';

const MESSAGE_TYPES = [
  { value: 'linkedin_connect', label: 'LinkedIn Connection Request' },
  { value: 'linkedin_dm', label: 'LinkedIn Direct Message' },
  { value: 'referral_email', label: 'Referral Request Email' },
  { value: 'recruiter_email', label: 'Recruiter Outreach Email' },
  { value: 'follow_up', label: 'Follow-Up Message' },
];

export default function NetworkNavigatorPage() {
  const [company, setCompany] = useState('Razorpay');
  const [targetRole, setTargetRole] = useState('Full Stack Developer Intern');
  const [contactType, setContactType] = useState('');
  const [sharedContext, setSharedContext] = useState('B.Tech CSE (AI)');

  const [discovered, setDiscovered] = useState([]);
  const [savedContacts, setSavedContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messageType, setMessageType] = useState('referral_email');
  const [activeMessage, setActiveMessage] = useState(null);

  const [loadingInit, setLoadingInit] = useState(true);
  const [discovering, setDiscovering] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [checkingSmtp, setCheckingSmtp] = useState(false);
  const [smtpInfo, setSmtpInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadSaved = async () => {
    const res = await networkService.listContacts();
    setSavedContacts(res.results || []);
  };

  useEffect(() => {
    let active = true;
    Promise.allSettled([profileService.get(), networkService.listContacts()])
      .then(([profRes, contactsRes]) => {
        if (!active) return;
        if (profRes.status === 'fulfilled' && profRes.value.preferred_roles?.length) {
          setTargetRole(profRes.value.preferred_roles[0]);
        }
        if (contactsRes.status === 'fulfilled') {
          setSavedContacts(contactsRes.value.results || []);
        }
      })
      .finally(() => active && setLoadingInit(false));
    return () => {
      active = false;
    };
  }, []);

  const handleDiscover = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setDiscovering(true);
    try {
      const data = await networkService.discover({
        company: company.trim(),
        target_role: targetRole.trim(),
        contact_type: contactType,
        shared_context: sharedContext.trim(),
      });
      setDiscovered(data.contacts || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to discover contacts.'));
    } finally {
      setDiscovering(false);
    }
  };

  const handleSaveAndSelect = async (contact) => {
    setError('');
    try {
      const saved = await networkService.saveContact(contact);
      setSelectedContact(saved);
      await loadSaved();
      setSuccess(`Saved ${saved.name} to your Network Navigator contacts.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save contact.'));
    }
  };

  const handleGenerateMessage = async () => {
    if (!selectedContact) return;
    setGenerating(true);
    setError('');
    setSuccess('');
    try {
      const msg = await networkService.generateMessage({
        contact_id: selectedContact.id,
        target_role: targetRole.trim(),
        message_type: messageType,
      });
      setActiveMessage(msg);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate outreach message.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!activeMessage) return;
    const text = activeMessage.subject
      ? `Subject: ${activeMessage.subject}\n\n${activeMessage.body}`
      : activeMessage.body;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendApproved = async (mode) => {
    if (!activeMessage || sending) return;
    setSending(true);
    setError('');
    setSuccess('');
    try {
      const res = await networkService.sendMessage(activeMessage.id, {
        recipient_email: activeMessage.recipient_email,
        subject: activeMessage.subject,
        body: activeMessage.body,
        mode,
      });
      setActiveMessage(res.message);
      await loadSaved();
      if (mode === 'email') {
        const msgId = res.delivery?.message_id ? ` (Message-ID: ${res.delivery.message_id})` : '';
        setSuccess(
          `Accepted by ${res.delivery?.smtp_host || 'SMTP server'}${msgId}. ${res.delivery?.note || ''}`
        );
      } else {
        setSuccess('Message marked as sent. Contact updated.');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  const handleCheckSmtp = async () => {
    setCheckingSmtp(true);
    setError('');
    try {
      const statusData = await networkService.smtpStatus();
      setSmtpInfo(statusData);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to verify SMTP status.'));
    } finally {
      setCheckingSmtp(false);
    }
  };

  const handleContactUpdate = async (id, patch) => {
    try {
      await networkService.updateContact(id, patch);
      await loadSaved();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update contact follow-up.'));
    }
  };

  if (loadingInit) return <LoadingSpinner label="Loading Network Navigator..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Network Navigator"
        description="Identify relevant contacts, draft personalized referral/recruiter messages, and track follow-ups."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleCheckSmtp}
              disabled={checkingSmtp}
            >
              {checkingSmtp ? 'Checking SMTP...' : 'Verify Gmail SMTP'}
            </Button>
            <Badge tone="amber">Curated Demo Contacts — Ethical Outreach</Badge>
          </div>
        }
      />

      {smtpInfo && (
        <Alert type={smtpInfo.connected ? 'success' : 'error'}>
          {smtpInfo.connected
            ? `SMTP connected: ${smtpInfo.smtp_host}:${smtpInfo.smtp_port} (Sender: ${smtpInfo.sender})`
            : smtpInfo.error || 'SMTP is not connected.'}
        </Alert>
      )}

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <Card className="p-4 sm:p-6 rounded-[24px] border-[#EAEAEA]">
        <form onSubmit={handleDiscover} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1.5">
              Target Company *
            </label>
            <input
              type="text"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full rounded-[16px] border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1.5">
              Desired Job Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-[16px] border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1.5">
              Contact Type
            </label>
            <select
              value={contactType}
              onChange={(e) => setContactType(e.target.value)}
              className="w-full rounded-[16px] border border-[#EAEAEA] bg-white px-3 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
            >
              <option value="">All Roles</option>
              <option value="Recruiter">Recruiter</option>
              <option value="Employee">Employee</option>
              <option value="Alumni">Alumni</option>
              <option value="Hiring Manager">Hiring Manager</option>
            </select>
          </div>
          <Button type="submit" disabled={discovering} className="w-full md:w-auto rounded-[14px]">
            <Users className="w-4 h-4" />
            {discovering ? 'Searching...' : 'Find Contacts'}
          </Button>
        </form>
        <div className="mt-3">
          <input
            type="text"
            value={sharedContext}
            onChange={(e) => setSharedContext(e.target.value)}
            placeholder="Optional shared college, skills, or interests"
            className="w-full rounded-[16px] border border-[#EAEAEA] px-3.5 py-2 text-xs focus:border-[#287A3D] focus:outline-none"
          />
        </div>
      </Card>

      {discovered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {discovered.map((c, i) => (
            <Card key={i} className="p-5 rounded-[24px] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#171717]">{c.name}</h3>
                    <p className="text-xs font-medium text-[#287A3D]">
                      {c.job_title} • {c.company}
                    </p>
                  </div>
                  <Badge tone="amber">Demo Contact</Badge>
                </div>
                {c.shared_connection && (
                  <p className="text-xs text-[#171717] mt-2">
                    <strong>Shared:</strong> {c.shared_connection}
                  </p>
                )}
                <p className="text-xs text-[#858585] mt-1">{c.relevance_reason}</p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleSaveAndSelect(c)}
                className="rounded-[14px]"
              >
                <BookmarkPlus className="w-4 h-4" /> Save & Draft Message
              </Button>
            </Card>
          ))}
        </div>
      )}

      {selectedContact && (
        <Card className="p-4 sm:p-6 rounded-[24px] space-y-4">
          <div className="bg-[#111A14] text-white rounded-[20px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#A7F36B] font-semibold uppercase">Selected Contact</p>
              <h3 className="text-base font-bold mt-0.5 break-words">
                {selectedContact.name} — {selectedContact.company}
              </h3>
              <p className="text-xs text-white/75">{selectedContact.job_title}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <select
                value={messageType}
                onChange={(e) => setMessageType(e.target.value)}
                className="w-full sm:w-auto rounded-[14px] bg-white text-[#171717] px-3 py-2 text-xs font-medium min-h-[40px]"
              >
                {MESSAGE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                onClick={handleGenerateMessage}
                disabled={generating}
                className="w-full sm:w-auto"
              >
                <Mail className="w-4 h-4" />
                {generating ? 'Drafting...' : 'Generate Message'}
              </Button>
            </div>
          </div>

          {activeMessage && (
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#171717] mb-1">
                    Recipient Email
                  </label>
                  <input
                    type="email"
                    value={activeMessage.recipient_email || ''}
                    onChange={(e) =>
                      setActiveMessage({ ...activeMessage, recipient_email: e.target.value })
                    }
                    className="w-full rounded-[16px] border border-[#EAEAEA] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#171717] mb-1">
                    Subject (for Emails)
                  </label>
                  <input
                    type="text"
                    value={activeMessage.subject || ''}
                    onChange={(e) =>
                      setActiveMessage({ ...activeMessage, subject: e.target.value })
                    }
                    className="w-full rounded-[16px] border border-[#EAEAEA] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Message Body (Editable)
                </label>
                <textarea
                  rows={6}
                  value={activeMessage.body}
                  onChange={(e) => setActiveMessage({ ...activeMessage, body: e.target.value })}
                  className="w-full rounded-[16px] border border-[#EAEAEA] p-3 text-sm"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                <Badge tone={activeMessage.status === 'sent' ? 'lime' : 'amber'}>
                  Status: {activeMessage.status}
                </Badge>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <Button type="button" variant="secondary" size="sm" onClick={handleCopy} className="w-full sm:w-auto">
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={sending}
                    onClick={() => handleSendApproved('manual')}
                    className="w-full sm:w-auto"
                  >
                    Mark as Sent
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={sending}
                    onClick={() => handleSendApproved('email')}
                    className="w-full sm:w-auto"
                  >
                    <Send className="w-4 h-4" />
                    {sending ? 'Sending...' : 'Approve & Send Email'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      <Card className="p-4 sm:p-6 rounded-[24px]">
        <h3 className="text-base font-bold text-[#171717] mb-3">
          Saved Contacts & Follow-Up Tracker
        </h3>
        {savedContacts.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No saved contacts yet"
            description="Search for contacts above and save them to manage outreach and follow-ups."
          />
        ) : (
          <>
            {/* Mobile stacked cards */}
            <div className="md:hidden space-y-3">
              {savedContacts.map((c) => (
                <div key={c.id} className="p-4 rounded-[16px] bg-[#F7F7F7] border border-[#EAEAEA] space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#171717] truncate">{c.name}</p>
                      <p className="text-xs text-[#858585] truncate">{c.job_title} • {c.company}</p>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedContact(c)}
                    >
                      Draft
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={c.status}
                      onChange={(e) => handleContactUpdate(c.id, { status: e.target.value })}
                      aria-label={`Status for ${c.name}`}
                      className="w-full rounded-lg border border-[#EAEAEA] px-2.5 py-2 text-xs bg-white min-h-[40px]"
                    >
                      <option value="saved">Saved</option>
                      <option value="contacted">Contacted</option>
                      <option value="replied">Replied</option>
                      <option value="follow_up_due">Follow-Up Due</option>
                    </select>
                    <input
                      type="date"
                      value={c.follow_up_date || ''}
                      aria-label={`Follow-up date for ${c.name}`}
                      onChange={(e) =>
                        handleContactUpdate(c.id, {
                          follow_up_date: e.target.value || null,
                        })
                      }
                      className="w-full rounded-lg border border-[#EAEAEA] px-2.5 py-2 text-xs bg-white min-h-[40px]"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop/Tablet table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-[#EAEAEA] text-sm">
              <thead className="bg-[#F7F7F7] text-left text-xs font-semibold text-[#858585] uppercase">
                <tr>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Follow-Up Date</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA]">
                {savedContacts.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#171717]">{c.name}</p>
                      <p className="text-xs text-[#858585]">{c.job_title}</p>
                    </td>
                    <td className="px-4 py-3 text-[#171717]">{c.company}</td>
                    <td className="px-4 py-3">
                      <select
                        value={c.status}
                        onChange={(e) => handleContactUpdate(c.id, { status: e.target.value })}
                        className="rounded-lg border border-[#EAEAEA] px-2 py-1 text-xs bg-white"
                      >
                        <option value="saved">Saved</option>
                        <option value="contacted">Contacted</option>
                        <option value="replied">Replied</option>
                        <option value="follow_up_due">Follow-Up Due</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="date"
                        value={c.follow_up_date || ''}
                        onChange={(e) =>
                          handleContactUpdate(c.id, {
                            follow_up_date: e.target.value || null,
                          })
                        }
                        className="rounded-lg border border-[#EAEAEA] px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedContact(c)}
                      >
                        Draft
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
