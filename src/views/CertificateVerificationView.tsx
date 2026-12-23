import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { CertificateModal } from '../components/common/CertificateModal';
import { Certificate } from '../types';
import {
  Award,
  Download,
  Search,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

export const CertificateVerificationView: React.FC = () => {
  const { certificates, navigateTo, showToast } = useApp();

  const [certNumber, setCertNumber] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [searchResult, setSearchResult] = useState<{
    found: boolean;
    certificate?: Certificate;
  } | null>(null);
  const [activeModalCertificate, setActiveModalCertificate] = useState<Certificate | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const isDownloadingRef = useRef(false);
  const lastDownloadTsRef = useRef(0);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNumber = certNumber.trim().toUpperCase();

    if (!cleanNumber) {
      showToast('Enter certificate number', 'error');
      return;
    }

    setHasSearched(true);

    const match = certificates.find(
      (c) => c.certificateId?.trim().toUpperCase() === cleanNumber
    );

    if (match) {
      setSearchResult({ found: true, certificate: match });
      showToast('Certificate verified', 'success');
    } else {
      setSearchResult({ found: false });
      showToast('Student is not registered', 'error');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const certParam = (params.get('cert') || '').trim().toUpperCase();
    if (certParam) {
      setCertNumber(certParam);
      setHasSearched(true);
      const match = certificates.find(
        (c) => c.certificateId?.trim().toUpperCase() === certParam
      );
      if (match) {
        setSearchResult({ found: true, certificate: match });
      } else {
        setSearchResult({ found: false });
      }
    }
  }, [certificates]);

  const handleReset = () => {
    setCertNumber('');
    setHasSearched(false);
    setSearchResult(null);
  };


  const renderCertificateDownloadElement = async (cert: Certificate): Promise<HTMLDivElement> => {
    const assetKeys = [
      'logo-a2zintern.png',
      'logo-mca-msme.png',
      'qr-a2z.png',
      'signature-neha.png',
      'seals-cds-aicte-iso.png',
    ];
    const base = (import.meta as any)?.env?.BASE_URL || '/';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;

    const resolvedAssets: Record<string, string> = {};
    for (const key of assetKeys) {
      const fromModal = (window as any).__CERT_ASSET_DATA_URLS__?.[key];
      if (fromModal && typeof fromModal === 'string' && fromModal.length > 30) {
        resolvedAssets[key] = fromModal;
      } else {
        resolvedAssets[key] = `${normalizedBase}cert-assets/${key}`;
      }
      try {
        const resp = await fetch(`${normalizedBase}cert-assets/${key}`);
        if (resp.ok) {
          const blob = await resp.blob();
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => resolve(resolvedAssets[key]);
            reader.readAsDataURL(blob);
          });
          if (dataUrl.startsWith('data:image/')) {
            resolvedAssets[key] = dataUrl;
          }
        }
      } catch {
        // Keep fallback URL
      }
    }

    const host = document.createElement('div');
    host.style.position = 'fixed';
    host.style.left = '-10000px';
    host.style.top = '0';
    host.style.width = '1122px';
    host.style.height = '793px';
    host.style.background = '#FFFFFF';
    host.style.zIndex = '-1';
    host.style.pointerEvents = 'none';

    const escapeHtml = (v: string) =>
      String(v || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const studentName = escapeHtml(cert.studentName || 'Savan Kumar');
    const regNo = escapeHtml(cert.regNo || '21102157902');
    const collegeName = escapeHtml(cert.collegeName || 'Government Polytechnic Madhepura');
    const duration = escapeHtml(cert.duration || '4 Weeks');
    const mode = escapeHtml(cert.mode || 'offline');
    const courseTitle = escapeHtml(cert.courseTitle || 'Solar System Installation');
    const startDate = escapeHtml(cert.startDate || '2 June 2025');
    const endDate = escapeHtml(cert.endDate || '29 June 2025');
    const attendance = escapeHtml(cert.attendance || '85%');
    const marks = escapeHtml(cert.marks || '95%');
    const certificateId = escapeHtml(cert.certificateId || 'A2Z/2026/001');
    const issueDate = escapeHtml(cert.issueDate || '2/06/2025');
    const cinNo = escapeHtml(cert.cinNo || 'U80904BR2021PTC054517');
    const directorName = escapeHtml(cert.directorName || 'Mrs. Neha Kumari');
    const directorTitle = escapeHtml(cert.directorTitle || 'Founder & CEO');

    host.innerHTML = `
      <div style="width:1122px;height:793px;background:linear-gradient(180deg,#FFFFFF 0%,#F7FBFF 55%,#FFFFFF 100%);border:8px solid #0E68B8;padding:6px 20px;position:relative;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;gap:8px;font-family:'Times New Roman',Georgia,serif;color:#0f172a;">
        <div style="position:absolute;left:16%;right:16%;top:29.5%;height:39.5%;border-radius:72px;background:rgba(232,243,252,0.85);display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0;">
          <span style="font-family:system-ui,-apple-system,sans-serif;font-weight:900;font-size:78px;letter-spacing:-0.03em;color:rgba(255,255,255,0.82);line-height:1;">A2Z</span>
        </div>
        <div style="position:relative;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:16px;">
          <img src="${resolvedAssets['logo-a2zintern.png']}" alt="A2Z A2Zintern" style="height:48px;width:auto;object-fit:contain;filter:contrast(1.25) brightness(0.95);" />
          <img src="${resolvedAssets['logo-mca-msme.png']}" alt="MCA & MSME Hallmark" style="height:54px;width:auto;object-fit:contain;filter:contrast(1.3) brightness(0.98);" />
        </div>
        <div style="position:relative;z-index:10;display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;padding:0 16px;margin:0;">
          <h1 style="font-size:48px;font-weight:700;color:#005EB8;margin:0 0 2px 0;line-height:1.0;">Certificate of Completion</h1>
          <p style="font-size:17.5px;color:#1e293b;font-weight:500;margin:0;line-height:1.25;">This is to certify that</p>
          <h2 style="font-size:42px;font-weight:900;color:#020617;margin:2px 0;line-height:1.1;">${studentName}</h2>
          <p style="font-size:19.5px;font-weight:700;color:#0f172a;margin:0;line-height:1.25;">Board Roll No/Reg.No- ${regNo}</p>
          <p style="font-size:14px;color:#334155;margin:0;line-height:1.1;">of</p>
          <p style="font-size:27px;font-weight:800;color:#020617;margin:0;line-height:1.18;">${collegeName}</p>
          <p style="font-size:19.5px;color:#1e293b;margin:2px 0;line-height:1.25;">has successfully completed a <strong style="font-weight:800;color:#020617;">${duration} ${mode}</strong> internship (training) in</p>
          <h3 style="font-size:35px;font-weight:900;color:#020617;margin:2px 0;line-height:1.15;">${courseTitle}</h3>
          <p style="font-size:19.5px;color:#1e293b;margin:0;line-height:1.25;">from <strong style="font-weight:700;color:#020617;">${startDate}</strong> to <strong style="font-weight:700;color:#020617;">${endDate}</strong>.</p>
          <p style="font-size:17.5px;color:#1e293b;margin:6px 0 0 0;max-width:92%;line-height:1.38;">During this internship, <strong style="font-weight:700;">he/she</strong> has learned key concepts and tools relevant to the domain through practical assignments and project work. <strong style="font-weight:700;">He/she</strong> maintained <strong style="font-weight:700;color:#020617;">${attendance}</strong> attendance and secured <strong style="font-weight:700;color:#020617;">${marks}</strong> marks in the final assessment.</p>
          <p style="font-size:17.5px;color:#1e293b;margin:2px 0 0 0;line-height:1.38;">We appreciate <strong style="font-weight:700;">his/her</strong> sincere participation and wish them the best for future opportunities.</p>
        </div>
        <div style="position:relative;z-index:10;display:grid;grid-template-columns:1.15fr 0.9fr 1.25fr;gap:14px;align-items:end;margin-top:0;">
          <div style="text-align:left;">
            <a href="https://a2zipa.com/?view=verify-certificate&cert=${encodeURIComponent(cert.certificateId || 'A2Z/2026/001')}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;flex-direction:column;align-items:center;padding:5px;background:#FFFFFF;border:1.5px solid #0E68B8;border-radius:10px;box-shadow:0 2px 6px rgba(14,104,184,0.12);text-decoration:none;margin-bottom:5px;">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=1&color=071B49&bgcolor=FFFFFF&data=${encodeURIComponent('https://a2zipa.com/?view=verify-certificate&cert=' + (cert.certificateId || 'A2Z/2026/001'))}" onerror="this.onerror=null;this.src='${resolvedAssets['qr-a2z.png']}';" alt="Scan to verify on a2zipa.com" style="width:76px;height:76px;object-fit:contain;display:block;border-radius:4px;" />
              <span style="font-family:system-ui,-apple-system,sans-serif;font-size:7.5px;font-weight:800;letter-spacing:0.08em;color:#0E68B8;margin-top:3px;text-transform:uppercase;">SCAN TO VERIFY</span>
            </a>
            <div style="font-family:system-ui,-apple-system,sans-serif;font-size:11px;color:#1e293b;line-height:1.38;">
              <div><span style="font-weight:600;">Certificate Number:</span> <span style="font-family:monospace;font-weight:700;color:#020617;">${certificateId}</span></div>
              <div><span style="font-weight:600;">Date of Certification:</span> <span style="font-weight:700;color:#020617;">${issueDate}</span></div>
              <div style="font-size:9px;color:#334155;">Verify Certificate at: <a href="https://a2zipa.com/?view=verify-certificate&cert=${encodeURIComponent(cert.certificateId || 'A2Z/2026/001')}" target="_blank" rel="noopener noreferrer" style="color:#0E68B8;font-weight:700;text-decoration:underline;">a2zipa.com/verify-certificate</a></div>
              <div style="font-family:monospace;font-weight:900;font-size:11px;color:#020617;padding-top:2px;">CIN NO- ${cinNo}</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
            <img src="${resolvedAssets['signature-neha.png']}" alt="Signature" style="height:56px;width:auto;object-fit:contain;margin-bottom:2px;" />
            <div style="width:184px;border-top:1px solid #64748b;padding-top:3px;">
              <div style="font-style:italic;font-weight:700;font-size:14px;color:#0f172a;line-height:1.15;">${directorName}</div>
              <div style="font-family:system-ui,-apple-system,sans-serif;font-size:12px;color:#334155;font-weight:500;line-height:1.15;">${directorTitle}</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;justify-content:flex-end;">
            <img src="${resolvedAssets['seals-cds-aicte-iso.png']}" alt="Seals" style="height:88px;width:auto;object-fit:contain;" />
            <div style="font-family:system-ui,-apple-system,sans-serif;font-size:10px;color:#1e293b;font-weight:500;padding-top:2px;text-align:right;">(AICTE Approved and ISO Certified Platform)</div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(host);
    const imgs = Array.from(host.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((res) => {
              img.onload = () => res();
              img.onerror = () => res();
            })
      )
    );
    return host;
  };

  const handleDownloadCertificate = async (cert: Certificate) => {
    const now = Date.now();
    if (isDownloadingRef.current || now - lastDownloadTsRef.current < 2500) return;
    lastDownloadTsRef.current = now;
    isDownloadingRef.current = true;
    setIsDownloading(true);
    let host: HTMLDivElement | null = null;
    try {
      const targetEl = document.getElementById('printable-certificate') as HTMLElement | null;
      let captureSource: HTMLElement;
      if (targetEl) {
        captureSource = targetEl;
      } else {
        host = await renderCertificateDownloadElement(cert);
        captureSource = host.firstElementChild as HTMLElement;
      }

      const imgs = Array.from(captureSource.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((res) => {
                img.onload = () => res();
                img.onerror = () => res();
              })
        )
      );

      const canvas = await html2canvas(captureSource, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST');
      pdf.save(`Certificate_${cert.certificateId}_${cert.studentName.replace(/\s+/g, '_')}.pdf`);
      showToast('Certificate PDF downloaded identically', 'success');
    } catch (err) {
      console.error('Certificate PDF download failed:', err);
      showToast('Could not render PDF directly; opening print view', 'error');
      setActiveModalCertificate(cert);
    } finally {
      if (host && host.parentNode) {
        host.parentNode.removeChild(host);
      }
      isDownloadingRef.current = false;
      setIsDownloading(false);
    }
  };
  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#071B49] via-[#004B87] to-[#EBF3FE] py-6 sm:py-12 px-4 overflow-hidden">
      {/* Subtle site-palette ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#38A3F6]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 -left-24 w-72 h-72 rounded-full bg-[#0077D4]/25 blur-3xl"
      />

      <div className="relative z-10 max-w-md mx-auto space-y-4">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <span>← Back</span>
        </button>

        <div className="bg-white rounded-3xl border border-[#BAE0FD] shadow-xl overflow-hidden">
          {/* Site-themed navy-to-azure top accent */}
          <div className="bg-gradient-to-r from-[#071B49] via-[#004B87] to-[#0077D4] px-5 pt-6 pb-7 text-center text-white space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 text-[#BAE0FD] flex items-center justify-center mx-auto">
              <Award className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[#E0EFFF] text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#7CC4FA]" aria-hidden="true" />
              <span>A2Z Official Credential</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Verify Certificate
            </h1>
          </div>

          <div className="p-5 sm:p-7 space-y-4 bg-gradient-to-b from-[#F0F7FF] to-white">
            <form onSubmit={handleVerify} className="space-y-3.5">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#004B87] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="cert-number-input"
                  type="text"
                  required
                  placeholder="Certificate number (e.g. SN-2024-9842X)"
                  value={certNumber}
                  onChange={(e) => setCertNumber(e.target.value)}
                  className="w-full h-12 pl-10 pr-4 bg-white text-[#071B49] placeholder:text-slate-400 font-mono font-bold text-sm rounded-2xl border border-[#BAE0FD] focus:border-[#004B87] focus:ring-2 focus:ring-[#38A3F6]/25 outline-none transition-all"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 h-12 px-5 bg-gradient-to-r from-[#004B87] to-[#0077D4] hover:from-[#003B6D] hover:to-[#004B87] text-white font-bold text-sm rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>Verify &amp; Download</span>
                </button>
                {certNumber && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="h-12 px-4 bg-[#E0EFFF] hover:bg-[#BAE0FD] text-[#003B6D] font-bold text-xs rounded-2xl transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </form>

            {hasSearched && searchResult && (
              <div className="pt-3 border-t border-[#E0EFFF]">
                {searchResult.found && searchResult.certificate ? (
                  <div className="rounded-2xl bg-gradient-to-br from-[#F0F7FF] via-white to-[#ECFDF5] border border-[#7CC4FA] p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                        <span className="font-extrabold text-[#071B49] text-sm sm:text-base truncate">
                          {searchResult.certificate.studentName}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#004B87] bg-[#E0EFFF] border border-[#BAE0FD] px-2.5 py-1 rounded-lg shrink-0">
                        {searchResult.certificate.certificateId}
                      </span>
                    </div>

                    <div className="bg-white rounded-xl border border-[#E0EFFF] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                      <span className="font-bold text-[#071B49] truncate">
                        {searchResult.certificate.courseTitle}
                      </span>
                      <span className="text-slate-500 font-semibold shrink-0">
                        {searchResult.certificate.issueDate}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveModalCertificate(searchResult.certificate!)}
                        className="h-11 px-4 bg-white hover:bg-[#F0F7FF] text-[#004B87] border border-[#BAE0FD] font-bold text-xs rounded-xl transition-colors cursor-pointer"
                      >
                        View
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                      <span className="text-xs sm:text-sm font-bold text-rose-900 truncate">
                        Student is not registered
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="h-9 px-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {activeModalCertificate && (
        <CertificateModal
          certificate={activeModalCertificate}
          certificates={certificates}
          onSelectCertificate={(cert) => setActiveModalCertificate(cert)}
          onClose={() => setActiveModalCertificate(null)}
        />
      )}
    </div>
  );
};
