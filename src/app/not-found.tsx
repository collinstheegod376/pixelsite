import Link from 'next/link';
import React from 'react';
import { PixelText } from '@/components/PixelText';

export default function NotFound() {
  return (
    <div className="page">
      <div className="wrap lost">
        <div className="lost__screen">
          <PixelText text="404" className="lost__big" />
          <PixelText text="GAME OVER" />
        </div>
        <div>
          <h1 className="display page__title">No cabinet here.</h1>
          <p className="lede">That coin, score, or player handle could not be found in the arcade.</p>
          <div className="lost__actions">
            <Link href="/" className="btn btn--primary">Back to the arcade</Link>
            <Link href="/launch" className="btn">Launch a coin</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
