// One small drawing per piece of equipment. Frames use the text colour; the part you
// grip, sit on or lift is in the accent colour.
const A = 'stroke-accent-text'

const ICONS = {
  dumbbells: <><path d="M16 24h16" /><path className={A} d="M10 15v18M16 12v24M32 12v24M38 15v18" /></>,
  barbell: <><path d="M3 24h42" /><path className={A} d="M11 12v24M17 15v18M31 15v18M37 12v24" /></>,
  ezBar: <><path d="M4 24h9l5-5 6 8 6-8 5 5h9" /><path className={A} d="M9 15v18M39 15v18" /></>,
  plates: <><circle className={A} cx="20" cy="26" r="15" /><circle cx="20" cy="26" r="3" /><path d="M31 11a15 15 0 0 1 0 30" /></>,
  kettlebells: <><path d="M17 20c-3-12 17-12 14 0" /><path className={A} d="M17 19c-12 6-9 22-1 22h16c8 0 11-16-1-22-4-2-10-2-14 0Z" /></>,
  chestPressMachine: <><path d="M10 6v36M6 42h36" /><path d="M10 12h16l6 10" /><path className={A} d="M32 16v14M16 22v12h12" /></>,
  latPulldownMachine: <><path d="M10 42V6h22v8M6 42h36" /><path className={A} d="M20 14h24M24 34h16" /><path d="M32 34v8" /></>,
  seatedRowMachine: <><path d="M4 40h40M8 40V20M8 28h14" /><path className={A} d="M24 22v12M28 33h14" /><path d="M35 33v7" /></>,
  legPressMachine: <><path d="M4 42h40M12 42l24-28" /><path className={A} d="M30 6l12 12M8 26l8 12h10" /></>,
  legExtensionMachine: <><path d="M14 8v20h16M14 28v14M8 42h24" /><path d="M30 28l8 10" /><path className={A} d="M34 42l10-8M10 12v14" /></>,
  legCurlMachine: <><path d="M4 28h30M10 28v14M28 28v14" /><path className={A} d="M6 22h24" /><path d="M34 28l6-10" /><circle className={A} cx="40" cy="14" r="4" /></>,
  pecDeckMachine: <><path d="M24 8v34M14 42h20" /><path className={A} d="M8 12v18M40 12v18M18 32h12" /><path d="M8 12h12M28 12h12" /></>,
  shoulderPressMachine: <><path d="M14 18v24M8 42h24M14 30h14v12" /><path className={A} d="M6 10h14M28 10h14" /><path d="M14 18l-2-8M14 18l20-8" /></>,
  cableMachine: <><path d="M8 44V4h32v40" /><circle cx="14" cy="10" r="3" /><circle cx="34" cy="10" r="3" /><path className={A} d="M14 13l6 17M34 13l-6 17M16 32h8M24 32h8" /></>,
  smithMachine: <><path d="M10 4v40M38 4v40M4 44h40M10 4h28" /><path className={A} d="M4 22h40M6 16v12M42 16v12" /></>,
  pullUpBar: <><path d="M10 44V10M38 44V10M4 44h40" /><path className={A} d="M6 10h36" /><path d="M20 10v8M28 10v8" /></>,
  resistanceBands: <><path className={A} d="M16 14c-14 8-10 30 6 28 14-2 24-24 14-32-5-4-12-1-20 4Z" /><path d="M20 20c-8 6-6 16 3 15 8-1 14-13 9-18-3-3-7-1-12 3Z" /></>,
  pushUpHandles: <><path d="M4 38h16M28 38h16M7 38l2-14M17 38l-2-14M31 38l2-14M41 38l-2-14" /><path className={A} d="M5 22h14M29 22h14" /></>,
  bench: <><path d="M10 26v14M38 26v14M6 40h8M34 40h8" /><path className={A} d="M5 22h38" /></>,
  adjustableBench: <><path d="M14 32v10M36 32v10M8 42h32M22 32l-4-8" /><path className={A} d="M24 30h18M24 30L8 10" /></>,
  yogaMat: <><path d="M12 12h26a6 12 0 0 1 0 24H12" /><ellipse className={A} cx="12" cy="24" rx="7" ry="12" /><ellipse cx="12" cy="24" rx="2.5" ry="5" /></>,
  squatRack: <><path d="M12 44V4M36 44V4M6 44h36M12 4h24" /><path className={A} d="M3 18h42M6 12v12M42 12v12" /><path d="M12 32h7M36 32h-7" /></>,
}

export function EquipmentIcon({ id, className = 'size-12' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[id]}
    </svg>
  )
}
