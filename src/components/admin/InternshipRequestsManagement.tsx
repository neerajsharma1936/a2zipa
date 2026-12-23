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

export const InternshipRequestsManagement: React.FC = () => {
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
    qualification: '',
    branch: '',
    college: '',
    regNo: '',
    duration: '',
    passingYear: '',
    endDate: '',
    email: '',
    phone: '',
    course: '',
  });
  const [activeCertificate, setActiveCertificate] =
    useState<Certificate | null>(null);
  const [certEditMode, setCertEditMode] = useState(false);

  // Filter only Internship Registration form submissions
  const internshipRequests = useMemo(() => {
    return studentRegistrations.filter(
      (reg) =>
        reg.placement !== 'Direct Admission' &&
        !reg.registrationNumber?.startsWith('ADM-') &&
        reg.placement !== 'Job + Internship Placement' &&
        !reg.registrationNumber?.startsWith('PLC-')
    );
  }, [studentRegistrations]);

  // Available courses for dropdown
  const courseOptions = useMemo(() => {
    const stored = getStoredPrograms().map((p) => p.title);
    return Array.from(
      new Set(['Full Stack Web Development (MERN)', ...stored])
    );
  }, []);

  // KPI Counts
  const counts = useMemo(() => {
    return internshipRequests.reduce(
      (acc, req) => {
        acc.all += 1;
        if (req.status === 'New Query') acc['New Query'] += 1;
        else if (req.status === 'Converted') acc.Converted += 1;
        else if (req.status === 'Completed') acc.Completed += 1;
        return acc;
      },
      { all: 0, 'New Query': 0, Converted: 0, Completed: 0 }
    );
  }, [internshipRequests]);

  // Filtered List (Tab + Text + Date Range)
  const filteredRequests = useMemo(() => {
    return internshipRequests.filter((req) => {
      if (activeTab !== 'all' && req.status !== activeTab) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesText =
          req.name.toLowerCase().includes(q) ||
          (req.email || '').toLowerCase().includes(q) ||
          (req.phone || '').toLowerCase().includes(q) ||
          (req.registrationNumber || '').toLowerCase().includes(q) ||
          (req.qualification || '').toLowerCase().includes(q) ||
          (req.branch || '').toLowerCase().includes(q) ||
          (req.college || '').toLowerCase().includes(q) ||
          (req.regNo || '').toLowerCase().includes(q) ||
          (req.course || '').toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (startDate || endDate) {
        const reqDate = new Date(req.submittedAt).toISOString().split('T')[0];
        if (startDate && reqDate < startDate) return false;
        if (endDate && reqDate > endDate) return false;
      }

      return true;
    });
  }, [internshipRequests, activeTab, searchQuery, startDate, endDate]);

  const clearFilters = () => {
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setActiveTab('all');
  };

  const handleStatusChange = (id: string, newStatus: LeadStatus) => {
    updateRegistrationStatus(id, newStatus);
    showToast(
      `Internship status updated to ${STATUS_META[newStatus].label}`,
      'success'
    );
  };

  const handleDelete = (id: string) => {
    deleteRegistration(id);
    if (selectedRequest?.id === id) setSelectedRequest(null);
    showToast('Internship request deleted', 'success');
  };

  const handleStartEditDetails = (req: StudentRegistration) => {
    setEditDetailsForm({
      name: req.name || '',
      qualification: req.qualification || '',
      branch: req.branch || '',
      college: req.college || '',
      regNo: req.regNo || '',
      duration: req.duration || '',
      passingYear: req.passingYear || '',
      endDate: req.endDate || '',
      email: req.email || '',
      phone: req.phone || '',
      course: req.course || 'Full Stack Web Development (MERN)',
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
      qualification: editDetailsForm.qualification.trim(),
      branch: editDetailsForm.branch.trim(),
      college: editDetailsForm.college.trim(),
      regNo: editDetailsForm.regNo.trim() || undefined,
      duration: editDetailsForm.duration.trim() || undefined,
      passingYear: editDetailsForm.passingYear.trim(),
      endDate: editDetailsForm.endDate.trim() || undefined,
      email: editDetailsForm.email.trim() || undefined,
      phone: editDetailsForm.phone.trim() || undefined,
      course: editDetailsForm.course.trim() || selectedRequest.course,
    };

    updateRegistrationDetails(selectedRequest.id, updatedFields);
    setSelectedRequest({
      ...selectedRequest,
      ...updatedFields,
      submittedAt: selectedRequest.submittedAt,
    });
    setIsEditingDetails(false);
  };

  const handleOpenCertificate = (
    req: StudentRegistration,
    editMode: boolean
  ) => {
    const existingCert = (certificates || []).find(
      (c) =>
        c.studentName.toLowerCase().trim() === req.name.toLowerCase().trim()
    );
    const cert = existingCert
      ? {
          ...existingCert,
          courseTitle: req.course || existingCert.courseTitle,
          collegeName: req.college || existingCert.collegeName,
          regNo: req.regNo || existingCert.regNo,
          duration: req.duration || existingCert.duration,
          startDate: req.passingYear || existingCert.startDate,
          endDate: req.endDate || existingCert.endDate,
        }
      : {
          ...generateCertificate(
            req.course || 'Internship Program',
            req.name,
            req.passingYear ||
              new Date(req.submittedAt).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }),
            req.endDate || undefined,req.registrationNumber
          ),
          collegeName: req.college || undefined,
          regNo: req.regNo || undefined,
          duration: req.duration || undefined,
        };
    setCertEditMode(editMode);
    setActiveCertificate({ ...cert, certificateId: req.registrationNumber });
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
      (c) =>
        c.studentName.toLowerCase().trim() === req.name.toLowerCase().trim()
    );
    const certNumber =
      existingCert?.certificateId || req.registrationNumber || 'Pending';
    const courseName = req.course || 'Internship Program';

    const message = `Hello ${req.name},\n\nCongratulations from A2Z Institute on successfully completing your ${courseName}! 🎉\n\nYour Certificate Number is: *${certNumber}*\n\nPlease visit our portal to verify and download your official certificate.\n\nBest regards,\nA2Z Institute`;

    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            Internship Requests Dashboard
          </h2>
          <p className="text-sm text-slate-500">
            Receive, track, convert, and complete incoming Internship Form submissions.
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
              {
                id: 'New Query',
                label: `New Request (${counts['New Query']})`,
              },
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
              placeholder="Search name, email, phone, Reg No, Roll No, college, branch..."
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
                <th className="p-4">Academic Details</th>
                <th className="p-4">Duration &amp; Dates</th>
                <th className="p-4">Course</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    No internship requests found matching your filters.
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
                      <div className="font-semibold text-xs text-slate-900">
                        {req.qualification || '—'} • {req.branch || '—'}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 max-w-[180px] truncate" title={req.college}>
                        {req.college || '—'}
                      </div>
                      <div className="text-[11px] font-mono text-slate-700 mt-0.5">
                        <span className="font-semibold text-slate-500">Roll/Reg No:</span>{' '}
                        {req.regNo || '—'}
                      </div>
                    </td>
                    <td className="p-4 text-xs text-slate-700 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {req.duration || '—'}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {req.passingYear || '—'} {req.endDate ? `→ ${req.endDate}` : ''}
                      </div>
                    </td>
                    <td className="p-4">
                      <select
                        value={req.course || 'Full Stack Web Development (MERN)'}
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
                      {(req.status === 'Converted' ||
                        req.status === 'Completed') &&
                        !req.certificateAllowed && (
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
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-black text-slate-900">
                Internship Details ({selectedRequest.registrationNumber})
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
                  Qualification
                </span>
                <span className="font-bold text-slate-900">
                  {selectedRequest.qualification || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Branch / Stream
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.branch || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  College / Institute
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.college || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Roll No / Registration No
                </span>
                <span className="font-mono font-medium text-slate-800">
                  {selectedRequest.regNo || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Duration
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.duration || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Start &amp; End Date
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.passingYear || '—'}
                  {selectedRequest.endDate ? ` to ${selectedRequest.endDate}` : ''}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Email
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.email || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs font-semibold">
                  Phone
                </span>
                <span className="font-medium text-slate-800">
                  {selectedRequest.phone || '—'}
                </span>
              </div>
              <div className="col-span-2">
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
                      Edit Internship Details (Submitted Time Kept Unchanged)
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
                      <label className="block text-slate-600 font-semibold mb-1">Qualification</label>
                      <input
                        type="text"
                        value={editDetailsForm.qualification}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, qualification: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Branch / Stream</label>
                      <input
                        type="text"
                        value={editDetailsForm.branch}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, branch: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">College / Institute</label>
                      <input
                        type="text"
                        value={editDetailsForm.college}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, college: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Roll No / Registration No</label>
                      <input
                        type="text"
                        value={editDetailsForm.regNo}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, regNo: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Duration</label>
                      <input
                        type="text"
                        value={editDetailsForm.duration}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, duration: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">End Date</label>
                      <input
                        type="date"
                        value={editDetailsForm.endDate}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, endDate: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Start Date</label>
                      <input
                        type="date"
                        value={editDetailsForm.passingYear}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, passingYear: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Email</label>
                      <input
                        type="email"
                        value={editDetailsForm.email}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, email: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Phone</label>
                      <input
                        type="text"
                        value={editDetailsForm.phone}
                        onChange={(e) => setEditDetailsForm({ ...editDetailsForm, phone: e.target.value })}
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
              <div className="col-span-2">
                <span className="text-slate-500 block text-xs font-semibold mb-1">
                  Enrolled Course
                </span>
                <select
                  value={
                    selectedRequest.course || 'Full Stack Web Development (MERN)'
                  }
                  onChange={(e) => {
                    const updatedCourse = e.target.value;
                    updateRegistrationCourse(selectedRequest.id, updatedCourse);
                    setSelectedRequest({
                      ...selectedRequest,
                      course: updatedCourse,
                    });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {selectedRequest.course &&
                    !courseOptions.includes(selectedRequest.course) && (
                      <option value={selectedRequest.course}>
                        {selectedRequest.course}
                      </option>
                    )}
                  {courseOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t">
              {(selectedRequest.status === 'Converted' ||
                selectedRequest.status === 'Completed') &&
                !selectedRequest.certificateAllowed && (
                  <button
                    onClick={() => {
                      allowCertificate(selectedRequest.id);
                      setSelectedRequest({
                        ...selectedRequest,
                        certificateAllowed: true,
                      });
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
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenCertificate(selectedRequest, false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer transition bg-amber-500 hover:bg-amber-600 text-white"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>View Certificate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenCertificate(selectedRequest, true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer transition bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Certificate</span>
                  </button>
                  <a
                    href={getCertificateWhatsAppUrl(selectedRequest)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer transition bg-emerald-600 hover:bg-emerald-700 text-white"
                    title="Send Certificate Details via WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Message</span>
                  </a>
                </>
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
