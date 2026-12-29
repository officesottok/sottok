import { useId } from "react";

export function SotTokLogo({ size = 92 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="SOT TOK">
      <defs>
        <linearGradient id={id + "r"} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ff258a"/><stop offset=".28" stopColor="#a62dff"/><stop offset=".52" stopColor="#28baff"/><stop offset=".72" stopColor="#36e59b"/><stop offset="1" stopColor="#ffae32"/>
        </linearGradient>
        <radialGradient id={id + "g"}><stop stopColor="#80edff"/><stop offset="1" stopColor="#1765cb"/></radialGradient>
      </defs>
      <path d="M87 22 C63 5 23 16 18 39 C12 62 36 69 57 72 C76 75 83 81 76 89 C66 101 39 98 25 87 L13 103 C39 122 82 117 98 94 C115 69 91 53 66 49 C46 46 36 43 42 35 C49 25 70 27 80 34 Z" fill={"url(#"+id+"r)"} stroke="#ffffff" strokeOpacity=".3" strokeWidth="2"/>
      <path d="M49 45 L49 77 L76 61 Z" fill="white" stroke="#fff" strokeLinejoin="round" strokeWidth="3"/>
      <circle cx="91" cy="24" r="15" fill={"url(#"+id+"g)"} stroke="#a4f1ff" strokeWidth="2"/>
      <path d="M79 19 Q91 12 103 20 M77 26 Q91 32 105 26 M91 10 Q82 24 91 38 Q100 24 91 10" fill="none" stroke="#b8f5ff" strokeWidth="1.3"/>
    </svg>
  );
}
