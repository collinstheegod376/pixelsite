'use client';

import React from 'react';
import { usePixelSite } from './WalletProvider';

export function ShareChallengeButton({
  scoreId,
  score,
  gameName,
  ticker
}: {
  scoreId: string;
  score: number;
  gameName: string;
  ticker: string;
}) {
  const { openShareModal } = usePixelSite();
  return (
    <button
      type="button"
      className="btn"
      onClick={() => openShareModal({ scoreId, score, gameName, ticker, challenge: true })}
    >
      Share this challenge
    </button>
  );
}
