import React from 'react';
import { CUBE_DEFINITIONS, type CubeType } from '../types/map.ts';

interface CubeSwatchProps {
  type: CubeType;
  size?: number;
}

export const CubeSwatch: React.FC<CubeSwatchProps> = ({ type, size = 20 }) => {
  const def = CUBE_DEFINITIONS[type];
  const innerSize = Math.max(6, Math.round(size * 0.44));

  return (
    <span
      className="relative inline-flex items-center justify-center shrink-0 border border-white/20"
      style={{
        width: size,
        height: size,
        backgroundColor: def.color,
      }}
      aria-hidden="true"
    >
      {def.category === 'special' && def.innerColor ? (
        <span
          style={{
            width: innerSize,
            height: innerSize,
            backgroundColor: def.innerColor,
          }}
        />
      ) : null}
    </span>
  );
};
