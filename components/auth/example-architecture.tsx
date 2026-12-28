import type { ReactNode } from "react"

const PROMPT = "A link shortener with a cache and click analytics"

interface StepProps {
  /** Position in the request path. Later steps appear later. */
  order: number
  children: ReactNode
}

function Step({ order, children }: StepProps) {
  return (
    <g
      className="animate-in fade-in-0 fill-mode-both duration-500 motion-reduce:animate-none"
      style={{ animationDelay: `${order * 250}ms` }}
    >
      {children}
    </g>
  )
}

function Edge({ d }: { d: string }) {
  return (
    <path
      d={d}
      markerEnd="url(#example-arrow)"
      className="fill-none stroke-copy-muted"
    />
  )
}

interface LabelProps {
  x: number
  y: number
  children: string
}

function Label({ x, y, children }: LabelProps) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      className="fill-copy-primary stroke-none text-[14px] font-medium"
    >
      {children}
    </text>
  )
}

function Cylinder({ y, label }: { y: number; label: string }) {
  return (
    <>
      <path
        d={`M280 ${y + 8} v46 a45 8 0 0 0 90 0 v-46 a45 8 0 0 0 -90 0 a45 8 0 0 0 90 0`}
      />
      <Label x={325} y={y + 36}>
        {label}
      </Label>
    </>
  )
}

export function ExampleArchitecture() {
  return (
    <figure className="flex flex-col gap-8">
      <figcaption className="text-base text-copy-primary">
        “{PROMPT}”
      </figcaption>
      <svg
        viewBox="0 0 520 266"
        preserveAspectRatio="xMinYMid"
        role="img"
        aria-label="Example architecture: a browser calls an API, which reads from a cache and a links database and sends clicks through a queue to analytics."
        className="max-h-[36dvh] w-full fill-background stroke-brand"
        strokeWidth={1.5}
      >
        <defs>
          <marker
            id="example-arrow"
            viewBox="0 0 8 8"
            refX={7}
            refY={4}
            markerWidth={6}
            markerHeight={6}
            orient="auto"
          >
            <path d="M0 0 L8 4 L0 8 z" className="fill-copy-muted stroke-none" />
          </marker>
        </defs>

        <Step order={1}>
          <circle cx={38} cy={133} r={36} />
          <Label x={38} y={133}>
            Browser
          </Label>
        </Step>
        <Step order={2}>
          <Edge d="M75 133 H118" />
          <rect x={120} y={109} width={90} height={48} rx={24} />
          <Label x={165} y={133}>
            API
          </Label>
        </Step>
        <Step order={3}>
          <Edge d="M245 133 V40 Q245 32 253 32 H278" />
          <Cylinder y={2} label="Cache" />
          <Edge d="M211 133 H278" />
          <Cylinder y={102} label="Links" />
        </Step>
        <Step order={4}>
          <Edge d="M245 133 V226 Q245 234 253 234 H278" />
          <rect x={280} y={210} width={90} height={48} rx={6} />
          <Label x={325} y={234}>
            Clicks
          </Label>
        </Step>
        <Step order={5}>
          <Edge d="M371 234 H408" />
          <rect x={410} y={210} width={108} height={48} rx={24} />
          <Label x={464} y={234}>
            Analytics
          </Label>
        </Step>
      </svg>
    </figure>
  )
}
