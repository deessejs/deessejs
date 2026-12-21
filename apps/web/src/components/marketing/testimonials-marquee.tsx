import type { CSSProperties, ReactNode } from "react"
import { TESTIMONIALS, type Testimonial } from "@/components/marketing/testimonials-data"

/**
 * Testimonials marquee — 12 placeholder quotes split into two
 * rows that scroll in opposite directions (top row right → left,
 * bottom row left → right via the `reverse` prop). Modelled on
 * the MagicUI Marquee component: CSS keyframe animation, content
 * duplicated for a seamless loop, edge fades on both sides, pause
 * on hover.
 *
 * The quotes are placeholder personas mapped to the four
 * archetypes in the home "Who it's for" section (indie hackers /
 * SaaS founders / enterprise / AI-native). They will be replaced
 * with real customer quotes as they come in.
 */

function TestimonialCard({ t }: { t: Testimonial }): ReactNode {
  return (
    <figure className="flex w-72 shrink-0 flex-col gap-3 border border-border bg-background p-6">
      <blockquote className="text-copy-14 leading-6 text-balance text-foreground [&:not(:first-child)]:mt-0">
        &ldquo;{t.quote}&rdquo;
      </blockquote>
      <figcaption className="flex items-center gap-3 pt-2">
        <span
          aria-hidden
          className="flex size-8 items-center justify-center rounded-full border border-border bg-muted/40 text-label-12 text-foreground"
        >
          {t.initials}
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-label-13 text-foreground">{t.author}</span>
          <span className="text-label-12 text-muted-foreground">{t.role}</span>
        </span>
      </figcaption>
    </figure>
  )
}

/**
 * Marquee — single scrolling row. Modelled on MagicUI: CSS-driven
 * loop via the `--duration` custom property, `pauseOnHover` to
 * freeze on hover, `reverse` to flip the direction.
 */
function Marquee({
  children,
  pauseOnHover = false,
  reverse = false,
  className,
}: {
  children: ReactNode
  pauseOnHover?: boolean
  reverse?: boolean
  className?: string
}): ReactNode {
  const animationStyle: CSSProperties = {
    animation: "marquee var(--duration) infinite linear",
    ...(reverse ? { animationDirection: "reverse" } : {}),
    ...(pauseOnHover
      ? { animationPlayState: "var(--play-state, running)" }
      : {}),
  }
  return (
    <div
      className={cn(
        "flex w-max gap-[var(--gap)]",
        pauseOnHover && "group-hover:[animation-play-state:paused]",
        className
      )}
      style={animationStyle}
      aria-hidden
    >
      {children}
    </div>
  )
}

// Inline minimal cn to avoid a useless import.
function cn(...classes: Array<string | false | undefined | null>): string {
  return classes.filter(Boolean).join(" ")
}

export function TestimonialsMarquee() {
  const firstRow = TESTIMONIALS.slice(0, 6)
  const secondRow = TESTIMONIALS.slice(6, 12)

  return (
    <div className="relative flex w-full flex-col items-center justify-center space-y-4 overflow-hidden py-6 [--duration:60s] [--gap:1rem]">
      <style>
        {`@keyframes marquee {
          0%   { transform: translateX(0); }
          100% { transform: translateX(calc(-100% - var(--gap))); }
        }`}
      </style>
      <Marquee pauseOnHover>
        {[...firstRow, ...firstRow].map((t, i) => (
          <TestimonialCard key={`top-${t.initials}-${i}`} t={t} />
        ))}
      </Marquee>
      <Marquee reverse pauseOnHover>
        {[...secondRow, ...secondRow].map((t, i) => (
          <TestimonialCard key={`bottom-${t.initials}-${i}`} t={t} />
        ))}
      </Marquee>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-background" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-background" />
    </div>
  )
}
