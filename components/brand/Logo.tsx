import { useId } from "react";

export function LogoMark({ size = 42 }: { size?: number }) {
  const instanceId = useId().replace(/:/g, "");
  const hardhatGradientId = `zh-hardhat-${instanceId}`;
  const shieldGradientId = `zh-shield-${instanceId}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={hardhatGradientId} x1="12" y1="5" x2="52" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8BE7A9" />
          <stop offset="1" stopColor="#16C65B" />
        </linearGradient>
        <linearGradient id={shieldGradientId} x1="9" y1="31" x2="55" y2="57" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EAF9EF" />
        </linearGradient>
      </defs>
      <path d="M8 35c0-15.46 10.54-28 24-28s24 12.54 24 28H8Z" fill={`url(#${hardhatGradientId})`} stroke="#079447" strokeWidth="2"/>
      <path d="M32 8v24M18 15l4 17M46 15l-4 17" stroke="#F5FCF7" strokeWidth="3.2" strokeLinecap="round"/>
      <path d="M5 34h54v6c0 3.31-2.69 6-6 6H11c-3.31 0-6-2.69-6-6v-6Z" fill="#079447" stroke="#16C65B" strokeWidth="2"/>
      <path d="M12 44c2.5 8.2 10.2 14 20 14s17.5-5.8 20-14H12Z" fill={`url(#${shieldGradientId})`} stroke="#079447" strokeWidth="2"/>
      <path d="M20 48h24M25 53h14" stroke="#079447" strokeWidth="3" strokeLinecap="round"/>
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
