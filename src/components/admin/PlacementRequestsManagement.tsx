import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { LeadStatus, StudentRegistration, UploadedDocFile } from '../../types';
import {
  Search,
  Calendar,
  Eye,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  Briefcase,
  Edit2,
  Download,
  FileCheck,
  Phone,
  MessageCircle,
} from 'lucide-react';

const STATUS_META: Record<
  'New Query' | 'Completed',
  { label: string; badgeClass: string }
> = {
  'New Query': {
    label: 'New Request',
    badgeClass: 'bg-blue-100 text-blue-800 border border-blue-200',
  },
  Completed: {
    label: 'Placed',
    badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  },
};

export const PlacementRequestsManagement: React.FC = () => {
  const {
    studentRegistrations,
    updateRegistrationStatus,
    updateRegistrationDetails,
    deleteRegistration,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'all' | 'New Query' | 'Completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedRequest, setSelectedRequest] =
    useState<StudentRegistration | null>(null);
  const [placementModalReq, setPlacementModalReq] =
    useState<StudentRegistration | null>(null);
  const [placementForm, setPlacementForm] = useState({
    company: '',
    role: '',
    sendImmediately: true,
  });
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [editDetailsForm, setEditDetailsForm] = useState({
    name: '',
    fathersName: '',
    phone: '',
    qualification: '',
  });

  const placementRequests = useMemo(() => {
    return studentRegistrations.filter(
      (reg) =>
        reg.placement === 'Job + Internship Placement' ||
        reg.registrationNumber?.startsWith('PLC-')
    );
  }, [studentRegistrations]);

  const counts = useMemo(() => {
    return placementRequests.reduce(
      (acc, req) => {
        acc.all += 1;
        if (req.status === 'Completed') acc.Completed += 1;
        else acc['New Query'] += 1;
        return acc;
      },
      { all: 0, 'New Query': 0, Completed: 0 }
    );
  }, [placementRequests]);

  const getFathersName = (req: StudentRegistration) => {
    if (req.fathersName) return req.fathersName;
    if (req.college?.startsWith('Father:')) {
      return req.college.replace(/^Father:\s*/i, '').trim();
    }
    return '—';
  };

  const filteredRequests = useMemo(() => {
    return placementRequests.filter((req) => {
      const normalizedStatus = req.status === 'Completed' ? 'Completed' : 'New Query';
      if (activeTab !== 'all' && normalizedStatus !== activeTab) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const fathersName = getFathersName(req).toLowerCase();
        const matchesText =
          req.name.toLowerCase().includes(q) ||
          fathersName.includes(q) ||
          (req.phone || '').toLowerCase().includes(q) ||
          (req.qualification || '').toLowerCase().includes(q) ||
          (req.placedCompany || '').toLowerCase().includes(q) ||
          (req.placedRole || '').toLowerCase().includes(q) ||
          (req.registrationNumber || '').toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (startDate || endDate) {
        const reqDate = new Date(req.submittedAt).toISOString().split('T')[0];
        if (startDate && reqDate < startDate) return false;
        if (endDate && reqDate > endDate) return false;
      }

      return true;
    });
  }, [placementRequests, activeTab, searchQuery, startDate, endDate]);

  const clearFilters = () => {
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setActiveTab('all');
  };

  const openPlacementModal = (req: StudentRegistration) => {
    setPlacementModalReq(req);
    setPlacementForm({
      company: req.placedCompany || '',
      role: req.placedRole || '',
      sendImmediately: true,
    });
  };

  const getCongratulationWhatsAppUrl = (
    req: StudentRegistration,
    companyOverride?: string,
    roleOverride?: string
  ) => {
    if (!req.phone) return '#';
    let digits = req.phone.replace(/\D/g, '');
    if (digits.length === 10) digits = `91${digits}`;

    const companyName = (companyOverride ?? req.placedCompany ?? 'the company').trim() || 'the company';
    const positionName = (roleOverride ?? req.placedRole ?? 'your new position').trim() || 'your new position';

    const message = `Congratulations ${req.name}! 🎉\n\nWe are thrilled to congratulate you on your placement at *${companyName}* for the position of *${positionName}*. Wishing you a successful career ahead!\n\nBest regards,\nA2Z Placement Cell`;

    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  };

  const handleStatusChange = (id: string, newStatus: 'New Query' | 'Completed') => {
    if (newStatus === 'Completed') {
      updateRegistrationStatus(id, 'Completed' as LeadStatus);
      const target = placementRequests.find((r) => r.id === id);
      if (target) {
        openPlacementModal({ ...target, status: 'Completed' });
      }
      return;
    }
    updateRegistrationStatus(id, newStatus as LeadStatus);
    showToast(
      `Placement status updated to ${STATUS_META[newStatus].label}`,
      'success'
    );
  };

  const handleSavePlacementDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!placementModalReq) return;
    const companyTrim = placementForm.company.trim();
    const roleTrim = placementForm.role.trim();
    if (!companyTrim) {
      showToast('Please enter the company name', 'error');
      return;
    }
    if (!roleTrim) {
      showToast('Please enter the role / position', 'error');
      return;
    }

    updateRegistrationStatus(placementModalReq.id, 'Completed' as LeadStatus);
    updateRegistrationDetails(placementModalReq.id, {
      placedCompany: companyTrim,
      placedRole: roleTrim,
    });

    if (selectedRequest?.id === placementModalReq.id) {
      setSelectedRequest({
        ...selectedRequest,
        status: 'Completed',
        placedCompany: companyTrim,
        placedRole: roleTrim,
      });
    }

    showToast(`Marked ${placementModalReq.name} as Placed at ${companyTrim} (${roleTrim})`, 'success');

    if (placementForm.sendImmediately && placementModalReq.phone) {
      const waUrl = getCongratulationWhatsAppUrl(placementModalReq, companyTrim, roleTrim);
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }

    setPlacementModalReq(null);
  };

  const handleDelete = (id: string) => {
    deleteRegistration(id);
    if (selectedRequest?.id === id) setSelectedRequest(null);
    showToast('Placement request deleted', 'success');
  };

  const handleStartEditDetails = (req: StudentRegistration) => {
    setEditDetailsForm({
      name: req.name || '',
      fathersName: getFathersName(req) === '—' ? '' : getFathersName(req),
      phone: req.phone || '',
      qualification: req.qualification || '',
    });
    setIsEditingDetails(true);
  };

  const handleSaveEditedDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    if (!editDetailsForm.name.trim()) {
      showToast('Full name is required', 'error');
      return;
    }

    const updatedFields: Partial<StudentRegistration> = {
      name: editDetailsForm.name.trim(),
      fathersName: editDetailsForm.fathersName.trim(),
      phone: editDetailsForm.phone.trim(),
      qualification: editDetailsForm.qualification.trim(),
      college: `Father: ${editDetailsForm.fathersName.trim() || '—'}`,
    };

    updateRegistrationDetails(selectedRequest.id, updatedFields);
    setSelectedRequest({
      ...selectedRequest,
      ...updatedFields,
      submittedAt: selectedRequest.submittedAt,
    });
    setIsEditingDetails(false);
  };

  const getTelUrl = (phone?: string) => {
    if (!phone) return '#';
    return `tel:${phone.replace(/[^\d+]/g, '')}`;
  };

  const getWhatsAppUrl = (phone?: string) => {
    if (!phone) return '#';
    let digits = phone.replace(/\D/g, '');
    if (digits.length === 10) digits = `91${digits}`;
    return `https://wa.me/${digits}`;
  };

  const renderDocChip = (doc: UploadedDocFile | undefined, label: string) => {
    if (!doc) {
      return <span className="text-xs text-slate-400">No {label}</span>;
    }
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 max-w-[180px]">
        <FileCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span className="truncate font-medium">{doc.name}</span>
        {doc.dataUrl && (
          <a
            href={doc.dataUrl}
            download={doc.name}
            className="text-blue-600 hover:text-blue-800 shrink-0"
            title={`Download ${doc.name}`}
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#071B49] via-[#0E2864] to-[#146EF5] rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/15 text-blue-100 border border-white/20 mb-1.5">
            Placement Cell
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Placement Requests Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90 mt-0.5">
            Track incoming placement applications, review uploaded certificates, and update candidate placement status.
          </p>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            key: 'all',
            title: 'Total Submissions',
            value: counts.all,
            accent: 'border-slate-400',
            icon: <Briefcase className="w-5 h-5 text-slate-600" />,
          },
          {
            key: 'New Query',
            title: 'New Requests',
            value: counts['New Query'],
            accent: 'border-blue-500',
            icon: <Clock className="w-5 h-5 text-blue-600" />,
          },
          {
            key: 'Completed',
            title: 'Placed',
            value: counts.Completed,
            accent: 'border-emerald-500',
            icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
          },
        ].map((card) => (
          <button
            key={card.key}
            onClick={() =>
              setActiveTab(card.key as 'all' | 'New Query' | 'Completed')
            }
            className={`text-left bg-white p-4 rounded-2xl shadow-sm border border-slate-200 border-l-4 ${card.accent} hover:shadow-md transition cursor-pointer flex items-center justify-between`}
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {card.title}
              </p>
              <p className="text-2xl font-black text-slate-900 mt-1">
                {card.value}
              </p>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-xl">{card.icon}</div>
          </button>
        ))}
      </div>

      {/* Filters Bar: Status Tabs + Text Search + Date Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              {
                id: 'New Query',
                label: `New Request (${counts['New Query']})`,
              },
              { id: 'Completed', label: `Placed (${counts.Completed})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name, father's name, phone, qualification, Reg No..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-500">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-500">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
        </div>

        {(searchQuery || startDate || endDate || activeTab !== 'all') && (
          <div className="flex justify-end">
            <button
              onClick={clearFilters}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
                <th className="p-4">Reg No &amp; Date</th>
                <th className="p-4">Applicant</th>
                <th className="p-4">Phone No</th>
                <th className="p-4">Father&apos;s Name</th>
                <th className="p-4">Qualification</th>
                <th className="p-4">Uploaded Documents</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    No placement requests found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const currentStatus =
                    req.status === 'Completed' ? 'Completed' : 'New Query';
                  return (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-4">
                        <div className="font-mono text-xs font-bold text-slate-800">
                          {req.registrationNumber || req.id}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {new Date(req.submittedAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-slate-900">{req.name}</div>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        {req.phone ? (
                          <div className="space-y-1.5">
                            <div className="font-mono text-xs font-bold text-slate-900">
                              {req.phone}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <a
                                href={getTelUrl(req.phone)}
                                className="inline-flex items-center justify-center p-1.5 text-white bg-blue-600 hover:bg-blue-700 rounded-md transition"
                                title={`Call ${req.phone}`}
                                aria-label={`Call ${req.phone}`}
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                              <a
                                href={getWhatsAppUrl(req.phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center p-1.5 text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition"
                                title={`WhatsApp ${req.phone}`}
                                aria-label={`WhatsApp ${req.phone}`}
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="p-4 text-slate-700">
                        <div className="font-medium text-slate-900">
                          {getFathersName(req)}
                        </div>
                      </td>
                      <td className="p-4 text-slate-700 font-semibold text-xs">
                        {req.qualification || '—'}
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col gap-1">
                          {renderDocChip(req.certificateSummer1, 'Resume')}
                          {renderDocChip(req.certificateSummer2, 'A2z Internship Certificate')}
                        </div>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            STATUS_META[currentStatus].badgeClass
                          }`}
                        >
                          {STATUS_META[currentStatus].label}
                        </span>
                        {currentStatus === 'Completed' && (req.placedCompany || req.placedRole) && (
                          <div className="text-[11px] text-slate-600 mt-1 font-medium">
                            {req.placedCompany || '—'}{req.placedRole ? ` • ${req.placedRole}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right space-x-2 whitespace-nowrap">
                        <select
                          value={currentStatus}
                          onChange={(e) =>
                            handleStatusChange(
                              req.id,
                              e.target.value as 'New Query' | 'Completed'
                            )
                          }
                          className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white cursor-pointer"
                        >
                          <option value="New Query">New Request</option>
                          <option value="Completed">Placed</option>
                        </select>
                        {currentStatus === 'Completed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openPlacementModal(req)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg cursor-pointer"
                              title="Set or Edit Placed Company & Role"
                            >
                              <Briefcase className="w-3.5 h-3.5" />
                              <span>Company &amp; Role</span>
                            </button>
                            {req.phone && (
                              <a
                                href={getCongratulationWhatsAppUrl(req)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                                title="Send Congratulation Message on WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Congratulate</span>
                              </a>
                            )}
                          </>
                        )}
                        <button
                          onClick={() => { setIsEditingDetails(false); setSelectedRequest(req); }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                        <button
                          onClick={() => handleDelete(req.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-black text-slate-900">
                Placement Details ({selectedRequest.registrationNumber})
              </h3>
              <button
                onClick={() => { setIsEditingDetails(false); setSelectedRequest(null); }}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Full Name
                </span>
                <span className="font-bold text-slate-900">
                  {selectedRequest.name}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Father&apos;s Name
                </span>
                <span className="font-bold text-slate-900">
                  {getFathersName(selectedRequest)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Phone No
                </span>
                <span className="font-mono font-medium text-slate-800">
                  {selectedRequest.phone || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Qualification
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.qualification || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Placed Company
                </span>
                <span className="font-bold text-slate-900">
                  {selectedRequest.placedCompany || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Role / Position
                </span>
                <span className="font-bold text-slate-900">
                  {selectedRequest.placedRole || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Submitted At
                </span>
                <span className="font-medium text-slate-800">
                  {new Date(selectedRequest.submittedAt).toLocaleString()}
                </span>
              </div>
              {isEditingDetails && (
                <form
                  onSubmit={handleSaveEditedDetails}
                  className="col-span-2 mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Edit Placement Details (Submitted Time Kept Unchanged)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Full Name</label>
                      <input
                        type="text"
                        value={editDetailsForm.name}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, name: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Father&apos;s Name</label>
                      <input
                        type="text"
                        value={editDetailsForm.fathersName}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, fathersName: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Phone No</label>
                      <input
                        type="text"
                        value={editDetailsForm.phone}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, phone: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Qualification</label>
                      <input
                        type="text"
                        value={editDetailsForm.qualification}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, qualification: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingDetails(false)}
                      className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Save Details
                    </button>
                  </div>
                </form>
              )}
              <div className="col-span-2 space-y-2">
                <span className="text-slate-500 block text-xs font-semibold">
                  Submitted Internship Documents
                </span>
                <div className="flex flex-wrap gap-2">
                  {renderDocChip(selectedRequest.certificateSummer1, 'Resume')}
                  {renderDocChip(selectedRequest.certificateSummer2, 'A2z Internship Certificate')}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t">
              {!isEditingDetails && (
                <button
                  type="button"
                  onClick={() => handleStartEditDetails(selectedRequest)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer transition bg-slate-800 hover:bg-slate-900 text-white"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </button>
              )}
              <button
                onClick={() => { setIsEditingDetails(false); setSelectedRequest(null); }}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Placed Company & Role + Congratulation Message Modal */}
      {placementModalReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSavePlacementDetails}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Placement Details — {placementModalReq.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Enter the company name and role to include in the congratulation message.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlacementModalReq(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Company Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TCS, Infosys, Wipro..."
                  value={placementForm.company}
                  onChange={(e) =>
                    setPlacementForm({ ...placementForm, company: e.target.value })
                  }
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Role / Position <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Frontend Developer, Trainee Engineer..."
                  value={placementForm.role}
                  onChange={(e) =>
                    setPlacementForm({ ...placementForm, role: e.target.value })
                  }
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-950 space-y-1">
                <span className="font-bold block">Congratulation Message Preview:</span>
                <p className="whitespace-pre-line leading-relaxed">
                  Congratulations {placementModalReq.name}! 🎉{'\n\n'}We are thrilled to congratulate you on your placement at *{placementForm.company.trim() || '[Company Name]'}* for the position of *{placementForm.role.trim() || '[Role / Position]'}*. Wishing you a successful career ahead!
                </p>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={placementForm.sendImmediately}
                  onChange={(e) =>
                    setPlacementForm({
                      ...placementForm,
                      sendImmediately: e.target.checked,
                    })
                  }
                  className="rounded border-slate-300 text-emerald-600"
                />
                <span>Open WhatsApp congratulation message upon saving</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setPlacementModalReq(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Save &amp; Prepare Message</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
