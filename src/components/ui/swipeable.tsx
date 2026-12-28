"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";

type SwipeableProps = {
  children: React.ReactNode;
  leftAction?: React.ReactNode; // Revealed when swiping right (e.g. Edit)
  rightAction?: React.ReactNode; // Revealed when swiping left (e.g. Delete)
  className?: string;
};

export function Swipeable({
  children,
  leftAction,
  rightAction,
  className,
}: SwipeableProps) {
  const [offsetX, setOffsetX] = React.useState(0);
  const [swiping, setSwiping] = React.useState(false);
  const startX = React.useRef(0);
  const maxReveal = 80; // pixels to reveal action buttons

  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX - offsetX;
    setSwiping(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!swiping) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - startX.current;

    // Clamp offset to action availability
    let clamped = diff;
    if (diff > 0 && !leftAction) clamped = 0; // Prevent swipe right if no left action
    if (diff < 0 && !rightAction) clamped = 0; // Prevent swipe left if no right action

    // Clamp to max reveal plus resistance
    if (clamped > maxReveal) clamped = maxReveal + (clamped - maxReveal) * 0.2;
    if (clamped < -maxReveal)
      clamped = -maxReveal + (clamped + maxReveal) * 0.2;

    setOffsetX(clamped);
  };

  const handleTouchEnd = () => {
    setSwiping(false);

    // Snap to positions
    if (offsetX > maxReveal * 0.5 && leftAction) {
      triggerHaptic(15);
      setOffsetX(maxReveal);
    } else if (offsetX < -maxReveal * 0.5 && rightAction) {
      triggerHaptic(15);
      setOffsetX(-maxReveal);
    } else {
      setOffsetX(0);
    }
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden w-full select-none touch-pan-y",
        className,
      )}
      data-testid="swipeable-wrapper"
    >
      {/* Background Actions Layer */}
      <div
        className="absolute inset-0 flex items-center justify-between pointer-events-auto"
        // Out of reach of keyboard and screen readers until swiped into view.
        inert={offsetX === 0}
      >
        {/* Left Action (Edit) */}
        {leftAction && (
          <div
            className="flex h-full items-center justify-start bg-primary text-primary-foreground font-semibold rounded-l-lg transition-opacity duration-150"
            style={{
              width: `${maxReveal}px`,
              opacity: offsetX > 10 ? 1 : 0,
            }}
            data-testid="swipe-left-action"
          >
            {leftAction}
          </div>
        )}

        {/* Right Action (Delete) */}
        {rightAction && (
          <div
            className="flex h-full items-center justify-end bg-destructive text-destructive-foreground font-semibold rounded-r-lg ml-auto transition-opacity duration-150"
            style={{
              width: `${maxReveal}px`,
              opacity: offsetX < -10 ? 1 : 0,
            }}
            data-testid="swipe-right-action"
          >
            {rightAction}
          </div>
        )}
      </div>

      {/* Foreground Swipeable Content Layer */}
      <div
        className={cn(
          "relative z-10 w-full bg-background transition-transform duration-200 ease-out",
          !swiping && "duration-300",
        )}
        style={{ transform: `translateX(${offsetX}px)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        data-testid="swipeable-content"
      >
        {children}
      </div>
    </div>
  );
}
