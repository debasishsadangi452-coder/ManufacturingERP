import React, { useState, useRef } from 'react';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { useContent } from '@/i18n';

export const StartingPointsSection: React.FC = () => {
  const { startingPoints } = useContent();
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <section className="w-full pt-16 sm:pt-24 pb-0 bg-white relative overflow-hidden border-b border-[#E5E5EA]">
      {/* Lustrous edge glows */}
      <div className="absolute top-10 left-0 -translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(244,114,182,0.25)_0%,rgba(232,121,249,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-0 translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(129,140,248,0.25)_0%,rgba(244,114,182,0.08)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />

      {/* Header Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex flex-col items-center text-center relative z-10 mb-10 sm:mb-14">
        {/* Section Headline */}
        <h2 className="display-lg-text text-[#1D1D1F] max-w-5xl mb-6 tracking-tight">
          {startingPoints.headline} <br />
          <span className="bg-gradient-to-r from-[#0066CC] via-[#5E5CE6] to-[#00C7BE] bg-clip-text text-transparent">
            {startingPoints.headlineAccent}
          </span>
        </h2>

        {/* Section Subtitle */}
        <p className="lead-text max-w-3xl text-slate-600 font-normal">
          {startingPoints.subhead}
        </p>
      </div>

      {/* 100% Full-Bleed Video Container with 27vh Height on Mobile & 16:9 on Desktop */}
      <div className="relative w-full h-[27vh] sm:h-auto sm:aspect-video sm:max-h-[85vh] overflow-hidden border-t border-slate-200 shadow-2xl transition-all duration-700 group bg-slate-950">
        {/* Full-Bleed Uncropped Video */}
        <video
          ref={videoRef}
          src="https://res.cloudinary.com/dtjm9y9wz/video/upload/v1786468747/WhatsApp_Video_2026-08-11_at_10.39.29_PM_s4dozg.mp4"
          autoPlay
          loop
          muted={isMuted}
          playsInline
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Top Vignette Gradient Overlay */}
        <div className="absolute top-0 left-0 right-0 h-12 sm:h-24 bg-gradient-to-b from-slate-950/50 to-transparent pointer-events-none" />

        {/* Bottom Vignette Gradient Overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-12 sm:h-24 bg-gradient-to-t from-slate-950/50 to-transparent pointer-events-none" />

        {/* Floating Glassmorphic Video Controls */}
        <div className="absolute bottom-3 right-3 sm:bottom-6 sm:right-6 z-20 flex items-center gap-1.5 sm:gap-2.5 bg-slate-950/75 backdrop-blur-xl border border-white/20 p-1.5 sm:p-2 rounded-xl sm:rounded-2xl shadow-2xl">
          <button
            onClick={togglePlay}
            className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 cursor-pointer"
            title={isPlaying ? startingPoints.pauseVideo : startingPoints.playVideo}
            aria-label={isPlaying ? startingPoints.pauseVideo : startingPoints.playVideo}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-white" />}
          </button>

          <button
            onClick={toggleMute}
            className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 cursor-pointer"
            title={isMuted ? startingPoints.unmuteVideo : startingPoints.muteVideo}
            aria-label={isMuted ? startingPoints.unmuteVideo : startingPoints.muteVideo}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />}
          </button>
        </div>
      </div>
    </section>
  );
};
