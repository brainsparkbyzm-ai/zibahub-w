export function LogoMark({ size = 42 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 3 61 32 32 61 3 32 32 3Z" fill="#F97316" />
      <path d="M42 16H22l-4 5h16L19 42h23l4-5H29L42 16Z" fill="#fff" />
      <path d="M8 32 32 8l24 24-24 24L8 32Z" stroke="#FDBA74" strokeWidth="1.5" />
    </svg>
  );
}

export function Wordmark({ tagline = true }: { tagline?: boolean }) {
  return (
    <span className="zh-wordmark" aria-label="ZibaHub">
      <strong><span className="zh-word-ziba">Ziba</span><span className="zh-word-hub">Hub</span></strong>
      {tagline ? <small>Skilled trades. Brighter futures.</small> : null}
    </span>
  );
}
