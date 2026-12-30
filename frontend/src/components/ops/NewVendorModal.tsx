'use client';

import { useEffect, useId, useState } from 'react';
import { toast } from 'sonner';
import { api, errMsg } from '@/lib/api';
import type { Vendor } from '@/lib/types';
import { Button, Field, Input, Modal, Textarea } from '@/components/ui';

const EMPTY = { name: '', contact_person: '', phone: '', city: '', gstin: '', address: '', exchange_window_days: '30' };

/** Inline "+ New vendor" used from Stock-In. */
export default function NewVendorModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (v: Vendor) => void }) {
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const formId = useId();
  useEffect(() => {
    if (open) setF(EMPTY);
  }, [open]);
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async () => {
    if (!f.name.trim()) return toast.error('Vendor name is required');
    if (f.phone && !/^\d{10}$/.test(f.phone)) return toast.error('Phone must be 10 digits');
    const days = Number(f.exchange_window_days);
    if (!Number.isFinite(days) || days < 0 || days > 3650) return toast.error('Exchange window must be between 0 and 3650 days');
    setBusy(true);
    try {
      const v = await api.post<Vendor>('/vendors', {
        name: f.name.trim(),
        contact_person: f.contact_person.trim() || undefined,
        phone: f.phone || undefined,
        city: f.city.trim() || undefined,
        gstin: f.gstin.trim().toUpperCase() || undefined,
        address: f.address.trim() || undefined,
        exchange_window_days: Math.round(days),
      });
      toast.success(`Vendor ${v.name} added`);
      onCreated(v);
      setF(EMPTY);
      onClose();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New vendor"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form={formId} loading={busy}>Save vendor</Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        className="grid gap-4 sm:grid-cols-2"
      >
        <Field label="Vendor / firm name" required className="sm:col-span-2">
          <Input value={f.name} onChange={set('name')} autoFocus />
        </Field>
        <Field label="Contact person">
          <Input value={f.contact_person} onChange={set('contact_person')} />
        </Field>
        <Field label="Phone">
          <Input value={f.phone} inputMode="numeric" maxLength={10} onChange={(e) => setF((x) => ({ ...x, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
        </Field>
        <Field label="City">
          <Input value={f.city} onChange={set('city')} />
        </Field>
        <Field label="GSTIN">
          <Input value={f.gstin} maxLength={15} onChange={(e) => setF((x) => ({ ...x, gstin: e.target.value.toUpperCase() }))} className="font-mono" />
        </Field>
        <Field label="Exchange window (days)" hint="Unsold stock can be exchanged within this many days of receipt">
          <Input type="number" min={0} value={f.exchange_window_days} onChange={set('exchange_window_days')} />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <Textarea value={f.address} onChange={set('address')} rows={2} />
        </Field>
      </form>
    </Modal>
  );
}
