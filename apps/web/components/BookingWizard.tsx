'use client';

import { useEffect, useMemo, useState } from 'react';
import { useApolloClient, useMutation, useQuery } from '@apollo/client';
import { AVAILABLE_SLOTS, BOOK_APPOINTMENT, PROVIDERS, SERVICES } from '@/lib/graphql';

type Service = { id: string; name: string; description?: string | null; durationMin: number; priceCents: number };
type Provider = { id: string; name: string; title: string; color: string };
type Slot = { startsAt: string; endsAt: string; available: boolean; reason?: string | null };

const money = (cents: number) => `${Math.round(cents / 100)} EGP`;

function nextDays(count: number) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    return {
      iso: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
    };
  });
}

export default function BookingWizard() {
  const client = useApolloClient();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [providerId, setProviderId] = useState<string | null>(null);
  const [date, setDate] = useState(nextDays(14)[1].iso);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', notes: '' });
  const [confirmed, setConfirmed] = useState<{ id: string; startsAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const days = useMemo(() => nextDays(14), []);
  const { data: servicesData } = useQuery<{ services: Service[] }>(SERVICES, { skip: !mounted });
  const { data: providersData } = useQuery<{ providers: Provider[] }>(PROVIDERS, {
    variables: { serviceId },
    skip: !mounted || !serviceId,
  });
  const { data: slotsData, loading: slotsLoading } = useQuery<{ availableSlots: Slot[] }>(AVAILABLE_SLOTS, {
    variables: { providerId, serviceId, date },
    skip: !mounted || !providerId || !serviceId,
    fetchPolicy: 'cache-and-network',
  });

  const [book, { loading: booking }] = useMutation(BOOK_APPOINTMENT);

  const selectedService = servicesData?.services.find((s) => s.id === serviceId);
  const selectedProvider = providersData?.providers.find((p) => p.id === providerId);
  const slots = slotsData?.availableSlots ?? [];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!slot || !serviceId || !providerId) return;
    setError(null);
    try {
      const result = await book({
        variables: {
          input: {
            providerId,
            serviceId,
            startsAt: slot.startsAt,
            notes: form.notes || undefined,
            idempotencyKey: `${providerId}-${slot.startsAt}-${form.phone}`,
            customer: { name: form.name, phone: form.phone, email: form.email || undefined },
          },
        },
      });
      setConfirmed({ id: result.data.bookAppointment.id, startsAt: result.data.bookAppointment.startsAt });
      await client.resetStore();
    } catch (mutationError) {
      const message = (mutationError as Error).message;
      setError(message.includes('just taken') ? 'That time was just taken by someone else. Pick another slot.' : message);
      setSlot(null);
      await client.refetchQueries({ include: 'active' });
    }
  };

  if (!mounted) {
    return <div className="card mx-auto max-w-xl p-10 text-sm text-[#4b4a45]">Loading the booking calendar…</div>;
  }

  if (confirmed) {
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <p className="eyebrow text-[#8a6a3b]">Confirmed</p>
        <h2 className="display mt-3 text-[2.2rem] text-[#14251d]">You are booked</h2>
        <p className="mt-4 text-sm text-[#4b4a45]">
          {selectedService?.name} with {selectedProvider?.name}
        </p>
        <p className="mt-1 font-serif text-[1.6rem] text-[#14251d]">
          {new Date(confirmed.startsAt).toLocaleString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
        <p className="mt-6 text-xs tracking-[0.16em] text-[#4b4a45]">REFERENCE {confirmed.id.slice(0, 8).toUpperCase()}</p>
        <button
          type="button"
          onClick={() => {
            setConfirmed(null);
            setSlot(null);
            setServiceId(null);
            setProviderId(null);
          }}
          className="btn-primary mt-8"
        >
          Book another
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-8">
        <section>
          <p className="eyebrow text-[#8a6a3b]">Step 1</p>
          <h2 className="mt-2 font-serif text-2xl text-[#14251d]">Choose a treatment</h2>
          <div className="mt-4 grid gap-3">
            {servicesData?.services.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => {
                  setServiceId(service.id);
                  setProviderId(null);
                  setSlot(null);
                }}
                className={`card flex items-center justify-between p-4 text-left transition ${
                  serviceId === service.id ? 'border-[#1f3a2e] ring-1 ring-[#1f3a2e]' : 'hover:border-[#1f3a2e]/40'
                }`}
              >
                <span>
                  <span className="block font-serif text-lg text-[#14251d]">{service.name}</span>
                  <span className="block text-xs text-[#4b4a45]">
                    {service.durationMin} min · {money(service.priceCents)}
                  </span>
                </span>
                <span className="text-xs tracking-[0.2em] text-[#8a6a3b]">
                  {serviceId === service.id ? 'SELECTED' : 'SELECT'}
                </span>
              </button>
            ))}
          </div>
        </section>

        {serviceId && (
          <section>
            <p className="eyebrow text-[#8a6a3b]">Step 2</p>
            <h2 className="mt-2 font-serif text-2xl text-[#14251d]">Choose a dentist</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {providersData?.providers.map((provider) => (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => {
                    setProviderId(provider.id);
                    setSlot(null);
                  }}
                  className={`card flex items-center gap-3 p-4 text-left transition ${
                    providerId === provider.id ? 'border-[#1f3a2e] ring-1 ring-[#1f3a2e]' : 'hover:border-[#1f3a2e]/40'
                  }`}
                >
                  <span className="h-9 w-9 rounded-full" style={{ background: provider.color }} />
                  <span>
                    <span className="block text-sm font-medium text-[#14251d]">{provider.name}</span>
                    <span className="block text-xs text-[#4b4a45]">{provider.title}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {providerId && (
          <section>
            <p className="eyebrow text-[#8a6a3b]">Step 3</p>
            <h2 className="mt-2 font-serif text-2xl text-[#14251d]">Pick a time</h2>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
              {days.map((day) => (
                <button
                  key={day.iso}
                  type="button"
                  onClick={() => {
                    setDate(day.iso);
                    setSlot(null);
                  }}
                  className={`shrink-0 border px-3 py-2 text-xs transition ${
                    date === day.iso
                      ? 'border-[#1f3a2e] bg-[#1f3a2e] text-[#f6f1e8]'
                      : 'border-[#1f3a2e]/20 text-[#4b4a45] hover:border-[#1f3a2e]'
                  }`}
                >
                  {day.label}
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slotsLoading && slots.length === 0 && (
                <p className="col-span-full text-xs text-[#4b4a45]">Loading available times…</p>
              )}
              {!slotsLoading && slots.length === 0 && (
                <p className="col-span-full text-xs text-[#4b4a45]">No working hours on this day. Try another date.</p>
              )}
              {slots.map((option) => (
                <button
                  key={option.startsAt}
                  type="button"
                  disabled={!option.available}
                  onClick={() => setSlot(option)}
                  className={`slot ${slot?.startsAt === option.startsAt ? 'slot-selected' : ''}`}
                >
                  {new Date(option.startsAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      <aside className="card h-fit p-6">
        <p className="eyebrow text-[#8a6a3b]">Your appointment</p>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-[#4b4a45]">Treatment</dt>
            <dd className="text-right font-medium text-[#14251d]">{selectedService?.name ?? '—'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#4b4a45]">Dentist</dt>
            <dd className="text-right font-medium text-[#14251d]">{selectedProvider?.name ?? '—'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#4b4a45]">Time</dt>
            <dd className="text-right font-medium text-[#14251d]">
              {slot
                ? new Date(slot.startsAt).toLocaleString('en-GB', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '—'}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#4b4a45]">Price</dt>
            <dd className="text-right font-medium text-[#14251d]">
              {selectedService ? money(selectedService.priceCents) : '—'}
            </dd>
          </div>
        </dl>

        <form onSubmit={submit} className="mt-6 space-y-3">
          <input
            required
            placeholder="Full name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            className="w-full border border-[#1f3a2e]/20 bg-white px-3 py-2 text-sm outline-none focus:border-[#1f3a2e]"
          />
          <input
            required
            placeholder="Phone number"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            className="w-full border border-[#1f3a2e]/20 bg-white px-3 py-2 text-sm outline-none focus:border-[#1f3a2e]"
          />
          <input
            placeholder="Email (optional)"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            className="w-full border border-[#1f3a2e]/20 bg-white px-3 py-2 text-sm outline-none focus:border-[#1f3a2e]"
          />
          <textarea
            placeholder="Anything we should know?"
            value={form.notes}
            onChange={(event) => setForm({ ...form, notes: event.target.value })}
            rows={2}
            className="w-full border border-[#1f3a2e]/20 bg-white px-3 py-2 text-sm outline-none focus:border-[#1f3a2e]"
          />

          {error && <p className="text-xs text-[#a33a2a]">{error}</p>}

          <button type="submit" disabled={!slot || booking} className="btn-primary w-full justify-center disabled:opacity-40">
            {booking ? 'Booking…' : 'Confirm booking'}
          </button>
          <p className="text-center text-[0.65rem] tracking-[0.14em] text-[#4b4a45]">
            THE SLOT IS HELD WHILE WE CONFIRM
          </p>
        </form>
      </aside>
    </div>
  );
}
