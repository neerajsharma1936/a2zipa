import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Certificate, LeadStatus, StudentRegistration } from '../../types';
import { CertificateModal } from '../common/CertificateModal';
import { getStoredPrograms } from '../../data/programsData';
import {
  Search,
  Calendar,
  Eye,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  UserCheck,
  FileText,
  Award,
  Phone,
  MessageCircle,
  Edit2,
} from 'lucide-react';

const STATUS_META: Record<
  LeadStatus,
  { label: string; badgeClass: string }
> = {
  'New Query': {
    label: 'New Request',
    badgeClass: 'bg-blue-100 text-blue-800 border border-blue-200',
  },
  Converted: {
    label: 'Converted',
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
  },
  Completed: {
    label: 'Completed',
    badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  },
};

export const AdmissionRequestsManagement: React.FC = () => {
  const {
    studentRegistrations,
    updateRegistrationStatus,
    updateRegistrationCourse,
    updateRegistrationDetails,
    deleteRegistration,
    allowCertificate,
    certificates,
    generateCertificate,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'all' | LeadStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedRequest, setSelectedRequest] =
    useState<StudentRegistration | null>(null);
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [editDetailsForm, setEditDetailsForm] = useState({
    name: '',
    fathersName: '',
    email: '',
    phone: '',
    aadhaarNo: '',
    course: '',
    submittedAt: '',
  });
  const [activeCertificate, setActiveCertificate] =
    useState<Certificate | null>(null);
  const [certEditMode, setCertEditMode] = useState(false);

  // Filter only Direct Admission form submissions
  const admissionRequests = useMemo(() => {
    return studentRegistrations.filter(
      (reg) =>
        reg.placement === 'Direct Admission' ||
        reg.registrationNumber?.startsWith('ADM-')
    );
  }, [studentRegistrations]);


  // Available courses for dropdown
  const courseOptions = useMemo(() => {
    const stored = getStoredPrograms().map((p) => p.title);
    return Array.from(new Set(['Direct Admission Program', ...stored]));
  }, []);

  // KPI Counts
  const counts = useMemo(() => {
    return admissionRequests.reduce(
      (acc, req) => {
        acc.all += 1;
        if (req.status === 'New Query') acc['New Query'] += 1;
        else if (req.status === 'Converted') acc.Converted += 1;
        else if (req.status === 'Completed') acc.Completed += 1;
        return acc;
      },
      { all: 0, 'New Query': 0, Converted: 0, Completed: 0 }
    );
  }, [admissionRequests]);

  // Filtered List (Tab + Text + Date Range)
  const filteredRequests = useMemo(() => {
    return admissionRequests.filter((req) => {
      if (activeTab !== 'all' && req.status !== activeTab) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesText =
          req.name.toLowerCase().includes(q) ||
          req.email.toLowerCase().includes(q) ||
          req.phone.toLowerCase().includes(q) ||
          (req.registrationNumber || '').toLowerCase().includes(q) ||
          (req.aadhaarNo || '').toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (startDate || endDate) {
        const reqDate = new Date(req.submittedAt).toISOString().split('T')[0];
        if (startDate && reqDate < startDate) return false;
        if (endDate && reqDate > endDate) return false;
      }

      return true;
    });
  }, [admissionRequests, activeTab, searchQuery, startDate, endDate]);

  const clearFilters = () => {
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setActiveTab('all');
  };

  const handleStatusChange = (id: string, newStatus: LeadStatus) => {
    updateRegistrationStatus(id, newStatus);
    showToast(`Admission status updated to ${STATUS_META[newStatus].label}`, 'success');
  };

  const handleDelete = (id: string) => {
    deleteRegistration(id);
    if (selectedRequest?.id === id) setSelectedRequest(null);
    showToast('Admission request deleted', 'success');
  };

  const handleStartEditDetails = (req: StudentRegistration) => {
    const parsedFather =
      req.fathersName ||
      (req.college?.match(/Father:\s*([^|]+)/i)?.[1]?.trim() || '');
    const parsedAadhaar =
      req.aadhaarNo ||
      (req.college?.match(/Aadhaar:\s*([^|]+)/i)?.[1]?.trim() || '');

    setEditDetailsForm({
      name: req.name || '',
      fathersName: parsedFather,
      email: req.email || '',
      phone: req.phone || '',
      aadhaarNo: parsedAadhaar,
      course: req.course || 'Direct Admission Program',
      submittedAt: req.submittedAt,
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

    const updatedRecord: StudentRegistration = {
      ...selectedRequest,
      name: editDetailsForm.name.trim(),
      fathersName: editDetailsForm.fathersName.trim(),
      email: editDetailsForm.email.trim(),
      phone: editDetailsForm.phone.trim(),
      aadhaarNo: editDetailsForm.aadhaarNo.trim(),
      course: editDetailsForm.course.trim() || selectedRequest.course,
      college: `Father: ${editDetailsForm.fathersName.trim() || '—'} | Aadhaar: ${editDetailsForm.aadhaarNo.trim() || '—'}`,
      submittedAt: selectedRequest.submittedAt,
    };

    updateRegistrationDetails(selectedRequest.id, {
      name: updatedRecord.name,
      fathersName: updatedRecord.fathersName,
      email: updatedRecord.email,
      phone: updatedRecord.phone,
      aadhaarNo: updatedRecord.aadhaarNo,
      course: updatedRecord.course,
      college: updatedRecord.college,
    });
    setSelectedRequest(updatedRecord);
    setIsEditingDetails(false);
  };

  const handleOpenCertificate = (req: StudentRegistration, editMode: boolean) => {
    const existingCert = (certificates || []).find(
      (c) => c.studentName.toLowerCase().trim() === req.name.toLowerCase().trim()
    );
    const cert = existingCert
      ? {
          ...existingCert,
          courseTitle: req.course || existingCert.courseTitle,
        }
      : generateCertificate(
          req.course || 'Direct Admission Program',
          req.name,
          new Date(req.submittedAt).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        );
    setCertEditMode(editMode);
    setActiveCertificate(cert);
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

  const getCertificateWhatsAppUrl = (req: StudentRegistration) => {
    if (!req.phone) return '#';
    let digits = req.phone.replace(/\D/g, '');
    if (digits.length === 10) digits = `91${digits}`;

    const existingCert = (certificates || []).find(
      (c) => c.studentName.toLowerCase().trim() === req.name.toLowerCase().trim()
    );
    const certNumber =
      existingCert?.certificateId || req.registrationNumber || 'Pending';
    const courseName = req.course || 'Direct Admission Program';

    const message = `Hello ${req.name},\n\nCongratulations from A2Z Institute on successfully completing your ${courseName}! 🎉\n\nYour Certificate Number is: *${certNumber}*\n\nPlease visit our portal to verify and download your official certificate.\n\nBest regards,\nA2Z Institute`;

    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            Admission Requests Dashboard
          </h2>
          <p className="text-sm text-slate-500">
            Receive, track, convert, and complete incoming Admission Form submissions.
          </p>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            key: 'all',
            title: 'Total Submissions',
            value: counts.all,
            accent: 'border-slate-400',
            icon: <FileText className="w-5 h-5 text-slate-500" />,
          },
          {
            key: 'New Query',
            title: 'New Requests',
            value: counts['New Query'],
            accent: 'border-blue-500',
            icon: <Clock className="w-5 h-5 text-blue-500" />,
          },
          {
            key: 'Converted',
            title: 'Converted',
            value: counts.Converted,
            accent: 'border-amber-500',
            icon: <UserCheck className="w-5 h-5 text-amber-500" />,
          },
          {
            key: 'Completed',
            title: 'Completed',
            value: counts.Completed,
            accent: 'border-emerald-500',
            icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
          },
        ].map((card) => (
          <button
            key={card.key}
            onClick={() => setActiveTab(card.key as 'all' | LeadStatus)}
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
              { id: 'New Query', label: `New Request (${counts['New Query']})` },
              { id: 'Converted', label: `Converted (${counts.Converted})` },
              { id: 'Completed', label: `Completed (${counts.Completed})` },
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
              placeholder="Search name, email, phone, Reg No, Aadhaar..."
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
                <th className="p-4">Reg No & Date</th>
                <th className="p-4">Applicant</th>
                <th className="p-4">Phone No</th>
                <th className="p-4">Father&apos;s Name &amp; Aadhaar</th>
                <th className="p-4">Course</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    No admission requests found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => (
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
                      <div className="text-xs text-slate-500">
                        {req.email || '—'}
                      </div>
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
                        {req.fathersName || '—'}
                      </div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5">
                        {req.aadhaarNo || '—'}
                      </div>
                    </td>
                    <td className="p-4">
                      <select
                        value={req.course || 'Direct Admission Program'}
                        onChange={(e) =>
                          updateRegistrationCourse(req.id, e.target.value)
                        }
                        className="w-48 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {req.course && !courseOptions.includes(req.course) && (
                          <option value={req.course}>{req.course}</option>
                        )}
                        {courseOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          STATUS_META[req.status]?.badgeClass ||
                          'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {STATUS_META[req.status]?.label || req.status}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2 whitespace-nowrap">
                      <select
                        value={req.status}
                        onChange={(e) =>
                          handleStatusChange(
                            req.id,
                            e.target.value as LeadStatus
                          )
                        }
                        className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white cursor-pointer"
                      >
                        <option value="New Query">New Request</option>
                        <option value="Converted">Converted</option>
                        <option value="Completed">Completed</option>
                      </select>
                      {(req.status === 'Converted' || req.status === 'Completed') && !req.certificateAllowed && (
                        <button
                          onClick={() => allowCertificate(req.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition bg-indigo-600 hover:bg-indigo-700 text-white"
                          title="Allow Certificate"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>Allow Cert</span>
                        </button>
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
                ))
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
                Admission Details ({selectedRequest.registrationNumber})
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
                  {selectedRequest.fathersName || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Email
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.email}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Phone
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.phone}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Aadhaar Number
                </span>
                <span className="font-mono font-medium text-slate-800">
                  {selectedRequest.aadhaarNo || '—'}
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
                      Edit Admission Details (Submitted Time Kept Unchanged)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Full Name</label>
                      <input
                        type="text"
                        value={editDetailsForm.name}
                        onChange={(e) =>
                          setEditDetailsForm({ ...editDetailsForm, name: e.target.value })
                        }
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Father&apos;s Name</label>
                      <input
                        type="text"
                        value={editDetailsForm.fathersName}
                        onChange={(e) =>
                          setEditDetailsForm({ ...editDetailsForm, fathersName: e.target.value })
                        }
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Phone No</label>
                      <input
                        type="text"
                        value={editDetailsForm.phone}
                        onChange={(e) =>
                          setEditDetailsForm({ ...editDetailsForm, phone: e.target.value })
                        }
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Email</label>
                      <input
                        type="email"
                        value={editDetailsForm.email}
                        onChange={(e) =>
                          setEditDetailsForm({ ...editDetailsForm, email: e.target.value })
                        }
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-600 font-semibold mb-1">Aadhaar No</label>
                      <input
                        type="text"
                        value={editDetailsForm.aadhaarNo}
                        onChange={(e) =>
                          setEditDetailsForm({ ...editDetailsForm, aadhaarNo: e.target.value })
                        }
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800"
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
              <div className="col-span-2">
                <span className="text-slate-500 block text-xs font-semibold mb-1">
                  Enrolled Course
                </span>
                <select
                  value={selectedRequest.course || 'Direct Admission Program'}
                  onChange={(e) => {
                    const updatedCourse = e.target.value;
                    updateRegistrationCourse(selectedRequest.id, updatedCourse);
                    setSelectedRequest({ ...selectedRequest, course: updatedCourse });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {selectedRequest.course && !courseOptions.includes(selectedRequest.course) && (
                    <option value={selectedRequest.course}>{selectedRequest.course}</option>
                  )}
                  {courseOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t">
              {(selectedRequest.status === 'Converted' || selectedRequest.status === 'Completed') && !selectedRequest.certificateAllowed && (
                <button
                  onClick={() => {
                    allowCertificate(selectedRequest.id);
                    setSelectedRequest({ ...selectedRequest, certificateAllowed: true });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer transition bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Allow Certificate</span>
                </button>
              )}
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
              {selectedRequest.certificateAllowed && (
                <a
                  href={getCertificateWhatsAppUrl(selectedRequest)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer transition bg-emerald-600 hover:bg-emerald-700 text-white"
                  title="Send Certificate Details via WhatsApp"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Send Cert Details</span>
                </a>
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

      {/* Certificate View / Edit Modal */}
      {activeCertificate && (
        <CertificateModal
          certificate={activeCertificate}
          initialEditMode={certEditMode}
          allowEdit={true}
          onClose={() => setActiveCertificate(null)}
        />
      )}
    </div>
  );
};
