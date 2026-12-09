import { useEffect, useState } from 'react';
import { api } from '../services/api';

type EnquiryRow = {
  _id: string;
  type: 'contact' | 'bulk';
  name: string;
  email: string;
  phone?: string;
  company?: string;
  productInterest?: string;
  quantityKg?: number;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  createdAt: string;
};

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);

  async function load() {
    const r = await api<{ enquiries: EnquiryRow[] }>('/admin/enquiries');
    setEnquiries(r.enquiries || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function updateStatus(id: string, status: string) {
    await api(`/admin/enquiries/${id}`, { method: 'PUT', body: { status } });
    await load();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 text-slate-900">
      <div>
        <span className="eyebrow">INBOX</span>
        <h1 className="font-serif text-3xl font-semibold">Contact &amp; Bulk Enquiries</h1>
      </div>

      {enquiries.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">No enquiries received yet.</p>
      ) : (
        <div className="space-y-4">
          {enquiries.map((e) => (
            <div key={e._id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="mr-2 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-800">
                    {e.type}
                  </span>
                  <strong className="text-base">{e.name}</strong>
                  <span className="ml-2 text-xs text-slate-500">{e.email}{e.phone ? ` • ${e.phone}` : ''}</span>
                </div>
                <select
                  value={e.status}
                  onChange={(ev) => updateStatus(e._id, ev.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold uppercase"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              {e.company && (
                <p className="mt-2 text-xs text-slate-600">
                  Company: <strong>{e.company}</strong> {e.quantityKg ? `• Est. ${e.quantityKg} kg` : ''}
                </p>
              )}
              <p className="mt-2 text-sm text-slate-700">{e.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
