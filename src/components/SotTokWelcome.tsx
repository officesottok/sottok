import { SotTokLogo } from "@/components/SotTokLogo";

export function SotTokHero({ splash = false }: { splash?: boolean }) {
  return <div className="st-hero">
    <div className="st-orbit" aria-hidden="true" />
    <div className="st-crown" aria-hidden="true">👑</div>
    <SotTokLogo size={splash ? 128 : 86} />
    <h1 className="st-wordmark"><span>SOT</span> TOK</h1>
    <div className="st-sub">Short Video App</div>
    <p className="st-tag">{splash ? "Create • Share • Download" : "Join the Fun!"}</p>
  </div>;
}

export function SotTokTheme() {
  return <style>{`
    .st-page { min-height:100svh; color:white; background:radial-gradient(ellipse at 10% 20%,#5520c6 0%,transparent 35%),radial-gradient(ellipse at 90% 48%,#005bc9 0%,transparent 37%),radial-gradient(ellipse at 25% 100%,#9d006c 0%,transparent 32%),#080b2b; }
    .st-hero { position:relative; isolation:isolate; display:flex; flex-direction:column; align-items:center; text-align:center; padding:20px 0 12px; }
    .st-orbit { position:absolute; z-index:-1; width:150px; height:150px; top:0; border:2px solid #43d9ff; border-radius:50%; box-shadow:0 0 22px #08a9ff, inset 0 0 20px #f02fcb; transform:rotate(-22deg) scaleY(.72); }
    .st-crown { position:absolute; top:0; left:calc(50% - 54px); font-size:25px; transform:rotate(-20deg); z-index:2; }
    .st-wordmark { font-size:clamp(36px,10vw,56px); line-height:1; font-weight:1000; font-style:italic; letter-spacing:-2px; color:#ffe500; text-shadow:3px 4px 0 #100b28,0 0 15px #f124bc; margin:4px 0; }
    .st-wordmark span { color:white; }
    .st-sub { background:linear-gradient(90deg,#ec006a,#8c19ff); border-radius:8px; padding:3px 18px; font-size:18px; font-weight:800; font-style:italic; }
    .st-tag { font-size:17px; font-weight:700; font-style:italic; color:#ffe45a; margin:8px 0 0; }
    .st-panel { background:#f9f7ff; color:#16112b; border:2px solid #f532bd; border-radius:22px; padding:16px; box-shadow:0 0 22px #9828f855; }
    .st-panel input { background:white !important; color:#16112b !important; border:1px solid #b8a9df !important; }
    .st-panel input::placeholder { color:#655d7c !important; }
    .st-panel button[type=submit], .st-panel button[type=button] { background:linear-gradient(100deg,#f00078,#7014ff); color:white; }
    .st-google { background:#fff !important; color:#18132d !important; border:1px solid #b8a9df !important; }
    .st-load { width:38px; height:38px; border:3px solid #ffffff44; border-top-color:#ff30b5; border-radius:50%; animation:st-spin 1s linear infinite; }
    @keyframes st-spin { to { transform:rotate(360deg); } }
  `}</style>;
}
