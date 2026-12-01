import React from 'react';

export default function Skeleton({ width = '100%', height = 16, className = '', style = {} }) {
  return (
    <div
      className={`mb-skeleton ${className}`.trim()}
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}
