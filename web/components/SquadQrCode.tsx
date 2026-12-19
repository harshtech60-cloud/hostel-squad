"use client";

import QRCode from "qrcode";
import { useEffect, useRef } from "react";

interface SquadQrCodeProps {
  url: string;
  size?: number;
  className?: string;
}

export function SquadQrCode({ url, size = 112, className = "" }: SquadQrCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !url) return;

    QRCode.toCanvas(
      canvas,
      url,
      {
        width: size,
        margin: 1,
        color: {
          dark: "#18181b",
          light: "#ffffff",
        },
      },
      () => {
        // Ignore transient render errors during unmount
      }
    );
  }, [url, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-label={`QR code for ${url}`}
      className={`rounded-lg border border-orange-200 bg-white ${className}`}
    />
  );
}
