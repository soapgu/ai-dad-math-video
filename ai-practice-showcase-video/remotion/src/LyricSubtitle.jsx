import React from 'react';

export function LyricSubtitle({text, bottom = 90}) {
  return (
    <div style={{
      position: 'absolute',
      bottom,
      width: '100%',
      textAlign: 'center',
      fontFamily: '"Heiti SC", "PingFang SC", sans-serif',
      fontSize: 60,
      lineHeight: 1.2,
      color: '#fff',
      WebkitTextStroke: '7px #000',
      paintOrder: 'stroke fill',
      textShadow: '0 1px 2px #000',
    }}>
      {text}
    </div>
  );
}
