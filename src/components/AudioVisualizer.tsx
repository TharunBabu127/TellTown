"use client";

import { useEffect, useRef } from "react";

interface AudioVisualizerProps {
  isListening: boolean;
  analyserNode: AnalyserNode | null;
  noiseDb: number;
}

export function AudioVisualizer({
  isListening,
  analyserNode,
  noiseDb,
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const barCount = 32;
    const freqData = analyserNode
      ? new Uint8Array(analyserNode.frequencyBinCount)
      : null;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      if (isListening && analyserNode && freqData) {
        analyserNode.getByteFrequencyData(freqData);
      }

      const gap = 4;
      const barWidth = Math.max(3, (width - gap * (barCount - 1)) / barCount);
      const step = freqData ? Math.max(1, Math.floor(freqData.length / barCount)) : 1;

      for (let i = 0; i < barCount; i += 1) {
        let ratio = 0.08;
        if (isListening && freqData) {
          const val = freqData[i * step] ?? 0;
          ratio = Math.max(0.1, val / 255);
        } else if (isListening) {
          ratio = 0.18 + Math.abs(Math.sin(Date.now() / 180 + i * 0.45)) * 0.45;
        }

        const barHeight = Math.max(4, ratio * (height - 8));
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;

        ctx.fillStyle = isListening
          ? ratio > 0.65
            ? "#D9381E"
            : "#121417"
          : "#D8D3C8";

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      ctx.restore();

      if (isListening) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isListening, analyserNode]);

  const highAmbientNoise = isListening && noiseDb > -14;

  return (
    <div className="w-full rounded-xl border border-border-civic bg-surface px-3.5 py-2.5">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold">
        <span className="text-ink-secondary">
          {isListening ? "Live Audio Input" : "Voice Input Standby"}
        </span>
        <span
          className={`font-mono ${
            highAmbientNoise ? "text-hazard-amber" : "text-ink-secondary"
          }`}
        >
          {isListening ? `${Math.round(noiseDb)} dBFS` : "Ready"}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        className="h-11 w-full block"
        aria-label="Real-time microphone audio waveform"
      />
      {highAmbientNoise && (
        <p className="mt-1.5 text-[11px] font-medium text-hazard-amber">
          High ambient noise detected — speak closer to the mic if possible.
        </p>
      )}
    </div>
  );
}
