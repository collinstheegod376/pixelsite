'use client';

import React, { useState } from 'react';
import { usePixelSite } from './WalletProvider';

export function ProfileActionsClient() {
  const { openNameModal } = usePixelSite();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleCopySyncLink = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/me/key');
      if (res.ok) {
        const data = await res.json();
        await navigator.clipboard?.writeText(data.syncUrl || data.key);
        setNotice(
          'The link is copied. Open it on your other device. Anyone with it can play as you, so keep it to yourself.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetOtherDevices = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/me/reset', { method: 'POST' });
      if (res.ok) {
        setNotice('Every other browser that was you, and every link you made for one, no longer is.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack" style={{ '--gap': '0.6rem' } as React.CSSProperties}>
      <div className="player__mine">
        <button type="button" className="btn btn--small" onClick={openNameModal} disabled={busy}>
          Change name
        </button>
        <button type="button" className="btn btn--small" onClick={handleCopySyncLink} disabled={busy}>
          Use this name on another device
        </button>
        <button type="button" className="btn btn--small" onClick={handleResetOtherDevices} disabled={busy}>
          Sign other devices out
        </button>
      </div>
      {notice ? <p className="note note--ok small">{notice}</p> : null}
    </div>
  );
}
