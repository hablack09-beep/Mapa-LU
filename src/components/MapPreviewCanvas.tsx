import React, { useEffect, useRef } from 'react';
import type { MapBounds, TileEntry } from '../types/map.ts';
import { drawCubeOnCanvas } from '../lib/mapEngine.ts';

interface MapPreviewCanvasProps {
  tiles: TileEntry[];
  bounds: MapBounds;
}

export const MapPreviewCanvas: React.FC<MapPreviewCanvasProps> = ({
  tiles,
  bounds,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = 400;
    const height = 220;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#1B2332';
    ctx.fillRect(0, 0, width, height);

    if (tiles.length === 0 || bounds.width === 0 || bounds.height === 0) {
      ctx.restore();
      return;
    }

    const padding = 16;
    const availW = width - padding * 2;
    const availH = height - padding * 2;
    const tileSize = Math.max(
      2,
      Math.floor(Math.min(availW / bounds.width, availH / bounds.height)),
    );

    const drawW = bounds.width * tileSize;
    const drawH = bounds.height * tileSize;
    const offsetX = Math.floor((width - drawW) / 2);
    const offsetY = Math.floor((height - drawH) / 2);

    // Subtle preview grid behind bounding box
    if (tileSize >= 6) {
      ctx.strokeStyle = '#263145';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c <= bounds.width; c++) {
        const x = offsetX + c * tileSize + 0.5;
        ctx.moveTo(x, offsetY);
        ctx.lineTo(x, offsetY + drawH);
      }
      for (let r = 0; r <= bounds.height; r++) {
        const y = offsetY + r * tileSize + 0.5;
        ctx.moveTo(offsetX, y);
        ctx.lineTo(offsetX + drawW, y);
      }
      ctx.stroke();
    }

    for (const tile of tiles) {
      const rx = offsetX + (tile.x - bounds.minX) * tileSize;
      const ry = offsetY + (tile.y - bounds.minY) * tileSize;
      drawCubeOnCanvas(ctx, rx, ry, tileSize, tile.type);
    }

    ctx.restore();
  }, [bounds, tiles]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[180px] block bg-[#1B2332] border-b border-white/[0.08]"
    />
  );
};
