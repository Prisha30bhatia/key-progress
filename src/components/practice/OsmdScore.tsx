import { useEffect, useRef, useState } from "react";
import type { OpenSheetMusicDisplay, Note as OsmdNote } from "opensheetmusicdisplay";
import { extractNotesFromOsmd } from "@/lib/practice/scoreLoaders";
import type { LoadedScore } from "@/lib/practice/types";
import { NOTE_COLORS, type NoteStatus } from "./noteColors";

interface OsmdScoreProps {
  /** MusicXML text, or the binary string of a compressed .mxl file. */
  source: string;
  statuses: Record<string, NoteStatus>;
  onLoaded: (score: LoadedScore) => void;
  onError: (message: string) => void;
}

/** Renders a MusicXML score and colours individual noteheads by their practice result. */
export const OsmdScore = ({ source, statuses, onLoaded, onError }: OsmdScoreProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const osmdRef = useRef<OpenSheetMusicDisplay | null>(null);
  const notesRef = useRef<Map<string, OsmdNote[]>>(new Map());
  const [renderCount, setRenderCount] = useState(0);
  const onLoadedRef = useRef(onLoaded);
  const onErrorRef = useRef(onError);
  onLoadedRef.current = onLoaded;
  onErrorRef.current = onError;

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!containerRef.current) return;
      try {
        const { OpenSheetMusicDisplay } = await import("opensheetmusicdisplay");
        if (cancelled || !containerRef.current) return;
        containerRef.current.innerHTML = "";
        const osmd = new OpenSheetMusicDisplay(containerRef.current, {
          autoResize: true,
          backend: "svg",
          drawTitle: true,
          drawPartNames: false,
          drawMeasureNumbers: true,
          drawingParameters: "compacttight",
        });
        await osmd.load(source);
        if (cancelled) return;
        osmd.render();
        osmdRef.current = osmd;
        const { score, osmdNotes } = extractNotesFromOsmd(osmd);
        notesRef.current = osmdNotes;
        onLoadedRef.current(score);
        setRenderCount((c) => c + 1);
        // Re-apply colours after OSMD redraws on resize.
        const observer = new ResizeObserver(() => setRenderCount((c) => c + 1));
        observer.observe(containerRef.current);
        cleanupObserver = () => observer.disconnect();
      } catch (e) {
        console.error(e);
        if (!cancelled) onErrorRef.current("This MusicXML file couldn't be read. Try exporting it again from your notation app.");
      }
    };
    let cleanupObserver = () => {};
    run();
    return () => {
      cancelled = true;
      cleanupObserver();
    };
  }, [source]);

  useEffect(() => {
    const osmd = osmdRef.current;
    if (!osmd) return;
    // Wait a frame so an auto-resize redraw has finished.
    const handle = requestAnimationFrame(() => {
      for (const [id, notes] of notesRef.current) {
        const status = statuses[id];
        const color = status ? NOTE_COLORS[status] : "#000000";
        for (const note of notes) {
          const gNote = osmd.EngravingRules.GNote(note) as unknown as { getNoteheadSVGs?: () => HTMLElement[] } | undefined;
          for (const head of gNote?.getNoteheadSVGs?.() ?? []) {
            head.querySelectorAll("path").forEach((p) => {
              p.setAttribute("fill", color);
              p.setAttribute("stroke", color);
            });
          }
        }
      }
    });
    return () => cancelAnimationFrame(handle);
  }, [statuses, renderCount]);

  return <div ref={containerRef} className="w-full overflow-x-auto bg-white" />;
};
