import { useEffect, useState } from 'react';
import { baseURL } from '../api/axios';

export default function ConnectionBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      setOffline(!e.detail?.online);
    };
    window.addEventListener('finance-api-connection', handler);
    return () => window.removeEventListener('finance-api-connection', handler);
  }, []);

  const hostHint =
    baseURL.startsWith('http') ? baseURL : `${window.location.origin}${baseURL}`;

  if (!offline) return null;

  return (
    <div
      className="fixed left-0 right-0 top-0 z-[300] px-4 py-2 text-center text-sm font-medium"
      style={{
        background: 'rgba(245, 101, 101, 0.15)',
        borderBottom: '1px solid rgba(245, 101, 101, 0.35)',
        color: 'var(--red)',
        fontFamily: '"DM Sans", sans-serif',
      }}
    >
      Cannot connect to API at {hostHint}. Is the backend running?
    </div>
  );
}
