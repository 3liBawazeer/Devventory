"use client";

import React, { useState, useRef, useCallback } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Button } from '../ui/button';

interface ImageLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string | null;
  imageTitle?: string;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  isOpen,
  onClose,
  imageUrl,
  imageTitle,
}) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.25, 5));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.25, 0.25));
  const handleResetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.15 : 0.15;
    setScale((prev) => Math.min(Math.max(prev + delta, 0.25), 5));
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    posStart.current = { ...position };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPosition({
      x: posStart.current.x + dx,
      y: posStart.current.y + dy,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Reset state when closing
  const handleClose = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setIsDragging(false);
    onClose();
  };

  if (!isOpen || !imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col select-none animate-in fade-in-0 duration-150"
      onClick={handleClose}
    >
      {/* Header Bar */}
      <div
        className="h-11 px-4 flex items-center justify-between bg-black/40 border-b border-white/10 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-xs font-semibold text-white/90 truncate">
          {imageTitle || 'معاينة الصورة'}
        </span>
        <div className="flex items-center gap-1">
          {/* Zoom Controls */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleZoomOut}
            className="h-7 w-7 text-white/70 hover:text-white hover:bg-white/10"
            title="تصغير"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>

          <span className="text-[11px] font-mono text-white/60 w-12 text-center tabular-nums">
            {Math.round(scale * 100)}%
          </span>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleZoomIn}
            className="h-7 w-7 text-white/70 hover:text-white hover:bg-white/10"
            title="تكبير"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleResetZoom}
            className="h-7 w-7 text-white/70 hover:text-white hover:bg-white/10"
            title="إعادة ضبط الحجم"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>

          <div className="w-px h-4 bg-white/20 mx-1" />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="h-7 w-7 text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Image Canvas */}
      <div
        className="flex-1 flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
      >
        <img
          src={imageUrl}
          alt={imageTitle || 'صورة مكبرة'}
          className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg select-none"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 0.2s ease',
          }}
          draggable={false}
        />
      </div>

      {/* Hint */}
      {scale <= 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[10px] text-white/40 font-mono pointer-events-none">
          استخدم عجلة الماوس للتكبير والتصغير
        </div>
      )}
    </div>
  );
};
