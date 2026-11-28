import React from 'react';
import { HomeClient } from '@/components/HomeClient';
import { getPlatformStats, listAllGames, listRecentEvents } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const games = listAllGames();
  const { stats } = getPlatformStats();
  const events = listRecentEvents(14);
  return <HomeClient initialGames={games} stats={stats} events={events} />;
}
