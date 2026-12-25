'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useSubscription } from '@apollo/client';
import {
  CALL_NEXT,
  COMPLETE_APPOINTMENT,
  COMPLETE_ENTRY,
  LOGIN,
  QUEUE_CHANGED,
  QUEUE_SNAPSHOT,
  START_ENTRY,
} from '@/lib/graphql';
import { getApolloClient, setToken } from '@/lib/apollo';

type Snapshot = {
  averageServiceMin: number;
  waiting: any[];
  inService: any[];
  upcoming: any[];
};

const time = (value: string) =>
  new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export default function ReceptionBoard() {
  const [token, setAuthToken] = useState<string | null>(null);
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setAuthToken(window.localStorage.getItem('queue.token'));
  }, []);

  const client = useMemo(() => getApolloClient(), []);

  const [login] = useMutation(LOGIN, {
    client,
    onCompleted: (data) => {
      setToken(data.login.accessToken);
      setAuthToken(data.login.accessToken);
      setError(null);
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  if (!mounted) {
    return <p className="text-sm text-[#4b4a45]">Loading the reception board…</p>;
  }

  if (!token) {
    return (
      <div className="mx-auto max-w-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            login({ variables: credentials });
          }}
          className="card space-y-3 p-6"
        >
          <p className="eyebrow text-[#8a6a3b]">Staff only</p>
          <h2 className="font-serif text-2xl text-[#14251d]">Reception sign in</h2>
          <input
            type="email"
            required
            placeholder="Email"
            value={credentials.email}
            onChange={(event) => setCredentials({ ...credentials, email: event.target.value })}
            className="w-full border border-[#1f3a2e]/20 bg-white px-3 py-2 text-sm outline-none focus:border-[#1f3a2e]"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={credentials.password}
            onChange={(event) => setCredentials({ ...credentials, password: event.target.value })}
            className="w-full border border-[#1f3a2e]/20 bg-white px-3 py-2 text-sm outline-none focus:border-[#1f3a2e]"
          />
          {error && <p className="text-xs text-[#a33a2a]">{error}</p>}
          <button type="submit" className="btn-primary w-full justify-center">Sign in</button>
        </form>
      </div>
    );
  }

  return <Dashboard client={client} onLiveChange={setLive} live={live} />;
}

function Dashboard({ client, live, onLiveChange }: { client: any; live: boolean; onLiveChange: (value: boolean) => void }) {
  const { data, refetch } = useQuery<{ queueSnapshot: Snapshot }>(QUEUE_SNAPSHOT, { client, pollInterval: 3000 });
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [callNext] = useMutation(CALL_NEXT, { client, onCompleted: () => refetch() });
  const [startEntry] = useMutation(START_ENTRY, { client, onCompleted: () => refetch() });
  const [completeEntry] = useMutation(COMPLETE_ENTRY, { client, onCompleted: () => refetch() });
  const [completeAppointment] = useMutation(COMPLETE_APPOINTMENT, { client, onCompleted: () => refetch() });

  useEffect(() => {
    if (data?.queueSnapshot) setSnapshot(data.queueSnapshot);
  }, [data]);

  useSubscription(QUEUE_CHANGED, {
    client,
    onData: ({ data: result }) => {
      const next = result.data?.queueChanged?.snapshot;
      if (next) {
        setSnapshot(next);
        onLiveChange(true);
      }
    },
    onError: () => onLiveChange(false),
  });

  const current = snapshot ?? data?.queueSnapshot;

  if (!current) {
    return <p className="text-sm text-[#4b4a45]">Loading today&apos;s board…</p>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs tracking-[0.2em] text-[#4b4a45]">
          <span className={`h-2 w-2 rounded-full ${live ? 'bg-[#3c5a48]' : 'bg-[#a9865b]'}`} />
          {live ? 'LIVE VIA REDIS PUB/SUB' : 'CONNECTING TO LIVE FEED'}
        </div>
        <div className="flex gap-3 text-xs text-[#4b4a45]">
          <span>Average visit {current.averageServiceMin} min</span>
          <span>·</span>
          <span>{current.waiting.length} waiting</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl text-[#14251d]">Walk-in queue</h2>
            <button type="button" onClick={() => callNext()} className="btn-primary px-4 py-2 text-[0.6rem]">
              Call next
            </button>
          </div>
          <ul className="mt-4 space-y-2">
            {current.waiting.length === 0 && <li className="text-xs text-[#4b4a45]">Nobody is waiting.</li>}
            {current.waiting.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between border-b border-[#1f3a2e]/10 pb-2">
                <span className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1f3a2e] text-[0.65rem] text-[#f6f1e8]">
                    {entry.position}
                  </span>
                  <span>
                    <span className="block text-sm text-[#14251d]">{entry.customer.name}</span>
                    <span className="block text-[0.65rem] text-[#4b4a45]">
                      {entry.service.name} · ~{entry.estimatedWaitMin ?? 0} min wait
                    </span>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => startEntry({ variables: { id: entry.id } })}
                  className="text-[0.6rem] tracking-[0.18em] text-[#8a6a3b] hover:text-[#1f3a2e]"
                >
                  START
                </button>
              </li>
            ))}
          </ul>

          {current.inService.length > 0 && (
            <>
              <h3 className="mt-6 text-[0.62rem] tracking-[0.22em] text-[#4b4a45]">IN THE CHAIR</h3>
              <ul className="mt-2 space-y-2">
                {current.inService.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between">
                    <span className="text-sm text-[#14251d]">
                      {entry.customer.name}
                      <span className="ml-2 text-[0.65rem] text-[#4b4a45]">{entry.service.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => completeEntry({ variables: { id: entry.id } })}
                      className="text-[0.6rem] tracking-[0.18em] text-[#8a6a3b] hover:text-[#1f3a2e]"
                    >
                      DONE
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card p-5">
          <h2 className="font-serif text-xl text-[#14251d]">Today&apos;s appointments</h2>
          <ul className="mt-4 space-y-2">
            {current.upcoming.length === 0 && <li className="text-xs text-[#4b4a45]">No bookings left today.</li>}
            {current.upcoming.map((appointment) => (
              <li key={appointment.id} className="flex items-center justify-between border-b border-[#1f3a2e]/10 pb-2">
                <span>
                  <span className="block text-sm text-[#14251d]">
                    {time(appointment.startsAt)} · {appointment.customer.name}
                  </span>
                  <span className="block text-[0.65rem] text-[#4b4a45]">
                    {appointment.service.name} with {appointment.provider.name}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => completeAppointment({ variables: { id: appointment.id } })}
                  className="text-[0.6rem] tracking-[0.18em] text-[#8a6a3b] hover:text-[#1f3a2e]"
                >
                  CHECK IN
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
