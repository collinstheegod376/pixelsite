import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { getScoreCardDetail } from '@/lib/store';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ scoreId: string }> }
) {
  const { scoreId } = await context.params;
  const cleanId = scoreId.replace(/\.png$/i, '');
  const detail = getScoreCardDetail(cleanId);

  const playerName = detail?.score.playerName || 'ATOMIC-CROW-41';
  const scoreVal = detail ? detail.score.score.toLocaleString() : '0';
  const gameName = detail?.coin.name || 'PIXEL FROG';
  const ticker = detail?.coin.ticker || 'PFROG';
  const todayRank = detail ? `#${detail.ranks.day} TODAY` : '#1 TODAY';
  const allRank = detail ? `#${detail.ranks.all} ALL TIME` : '#1 ALL TIME';

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#15172f',
          border: '16px solid #2b3ce3',
          padding: '54px 64px',
          color: '#fbf7ee',
          fontFamily: 'monospace'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#2b3ce3',
              padding: '12px 24px',
              borderRadius: '6px',
              color: '#ffc62e',
              fontSize: '30px',
              fontWeight: 900
            }}
          >
            PIXELSITE ARCADE
          </div>
          <div style={{ display: 'flex', gap: '16px', fontSize: '26px', fontWeight: 800 }}>
            <span style={{ backgroundColor: '#d42b1e', padding: '10px 20px', borderRadius: '6px' }}>{todayRank}</span>
            <span style={{ backgroundColor: '#2b3ce3', padding: '10px 20px', borderRadius: '6px' }}>{allRank}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontSize: '34px', color: '#ffc62e', fontWeight: 800 }}>
            {playerName} SCORED
          </div>
          <div style={{ fontSize: '128px', fontWeight: 900, color: '#ffffff', lineHeight: 1 }}>
            {scoreVal}
          </div>
          <div style={{ fontSize: '40px', color: '#19c3b2', fontWeight: 800 }}>
            IN {gameName} (${ticker})
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '4px solid #2a2d55',
            paddingTop: '24px',
            fontSize: '26px',
            color: '#c9c6d8'
          }}
        >
          <span>Free in your browser · No wallet needed to play</span>
          <span style={{ color: '#ffc62e', fontWeight: 800 }}>BEAT THIS RUN</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
