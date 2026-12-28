import { Brackets } from '@/components/common/brackets';

export interface Box { x: number; y: number; w: number; h: number }

interface ScreenshotViewProps {
  src: string;
  alt: string;
  /** Size of the whole screenshot, in the same pixels as box and top */
  width: number;
  height: number;
  box: Box | null;
  /** Where to scroll to when there is no box */
  top?: number | null;
  /** Zoom in on the box */
  zoom?: boolean;
}

const ASPECT = 16 / 10;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/** One screen of a screenshot, moved to and marking the part that matters. */
export function ScreenshotView({ src, alt, width, height, box, top = null, zoom = true }: ScreenshotViewProps) {
  // The part of the screenshot to show: the box with room around it, or the full width
  const viewWidth = box && zoom ? clamp(Math.max(box.w * 1.5, box.h * 1.5 * ASPECT), width * 0.5, width) : width;
  const viewHeight = viewWidth / ASPECT;
  const left = box ? clamp(box.x + box.w / 2 - viewWidth / 2, 0, width - viewWidth) : 0;
  const centered = box ? box.y + box.h / 2 - viewHeight / 2 : top ?? 0;
  const viewTop = clamp(box && box.h > viewHeight ? box.y - 20 : centered, 0, height - viewHeight);
  const scale = width / viewWidth;
  const percent = (value: number, of: number) => `${(value / of) * 100}%`;

  return (
    <div className="relative overflow-hidden bg-slate-100" style={{ aspectRatio: ASPECT, contain: 'size paint' /* keeps the tall image from being split across printed pages */ }}>
      <div
        className="absolute inset-x-0 top-0 origin-top-left transition-transform duration-700 ease-in-out motion-reduce:transition-none"
        style={{
          aspectRatio: `${width} / ${height}`,
          transform: `scale(${scale}) translate(-${percent(left, width)}, -${percent(viewTop, height)})`,
        }}
      >
        <img src={src} alt={alt} className="block w-full h-full" />
        {box && (
          <div
            className="absolute"
            style={{
              left: percent(box.x, width),
              top: percent(box.y, height),
              width: percent(box.w, width),
              height: percent(box.h, height),
              boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.46)',
            }}
          >
            <div className="absolute" style={{ inset: -10 / scale }}>
              <Brackets className="border-teal-400" size={24 / scale} thickness={5 / scale} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
