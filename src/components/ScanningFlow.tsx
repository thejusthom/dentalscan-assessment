"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Camera, CheckCircle2, AlertCircle, ScanFace, Sparkles, MessageSquare } from "lucide-react";

const VIEWS = [
  { label: "Front View", instruction: "Smile and look straight at the camera." },
  { label: "Left View", instruction: "Turn your head to the left." },
  { label: "Right View", instruction: "Turn your head to the right." },
  { label: "Upper Teeth", instruction: "Tilt your head back and open wide." },
  { label: "Lower Teeth", instruction: "Tilt your head down and open wide." },
];

/**
 * Leaf component that only owns the overlay animations.
 * Keeping this separate so the rapid state flips here
 * never touch the <video> element's render path.
 */
const GuidanceOverlay = () => {
  const [stability, setStability] = useState<"bad" | "okay" | "good">("bad");

  useEffect(() => {
    const id = setInterval(() => {
      const r = Math.random();
      setStability(r > 0.7 ? "good" : r > 0.4 ? "okay" : "bad");
    }, 800);
    return () => clearInterval(id);
  }, []);

  const colors = {
    bad: "stroke-red-500",
    okay: "stroke-amber-500",
    good: "stroke-green-500",
  } as const;

  return (
    <div className="absolute inset-0 pointer-events-none flex items-end justify-center z-10 pb-[30%]">
      {/* Dim the edges so the user focuses on the mouth region */}
      <div className="absolute inset-0 bg-black/40 mix-blend-multiply" />

      {/* Wide, short oval sized for the mouth — sits in the lower-center of the frame */}
      <svg
        className="relative z-20 w-[65%] max-w-[280px] aspect-[5/3]"
        viewBox="0 0 250 150"
        preserveAspectRatio="xMidYMid meet"
      >
        <ellipse
          cx="125"
          cy="75"
          rx="110"
          ry="60"
          fill="none"
          strokeWidth="4"
          strokeDasharray="10 10"
          className={`transition-colors duration-300 ${colors[stability]}`}
        />
      </svg>
    </div>
  );
};

export default function ScanningFlow() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [capturedImages, setCapturedImages] = useState<string[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [showInstruction, setShowInstruction] = useState(true);
  const [camError, setCamError] = useState<string | null>(null);

  // Camera init — only after the user taps Start
  useEffect(() => {
    if (!hasStarted) return;

    let stream: MediaStream | null = null;

    (async () => {
      try {
        setCamError(null);
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err: any) {
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setCamError("Camera access was denied. Please allow permissions in your browser settings.");
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          setCamError("No camera detected. Please connect a camera and refresh.");
        } else {
          setCamError("Failed to access the camera. Please check your device settings.");
        }
      }
    })();

    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [hasStarted]);

  // Per-step instruction countdown + end-of-scan logic
  useEffect(() => {
    if (!hasStarted) return;

    if (currentStep < VIEWS.length) {
      setShowInstruction(true);
      const timer = setTimeout(() => setShowInstruction(false), 3000);
      return () => clearTimeout(timer);
    }

    // All 5 captures done — fire notification (don't wait on it) and redirect
    fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scanId: `scan_${Date.now()}`,
        status: "completed",
        userId: "patient_123",
      }),
    }).catch((err) => console.error("Notify failed (non-blocking):", err));

    // Redirect independently so a slow/failed notify call doesn't strand the user
    const redirectTimer = setTimeout(() => router.push("/results"), 2000);
    return () => clearTimeout(redirectTimer);
  }, [currentStep, hasStarted, router]);

  const handleCapture = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      ctx.drawImage(video, 0, 0);
      setCapturedImages((prev) => [...prev, canvas.toDataURL("image/jpeg")]);
      setCurrentStep((prev) => prev + 1);
    }
  }, []);

  const scanDone = currentStep >= VIEWS.length;

  return (
    <div className="flex flex-col bg-black min-h-[100dvh] text-white">
      {/* Header */}
      <div className="p-4 w-full bg-zinc-900 border-b border-zinc-800 flex justify-between shrink-0">
        <h1 className="font-bold text-blue-400">DentalScan AI</h1>
        <span className="text-xs text-zinc-500">
          {hasStarted ? `Step ${Math.min(currentStep + 1, VIEWS.length)}/${VIEWS.length}` : "Setup"}
        </span>
      </div>

      {/* Main viewport */}
      <div className="flex-grow flex items-center justify-center w-full p-4">
        <div
          className={`relative w-full max-w-md ${
            hasStarted ? "aspect-[3/4]" : ""
          } bg-zinc-950 overflow-hidden border border-zinc-800 shadow-2xl rounded-2xl`}
        >
          {!hasStarted ? (
            /* ---------- Intro screen ---------- */
            <div className="bg-zinc-900 flex flex-col p-6 md:p-8 z-40 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex-1 flex flex-col justify-center">
                <h2 className="text-3xl font-bold text-white mb-2">Discovery Scan</h2>
                <p className="text-zinc-400 mb-8">
                  Complete a 5-angle capture to receive an instant AI-powered health report.
                </p>

                <div className="space-y-6">
                  <div className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
                      <ScanFace className="text-blue-400" size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">1. Frame your smile</h3>
                      <p className="text-sm text-zinc-400">Follow the on-screen guide to capture 5 distinct angles.</p>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0">
                      <Sparkles className="text-purple-400" size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">2. Instant Analysis</h3>
                      <p className="text-sm text-zinc-400">Our AI processes your images in real-time to identify potential issues.</p>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                      <MessageSquare className="text-green-400" size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">3. Clinic Review</h3>
                      <p className="text-sm text-zinc-400">Chat directly with your assigned clinic about your results.</p>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setHasStarted(true)}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-4 mt-8 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <Camera size={20} />
                Start Camera
              </button>
            </div>
          ) : camError ? (
            /* ---------- Camera error ---------- */
            <div className="text-center p-8 flex flex-col items-center justify-center h-full z-30">
              <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                <AlertCircle className="text-red-500" size={32} />
              </div>
              <h2 className="text-xl font-bold text-red-400 mb-2">Camera Unavailable</h2>
              <p className="text-sm text-zinc-400">{camError}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-6 px-6 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-full text-sm font-medium transition-colors"
              >
                Refresh Page
              </button>
            </div>
          ) : !scanDone ? (
            /* ---------- Active scanning ---------- */
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover absolute inset-0"
              />

              {!showInstruction && <GuidanceOverlay />}

              {showInstruction ? (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-30 p-6 text-center animate-in fade-in">
                  <h3 className="text-2xl font-bold text-blue-400 mb-2">
                    {VIEWS[currentStep].label}
                  </h3>
                  <p className="text-lg">{VIEWS[currentStep].instruction}</p>
                  <p className="mt-8 text-sm text-zinc-500 animate-pulse">Get ready...</p>
                </div>
              ) : (
                <div className="absolute bottom-6 left-0 right-0 p-4 text-center z-30 pointer-events-none">
                  <p className="text-sm font-medium bg-black/60 inline-block px-4 py-2 rounded-full backdrop-blur-md">
                    {VIEWS[currentStep].instruction}
                  </p>
                </div>
              )}
            </>
          ) : (
            /* ---------- Done ---------- */
            <div className="text-center flex flex-col items-center justify-center h-full p-10 z-30">
              <CheckCircle2 size={48} className="text-green-500 mx-auto mb-4 animate-in zoom-in" />
              <h2 className="text-xl font-bold">Scan Complete</h2>
              <p className="text-zinc-400 mt-2">Generating AI Report...</p>
            </div>
          )}
        </div>
      </div>

      {/* Controls + thumbnails (only while scanning) */}
      {hasStarted && (
        <div className="w-full shrink-0 flex flex-col items-center bg-zinc-950/50 border-t border-zinc-900 pb-8">
          <div className="p-6 w-full flex justify-center h-28 items-center">
            {!camError && !scanDone && !showInstruction && (
              <button
                onClick={handleCapture}
                className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center active:scale-90 transition-transform"
              >
                <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-lg">
                  <Camera className="text-black" />
                </div>
              </button>
            )}
          </div>

          <div className="flex gap-2 p-4 overflow-x-auto w-full max-w-md justify-center">
            {VIEWS.map((v, i) => (
              <div
                key={v.label}
                className={`w-14 h-16 sm:w-16 sm:h-20 rounded-md border-2 shrink-0 ${
                  i === currentStep ? "border-blue-500 bg-blue-500/10" : "border-zinc-800 overflow-hidden"
                }`}
              >
                {capturedImages[i] ? (
                  <img src={capturedImages[i]} className="w-full h-full object-cover" alt={v.label} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-700">
                    {i + 1}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}