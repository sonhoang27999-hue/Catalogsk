/**
 * Trình xem video 360° (equirectangular 2:1) bằng three.js, nạp động.
 * Video dán lên mặt trong hình cầu; khách kéo để xoay, lăn chuột/chụm để phóng to.
 * Tự phát ở chế độ tắt tiếng (trình duyệt chặn phát có tiếng khi chưa chạm), có nút bật tiếng.
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { clampVideoFov, dragToLook } from "@/lib/immersive";

type Props = {
  url: string;
  onError?: (message: string) => void;
};

export default function Video360Viewer({ url, onError }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const errorRef = useRef(onError);
  errorRef.current = onError;
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !url) return;

    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("webkit-playsinline", "");
    video.preload = "auto";
    video.src = url;
    videoRef.current = video;

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      host.clientWidth / Math.max(1, host.clientHeight),
      0.1,
      100,
    );
    const geometry = new THREE.SphereGeometry(10, 64, 32);
    geometry.scale(-1, 1, 1);
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    const material = new THREE.MeshBasicMaterial({ map: texture });
    scene.add(new THREE.Mesh(geometry, material));

    let look = { lon: 0, lat: 0 };
    let dirty = true;
    const target = new THREE.Vector3();
    const draw = () => {
      const phi = THREE.MathUtils.degToRad(90 - look.lat);
      const theta = THREE.MathUtils.degToRad(look.lon);
      target.set(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
      camera.lookAt(target);
      renderer.render(scene, camera);
    };

    let frame = 0;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      if (!dirty && video.paused) return;
      dirty = false;
      draw();
    };
    frame = requestAnimationFrame(loop);

    // Kéo để xoay; hai ngón để phóng to.
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const dist = () => {
      const [a, b] = [...pointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const setFov = (fov: number) => {
      camera.fov = clampVideoFov(fov);
      camera.updateProjectionMatrix();
      dirty = true;
    };
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) pinch = dist();
      canvas.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const d = dist();
        if (pinch > 0 && d > 0) setFov(camera.fov * (pinch / d));
        pinch = d;
        return;
      }
      look = dragToLook(
        look,
        e.clientX - prev.x,
        e.clientY - prev.y,
        camera.fov,
        host.clientHeight,
      );
      dirty = true;
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      pinch = 0;
      if (!pointers.size) canvas.style.cursor = "grab";
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setFov(camera.fov + e.deltaY * 0.05);
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", wheel, { passive: false });

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      dirty = true;
    });
    ro.observe(host);

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onReady = () => {
      setReady(true);
      dirty = true;
    };
    const onFail = () =>
      errorRef.current?.(
        "Không phát được video 360° trên thiết bị này. Hãy thử Chrome hoặc Safari mới nhất.",
      );
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("loadeddata", onReady);
    video.addEventListener("error", onFail);
    video.play().catch(() => {});

    // Ra khỏi màn hình thì tạm dừng để đỡ tốn pin và dữ liệu.
    const io = new IntersectionObserver(([e]) => {
      if (e && !e.isIntersecting) video.pause();
    });
    io.observe(host);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("loadeddata", onReady);
      video.removeEventListener("error", onFail);
      video.pause();
      video.removeAttribute("src");
      video.load();
      videoRef.current = null;
      texture.dispose();
      material.dispose();
      geometry.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [url]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const btn =
    "grid size-9 place-items-center rounded-full bg-background/80 text-foreground backdrop-blur";
  return (
    <div
      ref={hostRef}
      className="absolute inset-0 bg-black"
      data-video360
      data-ready={ready ? "true" : "false"}
    >
      {!ready ? (
        <p className="pointer-events-none absolute inset-0 z-[1] grid place-items-center text-xs text-white/80">
          Đang tải video 360°…
        </p>
      ) : null}
      <div className="absolute bottom-2 left-2 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Tạm dừng" : "Phát"}
          className={btn}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}
          className={btn}
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      </div>
    </div>
  );
}
