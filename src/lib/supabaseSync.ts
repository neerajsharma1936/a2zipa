import { supabase, isSupabaseConfigured } from './supabase';
import { LeadStatus, StudentRegistration } from '../types';

export type TableName = 'admissions' | 'internships' | 'placements';

export function getTableForRegistration(reg: Partial<StudentRegistration>): TableName {
  const regNo = (reg.registrationNumber || '').toUpperCase();
  const placement = (reg.placement || '').toLowerCase();
  if (placement === 'direct admission' || regNo.startsWith('ADM-')) {
    return 'admissions';
  }
  if (placement === 'job + internship placement' || regNo.startsWith('PLC-')) {
    return 'placements';
  }
  return 'internships';
}

function toDbStatus(status: LeadStatus | string | undefined, table: TableName): string {
  if (table === 'placements') {
    return status === 'Completed' || status === 'Placed' ? 'Placed' : 'New Request';
  }
  if (status === 'Converted') return 'Converted';
  if (status === 'Completed') return 'Completed';
  return 'New Request';
}

function fromDbStatus(dbStatus: string | null | undefined): LeadStatus {
  if (dbStatus === 'Converted') return 'Converted';
  if (dbStatus === 'Completed' || dbStatus === 'Placed') return 'Completed';
  return 'New Query';
}

function mapAdmissionRow(row: any): StudentRegistration {
  return {
    id: String(row.id),
    registrationNumber: `ADM-${String(row.id).slice(0, 8).toUpperCase()}`,
    placement: 'Direct Admission',
    name: row.full_name || '',
    fathersName: row.father_name || '',
    aadhaarNo: row.aadhar_name || '',
    qualification: 'General Admission',
    branch: 'General',
    college: `Father: ${row.father_name || '—'} | Aadhaar: ${row.aadhar_name || '—'}`,
    passingYear: new Date(row.created_at || Date.now()).getFullYear().toString(),
    email: row.email || '',
    phone: row.phone || '',
    course: row.course || 'Direct Admission Program',
    status: fromDbStatus(row.status),
    certificateAllowed: Boolean(row.certificate_approved),
    submittedAt: row.created_at || new Date().toISOString(),
  };
}

function mapInternshipRow(row: any): StudentRegistration {
  return {
    id: String(row.id),
    registrationNumber: row.registration_no || `INT-${String(row.id).slice(0, 8).toUpperCase()}`,
    placement: 'Internship',
    name: row.full_name || '',
    qualification: row.qualification || '',
    branch: row.branch || '',
    college: row.college || '',
    regNo: row.roll_no || row.registration_no || '',
    passingYear: row.start_date || '',
    endDate: row.end_date || '',
    email: row.email || '',
    phone: row.phone || '',
    course: 'Internship Program',
    status: fromDbStatus(row.status),
    certificateAllowed: Boolean(row.certificate_approved),
    submittedAt: row.created_at || new Date().toISOString(),
  };
}

function mapPlacementRow(row: any): StudentRegistration {
  return {
    id: String(row.id),
    registrationNumber: `PLC-${String(row.id).slice(0, 8).toUpperCase()}`,
    placement: 'Job + Internship Placement',
    name: row.full_name || '',
    qualification: 'Placement Track',
    branch: 'Placement Track',
    college: row.company ? `Company: ${row.company}` : 'Placement Track',
    passingYear: new Date(row.created_at || Date.now()).getFullYear().toString(),
    email: row.email || '',
    phone: row.phone || '',
    placedCompany: row.company || undefined,
    placedRole: row.role || undefined,
    status: fromDbStatus(row.status),
    submittedAt: row.created_at || new Date().toISOString(),
  };
}

export async function fetchAllRegistrationsFromSupabase(): Promise<StudentRegistration[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const [admRes, intRes, plcRes] = await Promise.all([
      supabase.from('admissions').select('*').order('created_at', { ascending: false }),
      supabase.from('internships').select('*').order('created_at', { ascending: false }),
      supabase.from('placements').select('*').order('created_at', { ascending: false }),
    ]);

    if (admRes.error || intRes.error || plcRes.error) {
      console.error('Supabase fetch error:', {
        admissions: admRes.error,
        internships: intRes.error,
        placements: plcRes.error,
      });
      return null;
    }
    const placements = await Promise.all(
  (plcRes.data || []).map(async (row: any) => {
    const reg = mapPlacementRow(row);
    if (row.resume_url) {
      const { data } = await supabase.storage
        .from('documents')
        .createSignedUrl(row.resume_url, 3600);
      if (data) {
        reg.certificateSummer1 = {
          name: row.resume_url.split('/').pop(),
          dataUrl: data.signedUrl,
        } as any;
      }
    }
    return reg;
  })
);
    const combined: StudentRegistration[] = [
      ...(admRes.data || []).map(mapAdmissionRow),
      ...(intRes.data || []).map(mapInternshipRow),
      ...placements,
    ];

    combined.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
    return combined;
  } catch (err) {
    console.error('Supabase fetch exception:', err);
    return null;
  }
}

export async function insertRegistrationToSupabase(
  reg: StudentRegistration
): Promise<{ error: any; dbId?: string }> {
  if (!isSupabaseConfigured) return { error: null };
  const table = getTableForRegistration(reg);
  try {
    let payload: Record<string, any> = {};
    if (table === 'admissions') {
      payload = {
        full_name: reg.name,
        father_name: reg.fathersName || null,
        aadhar_name: reg.aadhaarNo || null,
        phone: reg.phone || '',
        email: reg.email || null,
        course: reg.course || 'Direct Admission Program',
        status: toDbStatus(reg.status, table),
      };
    } else if (table === 'placements') {
      payload = {
        full_name: reg.name,
        phone: reg.phone || '',
        email: reg.email || null,
        company: reg.placedCompany || null,
        role: reg.placedRole || null,
        resume_url: reg.certificateSummer1?.dataUrl
          ? await uploadDocumentToSupabaseStorage(reg.certificateSummer1.dataUrl, reg.certificateSummer1.name, 'resumes')
          : reg.certificateSummer1?.name || null,
        internship_certificate_url: reg.certificateSummer2?.dataUrl
          ? await uploadDocumentToSupabaseStorage(reg.certificateSummer2.dataUrl, reg.certificateSummer2.name, 'certificates')
          : reg.certificateSummer2?.name || null,
        status: toDbStatus(reg.status, table),
      };
    } else {
      payload = {
        full_name: reg.name,
        phone: reg.phone || '',
        email: reg.email || null,
        qualification: reg.qualification || 'B.Tech',
        branch: reg.branch || null,
        college: reg.college || null,
        roll_no: reg.regNo || null,
        registration_no: reg.registrationNumber || null,
        start_date: reg.passingYear || null,
        end_date: reg.endDate || null,
        status: toDbStatus(reg.status, table),
      };
    }

    const newId = crypto.randomUUID();
    const { error } = await supabase.from(table).insert([{ id: newId, ...payload }]);
    if (error) {
      console.error(`Supabase insert into ${table} failed:`, error);
      return { error };
    }
   return { error: null, dbId: newId };
  } catch (err) {
    console.error('Supabase insert exception:', err);
    return { error: err };
  }
}

export async function updateRegistrationStatusInSupabase(
  reg: StudentRegistration,
  newStatus: LeadStatus
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const table = getTableForRegistration(reg);
  try {
    await supabase
      .from(table)
      .update({ status: toDbStatus(newStatus, table) })
      .eq('id', reg.id);
  } catch (err) {
    console.error('Supabase status update failed:', err);
  }
}

export async function updateRegistrationDetailsInSupabase(
  reg: StudentRegistration,
  updated: Partial<StudentRegistration>
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const table = getTableForRegistration(reg);
  const payload: Record<string, any> = {};
  if (updated.name !== undefined) payload.full_name = updated.name;
  if (updated.phone !== undefined) payload.phone = updated.phone;
  if (updated.email !== undefined) payload.email = updated.email;

  if (table === 'admissions') {
    if (updated.fathersName !== undefined) payload.father_name = updated.fathersName;
    if (updated.aadhaarNo !== undefined) payload.aadhar_name = updated.aadhaarNo;
    if (updated.course !== undefined) payload.course = updated.course;
  } else if (table === 'placements') {
    if (updated.placedCompany !== undefined) payload.company = updated.placedCompany;
    if (updated.placedRole !== undefined) payload.role = updated.placedRole;
  } else {
    if (updated.qualification !== undefined) payload.qualification = updated.qualification;
    if (updated.branch !== undefined) payload.branch = updated.branch;
    if (updated.college !== undefined) payload.college = updated.college;
    if (updated.regNo !== undefined) payload.roll_no = updated.regNo;
    if (updated.passingYear !== undefined) payload.start_date = updated.passingYear || null;
    if (updated.endDate !== undefined) payload.end_date = updated.endDate || null;
  }

  if (Object.keys(payload).length === 0) return;
  try {
    await supabase.from(table).update(payload).eq('id', reg.id);
  } catch (err) {
    console.error('Supabase details update failed:', err);
  }
}

export async function approveCertificateInSupabase(
  reg: StudentRegistration
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const table = getTableForRegistration(reg);
  if (table === 'placements') return;
  try {
    await supabase
      .from(table)
      .update({
        certificate_approved: true,
        certificate_id: reg.registrationNumber,
      })
      .eq('id', reg.id);
  } catch (err) {
    console.error('Supabase certificate approve failed:', err);
  }
}

export async function deleteRegistrationInSupabase(
  reg: StudentRegistration
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const table = getTableForRegistration(reg);
  try {
    await supabase.from(table).delete().eq('id', reg.id);
  } catch (err) {
    console.error('Supabase delete failed:', err);
  }
}


export async function uploadDocumentToSupabaseStorage(
  dataUrl: string,
  fileName: string,
  folder: 'resumes' | 'certificates'
): Promise<string | null> {
  if (!isSupabaseConfigured || !dataUrl) return fileName || null;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${folder}/${Date.now()}_${safeName}`;
    const { data, error } = await supabase.storage
      .from('documents')
      .upload(path, blob, { upsert: false });
    if (error || !data) {
      console.error('Supabase storage upload failed:', error);
      return fileName;
    }
   return data.path;
  } catch (err) {
    console.error('Supabase storage upload exception:', err);
    return fileName;
  }
}

export async function insertConnectRequestToSupabase(req: {
  name: string;
  phone: string;
}): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    await supabase.from('connect_requests').insert([
      {
        name: req.name,
        phone: req.phone,
        status: 'New',
      },
    ]);
  } catch (err) {
    console.error('Supabase connect_requests insert failed:', err);
  }
}

export async function saveAppSettingToSupabase(key: string, value: any): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    await supabase.from('app_settings').upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );
  } catch (err) {
    console.error(`Supabase app_settings save failed for ${key}:`, err);
  }
}


export async function fetchAppSettingsFromSupabase(): Promise<Record<string, any> | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase.from('app_settings').select('key, value');
    if (error) {
      console.error('Supabase fetch app_settings failed:', error);
      return null;
    }
    const map: Record<string, any> = {};
    (data || []).forEach((row: any) => {
      map[row.key] = row.value;
    });
    return map;
  } catch (err) {
    console.error('Supabase fetch app_settings exception:', err);
    return null;
  }
}

export async function fetchConnectRequestsFromSupabase(): Promise<any[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('connect_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Supabase fetch connect_requests failed:', error);
      return null;
    }
    return (data || []).map((row: any) => ({
      id: String(row.id),
      connectNumber: `CONN-${String(row.id).slice(0, 8).toUpperCase()}`,
      name: row.name || '',
      phone: row.phone || '',
      status: row.status || 'New',
      submittedAt: row.created_at || new Date().toISOString(),
    }));
  } catch (err) {
    console.error('Supabase fetch connect_requests exception:', err);
    return null;
  }
}

export async function updateConnectRequestStatusInSupabase(
  id: string,
  status: string
): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    await supabase.from('connect_requests').update({ status }).eq('id', id);
  } catch (err) {
    console.error('Supabase connect_requests status update failed:', err);
  }
}

export async function deleteConnectRequestInSupabase(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    await supabase.from('connect_requests').delete().eq('id', id);
  } catch (err) {
    console.error('Supabase connect_requests delete failed:', err);
  }
}


export async function fetchAdminProfilesFromSupabase(): Promise<any[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, status, permissions, created_at')
      .in('role', ['admin', 'super_admin'])
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Supabase fetch profiles failed:', error);
      return null;
    }
    return (data || []).map((row: any) => ({
      id: String(row.id),
      name: row.full_name || row.email,
      email: row.email,
      role: row.role === 'super_admin' ? 'super_admin' : 'admin',
      permissions: Array.isArray(row.permissions) ? row.permissions : ['ALL_PERMISSIONS'],
      status: row.status === 'Inactive' ? 'Inactive' : 'Active',
      lastActive: row.created_at ? new Date(row.created_at).toLocaleDateString('en-GB') : 'Active',
    }));
  } catch (err) {
    console.error('Supabase fetch profiles exception:', err);
    return null;
  }
}

export async function upsertAdminProfileInSupabase(admin: {
  id?: string;
  email: string;
  name: string;
  role: string;
  status?: string;
  permissions?: string[];
}): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    const payload: Record<string, any> = {
      email: admin.email,
      full_name: admin.name,
      role: admin.role === 'super_admin' ? 'super_admin' : 'admin',
      status: admin.status || 'Active',
      permissions: admin.permissions || ['ALL_PERMISSIONS'],
    };
    if (admin.id && admin.id.length > 20 && !admin.id.startsWith('adm_')) {
      await supabase.from('profiles').upsert({ id: admin.id, ...payload }, { onConflict: 'id' });
    } else {
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', admin.email)
        .maybeSingle();
      if (existing?.id) {
        await supabase.from('profiles').update(payload).eq('id', existing.id);
      }
    }
  } catch (err) {
    console.error('Supabase upsertAdminProfile failed:', err);
  }
}

export async function deleteAdminProfileInSupabase(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    if (id.length > 20 && !id.startsWith('adm_')) {
      await supabase.from('profiles').delete().eq('id', id);
    }
  } catch (err) {
    console.error('Supabase deleteAdminProfile failed:', err);
  }
}

export async function saveAppSettingWithResult(key: string, value: any): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured) return { ok: false, error: 'Supabase not configured' };
  try {
    const { error } = await supabase.from('app_settings').upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unknown error' };
  }
}
