"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Thin progress bar at the top of the page during route transitions.
 * No external dependencies — uses CSS animation from globals.css.
 *
 * Shows a gradient bar that animates from 0 → 80% while loading,
 * then snaps to 100% and fades out when the route change completes.
 */
export function NavProgress() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const prevPathname = useRef(pathname);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    // Route changed — show progress bar
    if (prevPathname.current !== pathname) {
      // Start animation
      setVisible(true);
      setProgress(30);

      // Simulate progress to ~80% over time
      const t1 = setTimeout(() => setProgress(60), 150);
      const t2 = setTimeout(() => setProgress(80), 400);

      // Complete and hide
      const t3 = setTimeout(() => {
        setProgress(100);
        timerRef.current = setTimeout(() => {
          setVisible(false);
          setProgress(0);
        }, 300);
      }, 200);

      prevPathname.current = pathname;

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(timerRef.current);
      };
    }
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="nav-progress" role="progressbar" aria-valuenow={progress}>
      <div className="nav-progress-bar" style={{ width: `${progress}%` }} />
    </div>
  );
}
