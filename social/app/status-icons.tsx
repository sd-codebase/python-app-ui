/** Signal, Wi-Fi and battery, at the right of the phone's status bar. Takes the bar's text colour. */
export default function StatusIcons() {
  return (
    <svg width="80" height="14" viewBox="0 0 80 14" fill="currentColor" style={{ position: "absolute", right: 30, top: 22 }} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={i * 5} y={9 - i * 3} width="3.4" height={4 + i * 3} rx="0.8" />
      ))}
      <path d="M31.5 13 28.9 10.2a3.8 3.8 0 0 1 5.2 0z" />
      <path d="M26.3 7.4a7.6 7.6 0 0 1 10.4 0M23.4 4.3a11.8 11.8 0 0 1 16.2 0" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <rect x="47" y="0.75" width="26" height="12.5" rx="4" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
      <rect x="49" y="2.75" width="22" height="8.5" rx="2.4" />
      <path d="M75 4.8v4.4a2.4 2.4 0 0 0 0-4.4z" fillOpacity="0.45" />
    </svg>
  );
}
