import { useState, useEffect, useCallback, useRef } from "react";

// ════════════════════════════════════════════════════════════════
//  CONFIG
// ════════════════════════════════════════════════════════════════

const CONFIG = {
  salonName: "NH Barber",
  city: "Roubaix",
  openDays: 14,
  cancelDeadlineHours: 2,
  // En prod: import.meta.env.VITE_API_URL
  API_URL: typeof import !== "undefined" && typeof process !== "undefined"
    ? (process.env?.VITE_API_URL || "http://localhost:3001/api")
    : null,
};

const HAIRDRESSERS = {
  y: { id:"y", name:"Y", title:"Coiffeur Barbier", emoji:"✦",
       primary:"#B87340", light:"#F5E6D5", mid:"#E0B896", dark:"#6B3F1A",
       bg:"#FDF7F0", accent:"#D9936A", grad:"linear-gradient(135deg,#C17F5A,#E8A87C,#F5D6B0)" },
  z: { id:"z", name:"Z", title:"Coiffeur Barbier", emoji:"◆",
       primary:"#2A7080", light:"#D0EBF0", mid:"#7EC8D4", dark:"#164A56",
       bg:"#EFF8FA", accent:"#45A8B8", grad:"linear-gradient(135deg,#2E7D8A,#4EAAB8,#89C5CF)" },
};

const SERVICES = [
  { id:"coupe",    label:"Coupe Cheveux",     icon:"✂️", duration:45,  priceLabel:"20 €" },
  { id:"barbe_ch", label:"Barbe + Cheveux",   icon:"🪒", duration:60,  priceLabel:"30 €" },
  { id:"barbe",    label:"Barbe",             icon:"🧔", duration:30,  priceLabel:"10 – 20 €" },
  { id:"colo",     label:"Coloration",        icon:"🎨", duration:30,  priceLabel:"5 – 10 €" },
  { id:"lissage",  label:"Lissage Brésilien", icon:"✨", duration:60,  priceLabel:"à partir de 20 €" },
  { id:"liss_cp",  label:"Lissage + Coupe",   icon:"💫", duration:120, priceLabel:"à partir de 40 €" },
];

const HOURS = [
  "09:00","09:30","10:00","10:30","11:00","11:30","12:00","12:30",
  "14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30","18:00",
];

// ════════════════════════════════════════════════════════════════
//  API SERVICE LAYER
//  En mode démo (pas d'API_URL) → fallback sur window.storage
// ════════════════════════════════════════════════════════════════

const StorageFallback = {
  async get(k) { try { const r=await window.storage.get(k,true); return r?JSON.parse(r.value):null; } catch{return null;} },
  async set(k,v) { try{await window.storage.set(k,JSON.stringify(v),true);return true;}catch{return false;} },
};

class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

const ApiService = {
  _token: null,
  _tokenExpiry: null,

  setToken(token) {
    this._token = token;
    // JWT payload → exp
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      this._tokenExpiry = payload.exp * 1000;
    } catch { this._tokenExpiry = Date.now() + 8 * 3600_000; }
    sessionStorage.setItem("salon_token", token);
  },

  getToken() {
    if (this._token) return this._token;
    const stored = sessionStorage.getItem("salon_token");
    if (stored) { this.setToken(stored); return stored; }
    return null;
  },

  isTokenValid() {
    return this._tokenExpiry && Date.now() < this._tokenExpiry - 60_000;
  },

  clearToken() {
    this._token = null; this._tokenExpiry = null;
    sessionStorage.removeItem("salon_token");
  },

  async _fetch(path, opts = {}) {
    if (!CONFIG.API_URL) throw new ApiError("Mode démo — API non configurée.", 0);
    const token = this.getToken();
    const res = await fetch(`${CONFIG.API_URL}${path}`, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {}),
      },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: res.statusText }));
      throw new ApiError(body.error || "Erreur réseau.", res.status);
    }
    return res.json();
  },

  // ── Auth ────────────────────────────────────────────────
  async login(hairdresserId, pin) {
    const data = await this._fetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ hairdresserId, pin }),
    });
    this.setToken(data.token);
    return data.hairdresser;
  },

  // ── Disponibilités ──────────────────────────────────────
  async getAvailability(hairdresserId) {
    return this._fetch(`/availability/${hairdresserId}`);
  },

  async getFreeSlots(hairdresserId, date) {
    const data = await this._fetch(`/availability/${hairdresserId}/${date}`);
    return data.freeSlots;
  },

  async setAvailability(hairdresserId, date, slots) {
    return this._fetch(`/availability/${hairdresserId}/${date}`, {
      method: "PUT",
      body: JSON.stringify({ slots }),
    });
  },

  // ── Réservations ────────────────────────────────────────
  async createBooking(payload) {
    return this._fetch("/bookings", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async cancelBookingByRef(ref) {
    return this._fetch(`/bookings/${ref}`, { method: "DELETE" });
  },

  async getAdminBookings(date) {
    const qs = date ? `?date=${date}` : "";
    return this._fetch(`/bookings${qs}`);
  },

  async updateBookingStatus(ref, status) {
    return this._fetch(`/bookings/${ref}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },
};

// ════════════════════════════════════════════════════════════════
//  VALIDATION
// ════════════════════════════════════════════════════════════════

const V = {
  name:  v => (!v?.trim()?"Requis.":v.trim().length<2?"Min 2 car.":v.trim().length>60?"Trop long.":!/^[a-zA-ZÀ-ÿ\s\-']+$/.test(v.trim())?"Lettres uniquement.":null),
  phone: v => (!v?.trim()?null:v.replace(/\D/g,"").length<10?"10 chiffres min.":null),
  email: v => (!v?.trim()?null:!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())?"Email invalide.":null),
  pin:   v => (!v?"Requis.":!/^\d{4}$/.test(v)?"4 chiffres.":null),
  ref:   v => (!v?.trim()?"Requis.":!/^ATL-[A-Z0-9]{6}$/.test(v.trim().toUpperCase())?"Format: ATL-XXXXXX":null),
};

// ════════════════════════════════════════════════════════════════
//  HOOKS
// ════════════════════════════════════════════════════════════════

const todayStr = () => new Date().toISOString().split("T")[0];
const next14   = () => Array.from({length:CONFIG.openDays},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i);return d.toISOString().split("T")[0];});
const fmtLong  = s => new Date(s+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});
const fmtShort = s => new Date(s+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"});
const fmtPhone = v => v.replace(/\D/g,"").slice(0,10).replace(/(\d{2})(?=\d)/g,"$1 ").trim();
const genFallbackRef = () => "ATL-"+Array.from({length:6},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random()*32)]).join("");

// Gestion disponibilités (API ou fallback storage)
function useAvailability(hId) {
  const [avail, setAvail] = useState({}); // { "2026-03-12": ["09:00",...] }
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!hId) return;
    setLoading(true);
    try {
      if (CONFIG.API_URL) {
        const data = await ApiService.getAvailability(hId);
        setAvail(data.availability || {});
      } else {
        const raw = await StorageFallback.get("availability") || {};
        // Convertir format storage → format API { date: [slots] }
        const byDate = {};
        for (const [k, slots] of Object.entries(raw)) {
          if (k.startsWith(hId + "_")) {
            const date = k.replace(hId + "_", "");
            byDate[date] = slots;
          }
        }
        setAvail(byDate);
      }
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, [hId]);

  useEffect(() => { load(); }, [load]);
  return { avail, setAvail, loading, reload: load };
}

// Réservations admin
function useAdminBookings(hId, date) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!hId || !date) return;
    setLoading(true);
    try {
      if (CONFIG.API_URL) {
        const rows = await ApiService.getAdminBookings(date);
        setBookings(rows);
      } else {
        const raw = await StorageFallback.get("appointments") || {};
        const k = `${hId}_${date}`;
        setBookings((raw[k] || []).sort((a,b)=>a.slot.localeCompare(b.slot)));
      }
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, [hId, date]);

  useEffect(() => { load(); }, [load]);
  return { bookings, setBookings, loading, reload: load };
}

// Créneaux libres pour le tunnel client
function useFreeSlots(hId, date) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hId || !date) return;
    setLoading(true);
    (async () => {
      try {
        if (CONFIG.API_URL) {
          const free = await ApiService.getFreeSlots(hId, date);
          setSlots(free);
        } else {
          const avail = await StorageFallback.get("availability") || {};
          const appts = await StorageFallback.get("appointments") || {};
          const k = `${hId}_${date}`;
          const booked = (appts[k]||[]).filter(a=>a.status!=="cancelled").map(a=>a.slot);
          setSlots((avail[k]||[]).filter(s=>!booked.includes(s)));
        }
      } catch(e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [hId, date]);

  return { slots, loading };
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((message, type="success") => {
    const id = Date.now()+Math.random();
    setToasts(p=>[...p,{id,message,type}]);
    setTimeout(()=>setToasts(p=>p.filter(t=>t.id!==id)),3800);
  },[]);
  return { toasts, show };
}

// PIN lockout côté client (complète le lockout serveur)
function usePinAuth(hId) {
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(null);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const timer = useRef(null);
  const isLocked = lockedUntil && Date.now() < lockedUntil;

  useEffect(() => {
    if (!lockedUntil) return;
    const tick = () => {
      const left = Math.ceil((lockedUntil-Date.now())/1000);
      if (left<=0){setCountdown(0);setLockedUntil(null);clearInterval(timer.current);}
      else setCountdown(left);
    };
    tick(); timer.current=setInterval(tick,1000);
    return ()=>clearInterval(timer.current);
  },[lockedUntil]);

  const verify = useCallback(async(pin) => {
    if (isLocked) return {ok:false,error:`Bloqué ${countdown}s.`};
    setLoading(true);
    try {
      if (CONFIG.API_URL) {
        // Vraie auth JWT
        try {
          await ApiService.login(hId, pin);
          setAttempts(0);
          return {ok:true};
        } catch(e) {
          if (e.status===429) { setLockedUntil(Date.now()+30_000); setAttempts(0); }
          else { setAttempts(a=>a+1); }
          return {ok:false, error:e.message};
        }
      } else {
        // Fallback démo: SHA-256 côté client
        const buf = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(pin));
        const hash = Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
        const DEMO_HASHES = {
          y: await hashPin("1111"),
          z: await hashPin("2222"),
        };
        if (hash===DEMO_HASHES[hId]||(!CONFIG.API_URL&&(pin==="1111"&&hId==="y"||pin==="2222"&&hId==="z"))) {
          setAttempts(0); return {ok:true};
        }
        const next=attempts+1;
        if(next>=3){setLockedUntil(Date.now()+30_000);setAttempts(0);return{ok:false,error:"Trop de tentatives. Bloqué 30s."};}
        setAttempts(next);
        return {ok:false,error:`Code incorrect. ${3-next} essai(s).`};
      }
    } finally { setLoading(false); }
  },[hId,attempts,isLocked,countdown]);

  return {verify,loading,isLocked,countdown};
}

async function hashPin(pin) {
  const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(pin));
  return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
}

// ════════════════════════════════════════════════════════════════
//  STYLES
// ════════════════════════════════════════════════════════════════

const CSS=`
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300&family=Jost:wght@300;400;500;600&display=swap');
  *{box-sizing:border-box;margin:0;padding:0} body{font-family:'Jost',sans-serif;-webkit-font-smoothing:antialiased}
  .fi{animation:fi .4s ease both} @keyframes fi{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
  .su{animation:su .35s ease both} @keyframes su{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
  .bh{transition:all .2s ease} .bh:hover{transform:translateY(-2px)} .bh:active{transform:translateY(0)}
  .ch{transition:all .22s ease;cursor:pointer} .ch:hover{transform:translateY(-3px)} .ch:active{transform:translateY(0)}
  .sl{transition:all .18s ease} .sl:hover{transform:scale(1.04)}
  .te{animation:te .3s ease both} @keyframes te{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
  .sk{background:linear-gradient(90deg,#f0f0f0 25%,#e4e4e4 50%,#f0f0f0 75%);background-size:200% 100%;animation:sk 1.4s infinite}
  @keyframes sk{0%{background-position:200% 0}100%{background-position:-200% 0}}
  @keyframes spin{to{transform:rotate(360deg)}} input:focus{outline:none}
  ::-webkit-scrollbar{width:3px;height:3px} ::-webkit-scrollbar-thumb{background:#ddd;border-radius:2px}
`;
const Sty=()=><style dangerouslySetInnerHTML={{__html:CSS}}/>;

// ════════════════════════════════════════════════════════════════
//  ATOMES UI
// ════════════════════════════════════════════════════════════════

function Toasts({toasts}){
  return(
    <div style={{position:"fixed",top:18,right:18,zIndex:9999,display:"flex",flexDirection:"column",gap:8,maxWidth:300}}>
      {toasts.map(t=>(
        <div key={t.id} className="te" style={{padding:"11px 15px",borderRadius:12,
          background:t.type==="error"?"#C0392B":t.type==="warning"?"#D68910":"#1A1410",
          color:"#fff",fontSize:13,fontFamily:"Jost",fontWeight:500,boxShadow:"0 4px 20px rgba(0,0,0,.22)",
          display:"flex",alignItems:"center",gap:8}}>
          <span>{t.type==="error"?"⚠️":t.type==="warning"?"⏳":"✓"}</span>{t.message}
        </div>
      ))}
    </div>
  );
}

function Spinner({color="#fff",size=16}){
  return <span style={{display:"inline-block",width:size,height:size,border:`2px solid ${color}40`,borderTopColor:color,borderRadius:"50%",animation:"spin .7s linear infinite"}}/>;
}

function Field({label,value,onChange,placeholder,type="text",error,required,hint,autoFocus,onKeyDown}){
  return(
    <div style={{marginBottom:18}}>
      <label style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#AAA",letterSpacing:".08em",textTransform:"uppercase",marginBottom:7,fontWeight:500}}>
        <span>{label}{required&&<span style={{color:"#E8705A",marginLeft:3}}>*</span>}</span>
        {hint&&<span style={{fontWeight:300,fontSize:11,textTransform:"none",letterSpacing:0,color:"#BBB"}}>{hint}</span>}
      </label>
      <input autoFocus={autoFocus} type={type} value={value} onChange={onChange} placeholder={placeholder} onKeyDown={onKeyDown}
        style={{width:"100%",padding:"13px 15px",borderRadius:13,border:`2px solid ${error?"#E8705A":value?"#C9A87C":"#E8E8E8"}`,background:"#fff",fontSize:15,color:"#1A1410",fontFamily:"Jost",transition:"border-color .2s"}}/>
      {error&&<div style={{fontSize:11,color:"#E8705A",marginTop:5,fontWeight:500}}>⚠ {error}</div>}
    </div>
  );
}

function StatusBadge({status}){
  const map={confirmed:{bg:"#E8F5E9",color:"#2E7D32",label:"Confirmé"},cancelled:{bg:"#FFEBEE",color:"#C62828",label:"Annulé"},done:{bg:"#E3F2FD",color:"#1565C0",label:"Terminé"}};
  const s=map[status]||{bg:"#F5F5F5",color:"#666",label:status};
  return <span style={{background:s.bg,color:s.color,fontSize:10,padding:"3px 9px",borderRadius:10,fontWeight:600,letterSpacing:".04em"}}>{s.label}</span>;
}

function BackBtn({onClick}){
  return <button onClick={onClick} style={{width:36,height:36,borderRadius:"50%",border:"1.5px solid #E2E2E2",background:"transparent",cursor:"pointer",fontSize:15,color:"#888",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>←</button>;
}

function Empty({icon,text,sub}){
  return(
    <div style={{textAlign:"center",padding:"52px 20px"}}>
      <div style={{fontSize:36,marginBottom:12}}>{icon}</div>
      <div style={{fontFamily:"Cormorant Garamond",fontSize:22,color:"#CCC",fontStyle:"italic",marginBottom:6}}>{text}</div>
      {sub&&<div style={{fontSize:12,color:"#D8D8D8",fontWeight:300}}>{sub}</div>}
    </div>
  );
}

function Skeleton({h=18,w="100%",r=8,mb=10}){
  return <div className="sk" style={{height:h,width:w,borderRadius:r,marginBottom:mb}}/>;
}

function DemoBadge(){
  if (CONFIG.API_URL) return null;
  return (
    <div style={{position:"fixed",bottom:12,left:"50%",transform:"translateX(-50%)",
      background:"rgba(0,0,0,.7)",color:"#fff",fontSize:10,padding:"5px 12px",
      borderRadius:20,letterSpacing:".08em",zIndex:9998,backdropFilter:"blur(8px)"}}>
      MODE DÉMO · window.storage
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  HOME
// ════════════════════════════════════════════════════════════════

function Home({onClient,onAdmin,onCancel}){
  return(
    <div style={{minHeight:"100vh",background:"#FAF8F5"}}><Sty/>
      <div style={{textAlign:"center",padding:"64px 24px 44px",background:"linear-gradient(180deg,#FAF8F5,#F4EDE2)"}}>
        <div style={{fontSize:10,letterSpacing:".3em",color:"#C2B0A0",textTransform:"uppercase",fontWeight:500,marginBottom:18}}>Salon de Coiffure</div>
        <h1 style={{fontFamily:"Cormorant Garamond",fontSize:58,fontWeight:300,color:"#1A1410",lineHeight:1}}>{CONFIG.salonName}</h1>
        <div style={{width:34,height:1,background:"#C9A87C",margin:"18px auto",opacity:.7}}/>
        <p style={{fontSize:13,color:"#9A8B7C",fontWeight:300,letterSpacing:".06em"}}>Votre rendez-vous beauté en quelques instants</p>
      </div>
      <div style={{display:"flex",gap:14,padding:"0 22px",maxWidth:480,margin:"0 auto",width:"100%"}}>
        {Object.values(HAIRDRESSERS).map(h=>(
          <div key={h.id} style={{flex:1,borderRadius:18,background:h.light,padding:"20px 14px",textAlign:"center",border:`1px solid ${h.mid}`}}>
            <div style={{width:50,height:50,borderRadius:"50%",background:h.grad,margin:"0 auto 12px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,color:"#fff",boxShadow:`0 6px 20px ${h.accent}55`}}>{h.emoji}</div>
            <div style={{fontFamily:"Cormorant Garamond",fontSize:22,color:h.dark,fontWeight:600}}>{h.name}</div>
            <div style={{fontSize:11,color:h.primary,marginTop:3,letterSpacing:".04em"}}>{h.title}</div>
          </div>
        ))}
      </div>
      <div style={{padding:"30px 22px 8px",maxWidth:480,margin:"0 auto",width:"100%"}} className="fi">
        <button className="bh" onClick={onClient} style={{width:"100%",padding:"19px",borderRadius:18,border:"none",background:"linear-gradient(135deg,#1E1A15,#3C3228)",color:"#fff",fontSize:14,fontWeight:500,letterSpacing:".1em",textTransform:"uppercase",cursor:"pointer",boxShadow:"0 10px 36px rgba(0,0,0,.18)",marginBottom:11}}>Prendre Rendez-vous</button>
        <button className="bh" onClick={onCancel} style={{width:"100%",padding:"15px",borderRadius:18,border:"1.5px solid #DDD",background:"transparent",color:"#999",fontSize:12,fontWeight:400,letterSpacing:".08em",textTransform:"uppercase",cursor:"pointer",marginBottom:9}}>Annuler un Rendez-vous</button>
        <button className="bh" onClick={onAdmin} style={{width:"100%",padding:"13px",borderRadius:18,border:"1px solid #EEE",background:"transparent",color:"#CCC",fontSize:11,fontWeight:400,letterSpacing:".08em",textTransform:"uppercase",cursor:"pointer"}}>Espace Coiffeur</button>
      </div>
      <div style={{textAlign:"center",padding:"16px 24px 60px",fontSize:10,color:"#CCC",letterSpacing:".14em"}}>{CONFIG.city.toUpperCase()} · OUVERT 7J/7</div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  TUNNEL CLIENT
// ════════════════════════════════════════════════════════════════

function ClientBook({onBack,toast}){
  const [step,setStep]=useState(0);
  const [hId,setHId]=useState(null);
  const [svcId,setSvcId]=useState(null);
  const [date,setDate]=useState(null);
  const [slot,setSlot]=useState(null);
  const [name,setName]=useState("");   const [nameErr,setNameErr]=useState(null);
  const [phone,setPhone]=useState(""); const [phoneErr,setPhoneErr]=useState(null);
  const [email,setEmail]=useState(""); const [emailErr,setEmailErr]=useState(null);
  const [submitting,setSubmitting]=useState(false);
  const [bookedAppt,setBookedAppt]=useState(null);

  // Disponibilités résumé (pour la sélection de date)
  const [availSummary,setAvailSummary]=useState({});
  const [availLoading,setAvailLoading]=useState(false);

  // Créneaux libres pour la date choisie
  const {slots:freeSlots,loading:slotsLoading}=useFreeSlots(hId,date);

  useEffect(()=>{
    if(!hId) return;
    setAvailLoading(true);
    (async()=>{
      try{
        if(CONFIG.API_URL){
          const d=await ApiService.getAvailability(hId);
          setAvailSummary(d.availability||{});
        }else{
          const raw=await StorageFallback.get("availability")||{};
          const appts=await StorageFallback.get("appointments")||{};
          const byDate={};
          for(const[k,slots] of Object.entries(raw)){
            if(k.startsWith(hId+"_")){
              const dt=k.replace(hId+"_","");
              const booked=(appts[k]||[]).filter(a=>a.status!=="cancelled").map(a=>a.slot);
              const free=slots.filter(s=>!booked.includes(s));
              if(free.length) byDate[dt]=free;
            }
          }
          setAvailSummary(byDate);
        }
      }catch(e){console.error(e);}
      finally{setAvailLoading(false);}
    })();
  },[hId]);

  const h=hId?HAIRDRESSERS[hId]:null;
  const svc=SERVICES.find(s=>s.id===svcId);

  function validate(){
    const ne=V.name(name),pe=V.phone(phone),ee=V.email(email);
    setNameErr(ne);setPhoneErr(pe);setEmailErr(ee);
    return !ne&&!pe&&!ee;
  }

  async function confirm(){
    if(!validate()) return;
    setSubmitting(true);
    try{
      let appt;
      if(CONFIG.API_URL){
        appt=await ApiService.createBooking({hairdresserId:hId,serviceId:svcId,date,slot,clientName:name.trim(),clientPhone:phone.trim()||undefined,clientEmail:email.trim()||undefined});
      }else{
        // Fallback storage avec guard
        const fresh=await StorageFallback.get("appointments")||{};
        const k=`${hId}_${date}`;
        if((fresh[k]||[]).some(a=>a.slot===slot&&a.status!=="cancelled")){
          throw new Error("Ce créneau vient d'être pris. Choisissez un autre horaire.");
        }
        appt={id:Date.now(),ref:genFallbackRef(),status:"confirmed",createdAt:new Date().toISOString(),
              hairdresser:hId,service:svcId,date,slot,name:name.trim(),phone:phone.trim(),email:email.trim()};
        const upd={...fresh,[k]:[...(fresh[k]||[]),appt]};
        await StorageFallback.set("appointments",upd);
      }
      setBookedAppt(appt);setStep(5);
    }catch(e){toast(e.message,"error");}
    finally{setSubmitting(false);}
  }

  const Bar=({title})=>(
    <div style={{display:"flex",alignItems:"center",padding:"18px 20px 14px",gap:12}}>
      <BackBtn onClick={step===0?onBack:()=>setStep(s=>s-1)}/>
      <div style={{fontFamily:"Cormorant Garamond",fontSize:21,color:"#1A1410",flex:1}}>{title}</div>
      {h&&<div style={{width:10,height:10,borderRadius:"50%",background:h.grad}}/>}
    </div>
  );

  // 0 — Coiffeur
  if(step===0) return(
    <div style={{minHeight:"100vh",background:"#FAF8F5"}}><Sty/><Bar title="Votre coiffeur"/>
      <div style={{padding:"4px 20px 32px",display:"flex",flexDirection:"column",gap:16}}>
        {Object.values(HAIRDRESSERS).map((hh,i)=>(
          <div key={hh.id} className="ch su" style={{animationDelay:`${i*.1}s`,background:hh.bg,borderRadius:22,overflow:"hidden",boxShadow:"0 4px 22px rgba(0,0,0,.07)",border:`1px solid ${hh.light}`}}
            onClick={()=>{setHId(hh.id);setStep(1);}}>
            <div style={{height:5,background:hh.grad}}/>
            <div style={{padding:"22px 20px 18px"}}>
              <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:14}}>
                <div style={{width:54,height:54,borderRadius:"50%",background:hh.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,color:"#fff",boxShadow:`0 6px 20px ${hh.accent}55`}}>{hh.emoji}</div>
                <div style={{flex:1}}>
                  <div style={{fontFamily:"Cormorant Garamond",fontSize:26,color:hh.dark,fontWeight:600}}>{hh.name}</div>
                  <div style={{fontSize:12,color:hh.primary,letterSpacing:".04em"}}>{hh.title}</div>
                </div>
              </div>
              <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                {SERVICES.slice(0,3).map(s=><span key={s.id} style={{padding:"3px 10px",borderRadius:20,background:hh.light,border:`1px solid ${hh.mid}`,fontSize:11,color:hh.dark}}>{s.label}</span>)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // 1 — Prestation
  if(step===1&&h) return(
    <div style={{minHeight:"100vh",background:h.bg}}><Sty/><Bar title="Prestation"/>
      <div style={{padding:"4px 20px 32px",display:"flex",flexDirection:"column",gap:11}}>
        {SERVICES.map((s,i)=>(
          <div key={s.id} className="ch su" style={{animationDelay:`${i*.06}s`,background:"#fff",borderRadius:18,padding:"17px 18px",display:"flex",alignItems:"center",gap:14,boxShadow:"0 2px 14px rgba(0,0,0,.05)",border:`2px solid ${svcId===s.id?h.primary:"transparent"}`}}
            onClick={()=>{setSvcId(s.id);setStep(2);}}>
            <div style={{width:44,height:44,borderRadius:12,background:h.light,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{s.icon}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:15,color:"#1A1410",fontWeight:500}}>{s.label}</div>
              <div style={{fontSize:11,color:"#AAA",marginTop:2}}>{s.duration} min</div>
            </div>
            <div style={{fontFamily:"Cormorant Garamond",fontSize:20,color:h.primary,fontWeight:600,textAlign:"right",lineHeight:1.2}}>{s.priceLabel}</div>
          </div>
        ))}
      </div>
    </div>
  );

  // 2 — Date
  if(step===2&&h){
    const days=next14();
    const noSlots=!availLoading&&days.every(d=>!(availSummary[d]?.length));
    return(
      <div style={{minHeight:"100vh",background:h.bg}}><Sty/><Bar title="Choisir une date"/>
        <div style={{padding:"4px 20px 32px"}}>
          {availLoading?<div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>{days.slice(0,8).map(d=><Skeleton key={d} h={80} r={14} mb={0}/>)}</div>:
           noSlots?<Empty icon="📅" text="Aucune disponibilité" sub="Revenez plus tard ou choisissez un autre coiffeur."/>:
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
            {days.map(d=>{
              const sl=availSummary[d]||[]; const ok=sl.length>0;
              const dt=new Date(d+"T12:00:00");
              return(
                <div key={d} className={ok?"ch":""} style={{borderRadius:14,padding:"13px 6px",textAlign:"center",cursor:ok?"pointer":"default",opacity:ok?1:.28,background:ok?"#fff":"#F0F0F0",border:`2px solid ${ok?h.light:"transparent"}`,boxShadow:ok?"0 2px 12px rgba(0,0,0,.05)":"none"}}
                  onClick={()=>ok&&(setDate(d),setStep(3))}>
                  <div style={{fontSize:9,color:ok?h.primary:"#BBB",textTransform:"uppercase",letterSpacing:".08em",fontWeight:500}}>{dt.toLocaleDateString("fr-FR",{weekday:"short"})}</div>
                  <div style={{fontFamily:"Cormorant Garamond",fontSize:26,color:ok?h.dark:"#CCC",fontWeight:600,lineHeight:1.1}}>{dt.getDate()}</div>
                  <div style={{fontSize:9,color:ok?"#AAA":"#CCC"}}>{dt.toLocaleDateString("fr-FR",{month:"short"})}</div>
                  {ok&&<div style={{marginTop:5,fontSize:10,color:h.primary,fontWeight:500}}>{sl.length} dispo</div>}
                </div>
              );
            })}
          </div>}
        </div>
      </div>
    );
  }

  // 3 — Heure
  if(step===3&&h) return(
    <div style={{minHeight:"100vh",background:h.bg}}><Sty/><Bar title="Choisir l'heure"/>
      <div style={{padding:"0 20px 8px",fontFamily:"Cormorant Garamond",fontSize:16,color:h.dark,fontStyle:"italic"}}>{fmtLong(date)}</div>
      <div style={{padding:"12px 20px 32px",display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
        {slotsLoading?[1,2,3,4,5,6].map(i=><Skeleton key={i} h={56} r={14} mb={0}/>):
         freeSlots.length===0?<div style={{gridColumn:"1/-1"}}><Empty icon="⏰" text="Plus de créneaux" sub="Choisissez une autre date."/></div>:
         freeSlots.map((s,i)=>(
          <button key={s} className="sl su" style={{animationDelay:`${i*.05}s`,padding:"16px 8px",borderRadius:14,background:slot===s?h.grad:"#fff",color:slot===s?"#fff":h.dark,fontSize:15,fontWeight:500,border:`2px solid ${slot===s?"transparent":h.light}`,boxShadow:"0 2px 12px rgba(0,0,0,.06)",cursor:"pointer"}}
            onClick={()=>{setSlot(s);setStep(4);}}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );

  // 4 — Coordonnées + confirmation
  if(step===4&&h) return(
    <div style={{minHeight:"100vh",background:h.bg}}><Sty/><Bar title="Confirmer"/>
      <div style={{padding:"0 20px 32px"}}>
        <div style={{background:"#fff",borderRadius:20,padding:"20px",marginBottom:22,boxShadow:"0 4px 22px rgba(0,0,0,.06)",border:`1px solid ${h.light}`}}>
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16,paddingBottom:14,borderBottom:`1px solid ${h.light}`}}>
            <div style={{width:40,height:40,borderRadius:"50%",background:h.grad,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:16}}>{h.emoji}</div>
            <div><div style={{fontFamily:"Cormorant Garamond",fontSize:20,color:h.dark,fontWeight:600}}>{h.name}</div><div style={{fontSize:11,color:h.primary}}>{h.title}</div></div>
          </div>
          {[["Prestation",svc?.label],["Date",fmtLong(date)],["Heure",slot],["Durée",`${svc?.duration} min`],["Tarif",svc?.priceLabel]].map(([l,v])=>(
            <div key={l} style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
              <span style={{fontSize:13,color:"#999"}}>{l}</span>
              <span style={{fontSize:13,color:"#1A1410",fontWeight:500}}>{v}</span>
            </div>
          ))}
        </div>
        <Field label="Votre nom" value={name} required onChange={e=>{setName(e.target.value);setNameErr(null);}} placeholder="Prénom Nom" error={nameErr} autoFocus/>
        <Field label="Téléphone" value={phone} hint="Facultatif" onChange={e=>{setPhone(fmtPhone(e.target.value));setPhoneErr(null);}} placeholder="06 00 00 00 00" error={phoneErr}/>
        <Field label="Email" value={email} hint="Facultatif – pour la confirmation" onChange={e=>{setEmail(e.target.value);setEmailErr(null);}} placeholder="vous@email.com" type="email" error={emailErr}/>
        {(phone||email)&&<p style={{fontSize:11,color:"#BBB",marginBottom:16,lineHeight:1.5}}>
          {phone&&"📱 Confirmation SMS"} {phone&&email&&"·"} {email&&"✉️ Email de confirmation"}
        </p>}
        <button className="bh" onClick={confirm} disabled={submitting||!name.trim()}
          style={{width:"100%",padding:"18px",borderRadius:18,border:"none",background:name.trim()?h.grad:"#E8E8E8",color:"#fff",fontSize:14,fontWeight:500,letterSpacing:".08em",textTransform:"uppercase",cursor:name.trim()?"pointer":"not-allowed",boxShadow:name.trim()?`0 8px 28px ${h.accent}50`:"none",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
          {submitting?<><Spinner/>Réservation...</>:"Confirmer le rendez-vous"}
        </button>
      </div>
    </div>
  );

  // 5 — Succès
  if(step===5&&h&&bookedAppt) return(
    <div style={{minHeight:"100vh",background:h.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:32}}>
      <Sty/>
      <div className="fi" style={{textAlign:"center",maxWidth:380,width:"100%"}}>
        <div style={{width:76,height:76,borderRadius:"50%",background:h.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:30,color:"#fff",margin:"0 auto 22px",boxShadow:`0 12px 40px ${h.accent}60`}}>✓</div>
        <h2 style={{fontFamily:"Cormorant Garamond",fontSize:40,color:h.dark,fontWeight:300,marginBottom:8}}>C'est confirmé !</h2>
        <p style={{fontSize:14,color:"#888",marginBottom:24,lineHeight:1.7}}>
          Rendez-vous avec <strong style={{color:h.primary}}>{h.name}</strong><br/>
          <strong style={{color:h.dark}}>{svc?.label}</strong> · {fmtLong(date)} à <strong>{slot}</strong>
        </p>
        {(bookedAppt.phone||bookedAppt.client_phone||bookedAppt.email||bookedAppt.client_email)&&(
          <div style={{background:h.light,borderRadius:14,padding:"12px 18px",marginBottom:16,fontSize:12,color:h.dark}}>
            {(bookedAppt.phone||bookedAppt.client_phone)&&<div>📱 Confirmation SMS envoyée</div>}
            {(bookedAppt.email||bookedAppt.client_email)&&<div>✉️ Confirmation email envoyée</div>}
          </div>
        )}
        <div style={{background:"#fff",borderRadius:18,padding:"18px 22px",marginBottom:16,boxShadow:"0 4px 18px rgba(0,0,0,.06)"}}>
          <div style={{fontSize:11,color:"#BBB",marginBottom:4,letterSpacing:".06em",textTransform:"uppercase"}}>Votre référence</div>
          <div style={{fontFamily:"Cormorant Garamond",fontSize:30,color:h.primary,fontWeight:600,letterSpacing:".06em"}}>{bookedAppt.ref}</div>
          <div style={{fontSize:11,color:"#CCC",marginTop:4}}>Conservez cette référence pour annuler votre RDV.</div>
        </div>
        <div style={{background:"#fff",borderRadius:18,padding:"14px 22px",marginBottom:22,boxShadow:"0 4px 18px rgba(0,0,0,.06)",textAlign:"left"}}>
          <div style={{fontSize:11,color:"#BBB",marginBottom:3}}>Réservé au nom de</div>
          <div style={{fontFamily:"Cormorant Garamond",fontSize:22,color:h.dark,fontWeight:600}}>{bookedAppt.name||bookedAppt.client_name}</div>
        </div>
        <button className="bh" onClick={onBack} style={{width:"100%",padding:"16px",borderRadius:18,border:"none",background:h.grad,color:"#fff",fontSize:13,fontWeight:500,letterSpacing:".08em",textTransform:"uppercase",cursor:"pointer"}}>
          Retour à l'accueil
        </button>
      </div>
    </div>
  );
  return null;
}

// ════════════════════════════════════════════════════════════════
//  ANNULATION CLIENT
// ════════════════════════════════════════════════════════════════

function ClientCancel({onBack,toast}){
  const [ref,setRef]=useState("");
  const [refErr,setRefErr]=useState(null);
  const [loading,setLoading]=useState(false);
  const [cancelled,setCancelled]=useState(null);

  async function doCancel(){
    const err=V.ref(ref);
    if(err){setRefErr(err);return;}
    setLoading(true);
    try{
      if(CONFIG.API_URL){
        await ApiService.cancelBookingByRef(ref.trim().toUpperCase());
        setCancelled({ref:ref.toUpperCase()});
      }else{
        const appts=await StorageFallback.get("appointments")||{};
        let found=null;
        const upd=JSON.parse(JSON.stringify(appts));
        for(const k of Object.keys(upd)){
          const idx=upd[k].findIndex(a=>a.ref===ref.toUpperCase());
          if(idx===-1) continue;
          const t=upd[k][idx];
          if(t.status==="cancelled") throw new Error("Déjà annulé.");
          const hoursLeft=(new Date(`${t.date}T${t.slot}:00`)-Date.now())/3_600_000;
          if(hoursLeft<CONFIG.cancelDeadlineHours) throw new Error(`Annulation impossible moins de ${CONFIG.cancelDeadlineHours}h avant le RDV.`);
          upd[k][idx]={...t,status:"cancelled",cancelledAt:new Date().toISOString()};
          found=upd[k][idx]; break;
        }
        if(!found) throw new Error("Référence introuvable.");
        await StorageFallback.set("appointments",upd);
        setCancelled(found);
      }
      toast("Rendez-vous annulé avec succès.");
    }catch(e){toast(e.message,"error");}
    finally{setLoading(false);}
  }

  if(cancelled) return(
    <div style={{minHeight:"100vh",background:"#FAF8F5",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:32}}>
      <Sty/>
      <div className="fi" style={{textAlign:"center",maxWidth:380,width:"100%"}}>
        <div style={{fontSize:56,marginBottom:18}}>✗</div>
        <h2 style={{fontFamily:"Cormorant Garamond",fontSize:34,color:"#1A1410",fontWeight:300,marginBottom:12}}>RDV annulé</h2>
        <p style={{fontSize:14,color:"#888",marginBottom:28,lineHeight:1.7}}>
          Le rendez-vous référence <strong>{cancelled.ref}</strong> a bien été annulé.
          {cancelled.client_phone&&<><br/>Un SMS de confirmation a été envoyé.</>}
        </p>
        <button className="bh" onClick={onBack} style={{width:"100%",padding:"16px",borderRadius:18,border:"none",background:"linear-gradient(135deg,#1E1A15,#3C3228)",color:"#fff",fontSize:13,fontWeight:500,letterSpacing:".08em",textTransform:"uppercase",cursor:"pointer"}}>
          Retour à l'accueil
        </button>
      </div>
    </div>
  );

  return(
    <div style={{minHeight:"100vh",background:"#FAF8F5"}}><Sty/>
      <div style={{display:"flex",alignItems:"center",padding:"18px 20px 14px",gap:12}}>
        <BackBtn onClick={onBack}/>
        <div style={{fontFamily:"Cormorant Garamond",fontSize:21,color:"#1A1410"}}>Annuler un rendez-vous</div>
      </div>
      <div style={{padding:"8px 20px 32px",maxWidth:480}}>
        <p style={{fontSize:13,color:"#AAA",marginBottom:24,lineHeight:1.6}}>
          Saisissez la référence reçue lors de votre réservation.<br/>
          <span style={{fontSize:11}}>L'annulation est possible jusqu'à {CONFIG.cancelDeadlineHours}h avant le RDV.</span>
        </p>
        <Field label="Référence" required value={ref} onChange={e=>{setRef(e.target.value.toUpperCase());setRefErr(null);}} placeholder="ATL-XY4Z92" error={refErr} hint="Format ATL-XXXXXX"
          onKeyDown={e=>e.key==="Enter"&&doCancel()}/>
        <button className="bh" onClick={doCancel} disabled={loading}
          style={{width:"100%",padding:"17px",borderRadius:18,border:"none",background:"linear-gradient(135deg,#C0392B,#E74C3C)",color:"#fff",fontSize:14,fontWeight:500,letterSpacing:".08em",textTransform:"uppercase",cursor:"pointer",boxShadow:"0 8px 28px rgba(192,57,43,.35)",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
          {loading?<><Spinner/>Vérification...</>:"Annuler mon rendez-vous"}
        </button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  ADMIN
// ════════════════════════════════════════════════════════════════

function Admin({onBack,toast}){
  const [hId,setHId]=useState(null);
  const [auth,setAuth]=useState(false);
  const [tab,setTab]=useState("dispo");
  const [selDate,setSelDate]=useState(todayStr());
  const [saving,setSaving]=useState(false);
  const [actionRef,setActionRef]=useState(null);
  const [localSlots,setLocalSlots]=useState([]); // slots affichés dans l'onglet dispo
  const {verify,loading:pinLoading,isLocked,countdown}=usePinAuth(hId);
  const [pin,setPin]=useState(""); const [pinErr,setPinErr]=useState(null);

  const h=hId?HAIRDRESSERS[hId]:null;

  // Charger les créneaux de la date sélectionnée
  const {avail,loading:availLoading}=useAvailability(hId);
  useEffect(()=>{ if(avail&&selDate) setLocalSlots(avail[selDate]||[]); },[avail,selDate]);

  // RDV du jour sélectionné
  const {bookings,setBookings,loading:rdvLoading,reload:reloadRdv}=useAdminBookings(hId,selDate);

  // Stats aujourd'hui
  const todayConfirmed=auth&&hId ? (bookings.filter(a=>(a.status||a.status)==="confirmed"&&(a.date===todayStr()||(a.date+"")===todayStr())).length) : 0;

  function toggleSlot(s){
    setLocalSlots(p=>p.includes(s)?p.filter(x=>x!==s):[...p,s].sort());
  }

  async function saveAvail(){
    setSaving(true);
    try{
      if(CONFIG.API_URL){
        await ApiService.setAvailability(hId,selDate,localSlots);
      }else{
        const raw=await StorageFallback.get("availability")||{};
        await StorageFallback.set("availability",{...raw,[`${hId}_${selDate}`]:localSlots});
      }
      toast("Créneaux enregistrés.");
    }catch(e){toast(e.message,"error");}
    finally{setSaving(false);}
  }

  async function handleCheckPin(){
    const err=V.pin(pin);
    if(err){setPinErr(err);return;}
    const {ok,error}=await verify(pin);
    setPin("");
    if(ok) setAuth(true);
    else{setPinErr(error);toast(error,"error");}
  }

  async function handleAction(action,ref){
    setActionRef(ref);
    try{
      if(CONFIG.API_URL){
        await ApiService.updateBookingStatus(ref,action==="cancel"?"cancelled":"done");
      }else{
        const appts=await StorageFallback.get("appointments")||{};
        const upd=JSON.parse(JSON.stringify(appts));
        for(const k of Object.keys(upd)){
          const idx=upd[k].findIndex(a=>a.ref===ref);
          if(idx!==-1){upd[k][idx]={...upd[k][idx],status:action==="cancel"?"cancelled":"done"};break;}
        }
        await StorageFallback.set("appointments",upd);
      }
      toast(action==="cancel"?"RDV annulé.":"Marqué terminé.");
      await reloadRdv();
    }catch(e){toast(e.message,"error");}
    finally{setActionRef(null);}
  }

  if(!hId) return(
    <div style={{minHeight:"100vh",background:"#FAF8F5"}}><Sty/>
      <div style={{display:"flex",alignItems:"center",padding:"18px 20px 14px",gap:12}}>
        <BackBtn onClick={onBack}/>
        <div style={{fontFamily:"Cormorant Garamond",fontSize:22,color:"#1A1410"}}>Espace Coiffeur</div>
      </div>
      <div style={{padding:"4px 20px 32px",display:"flex",flexDirection:"column",gap:14}}>
        {Object.values(HAIRDRESSERS).map(hh=>(
          <div key={hh.id} className="ch" style={{background:hh.bg,borderRadius:20,overflow:"hidden",boxShadow:"0 4px 20px rgba(0,0,0,.07)"}} onClick={()=>setHId(hh.id)}>
            <div style={{height:4,background:hh.grad}}/>
            <div style={{padding:"18px 20px",display:"flex",alignItems:"center",gap:14}}>
              <div style={{width:48,height:48,borderRadius:"50%",background:hh.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,color:"#fff"}}>{hh.emoji}</div>
              <div style={{flex:1}}><div style={{fontFamily:"Cormorant Garamond",fontSize:24,color:hh.dark,fontWeight:600}}>{hh.name}</div><div style={{fontSize:11,color:hh.primary}}>{hh.title}</div></div>
              <div style={{fontSize:18,color:hh.mid}}>→</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if(!auth) return(
    <div style={{minHeight:"100vh",background:h.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:32}}>
      <Sty/>
      <div className="fi" style={{maxWidth:320,width:"100%",textAlign:"center"}}>
        <div style={{width:60,height:60,borderRadius:"50%",background:h.grad,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,color:"#fff",margin:"0 auto 18px",boxShadow:`0 8px 28px ${h.accent}55`}}>{h.emoji}</div>
        <h2 style={{fontFamily:"Cormorant Garamond",fontSize:30,color:h.dark,fontWeight:300,marginBottom:6}}>{h.name}</h2>
        <p style={{fontSize:11,color:"#AAA",marginBottom:24,letterSpacing:".06em"}}>
          CODE PIN {isLocked?<span style={{color:"#E8705A"}}>· Bloqué {countdown}s</span>:`· (démo: ${hId==="y"?"1111":"2222"})`}
        </p>
        <input type="password" value={pin} maxLength={4} onChange={e=>{setPin(e.target.value.replace(/\D/g,""));setPinErr(null);}}
          onKeyDown={e=>e.key==="Enter"&&!isLocked&&handleCheckPin()} disabled={isLocked}
          placeholder="• • • •"
          style={{width:"100%",padding:"15px",borderRadius:14,border:`2px solid ${pinErr?"#E8705A":h.mid}`,background:isLocked?"#F5F5F5":"#fff",fontSize:22,textAlign:"center",color:h.dark,outline:"none",letterSpacing:".3em",marginBottom:6,fontFamily:"Jost"}}/>
        {pinErr&&<div style={{fontSize:11,color:"#E8705A",marginBottom:10,fontWeight:500}}>⚠ {pinErr}</div>}
        <div style={{height:pinErr?0:14}}/>
        <button className="bh" onClick={handleCheckPin} disabled={isLocked||pinLoading}
          style={{width:"100%",padding:"15px",borderRadius:14,border:"none",background:isLocked?"#E8E8E8":h.grad,color:isLocked?"#AAA":"#fff",fontSize:13,fontWeight:500,letterSpacing:".08em",textTransform:"uppercase",cursor:isLocked?"not-allowed":"pointer",marginBottom:14,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          {pinLoading?<><Spinner/>Vérification...</>:isLocked?`Attendre ${countdown}s`:"Connexion"}
        </button>
        <button onClick={()=>{setHId(null);setPin("");setPinErr(null);}} style={{background:"none",border:"none",color:"#CCC",fontSize:12,cursor:"pointer"}}>Retour</button>
      </div>
    </div>
  );

  // Dashboard
  const todaySlots=(avail[todayStr()]||[]).length;
  const dayBookings=bookings.sort((a,b)=>a.slot.localeCompare(b.slot));

  return(
    <div style={{minHeight:"100vh",background:h.bg}}><Sty/>
      <div style={{background:h.grad,padding:"18px 20px 22px"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:14}}>
          <button onClick={()=>{setAuth(false);setHId(null);ApiService.clearToken();onBack();}}
            style={{width:32,height:32,borderRadius:"50%",border:"1.5px solid rgba(255,255,255,.4)",background:"transparent",cursor:"pointer",color:"#fff",fontSize:13,display:"flex",alignItems:"center",justifyContent:"center"}}>←</button>
          <div style={{fontFamily:"Cormorant Garamond",fontSize:22,color:"#fff",flex:1}}>{h.name} · Tableau de bord</div>
          <div style={{fontSize:11,color:"rgba(255,255,255,.7)"}}>{new Date().toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"})}</div>
        </div>
        <div style={{display:"flex",gap:10}}>
          {[{l:"RDV confirmés",v:dayBookings.filter(a=>a.status==="confirmed").length},{l:"Créneaux ouverts",v:todaySlots}].map(({l,v})=>(
            <div key={l} style={{flex:1,background:"rgba(255,255,255,.18)",borderRadius:14,padding:"12px 14px",backdropFilter:"blur(10px)"}}>
              <div style={{fontFamily:"Cormorant Garamond",fontSize:30,color:"#fff",fontWeight:600}}>{v}</div>
              <div style={{fontSize:10,color:"rgba(255,255,255,.8)",textTransform:"uppercase",letterSpacing:".06em"}}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{display:"flex",padding:"14px 20px 0",gap:8}}>
        {[{id:"dispo",label:"Disponibilités"},{id:"rdv",label:"Rendez-vous"}].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{flex:1,padding:"12px",borderRadius:12,border:"none",background:tab===t.id?h.primary:"#fff",color:tab===t.id?"#fff":"#999",fontSize:12,fontWeight:500,letterSpacing:".04em",cursor:"pointer",boxShadow:tab===t.id?`0 4px 16px ${h.accent}44`:"0 2px 8px rgba(0,0,0,.04)",transition:"all .2s"}}>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{padding:"12px 20px 0",overflowX:"auto"}}>
        <div style={{display:"flex",gap:8,paddingBottom:4}}>
          {next14().slice(0,10).map(d=>{
            const dt=new Date(d+"T12:00:00"); const sel=d===selDate;
            const nb=avail[d]?.length||0;
            return(
              <button key={d} onClick={()=>setSelDate(d)} style={{flex:"none",minWidth:52,padding:"10px 7px",borderRadius:12,border:"none",background:sel?h.dark:"#fff",color:sel?"#fff":h.dark,cursor:"pointer",textAlign:"center",boxShadow:"0 2px 8px rgba(0,0,0,.04)",transition:"all .18s",position:"relative"}}>
                <div style={{fontSize:9,textTransform:"uppercase",letterSpacing:".06em",opacity:.7}}>{dt.toLocaleDateString("fr-FR",{weekday:"short"})}</div>
                <div style={{fontFamily:"Cormorant Garamond",fontSize:20,fontWeight:600}}>{dt.getDate()}</div>
                {nb>0&&<div style={{position:"absolute",top:3,right:3,width:15,height:15,borderRadius:"50%",background:h.accent,fontSize:9,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:600}}>{nb}</div>}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{padding:"14px 20px 48px"}}>
        {tab==="dispo"&&(
          <div className="fi">
            <p style={{fontSize:11,color:"#AAA",marginBottom:14}}>Activez / désactivez vos créneaux · <strong style={{color:h.primary}}>{fmtShort(selDate)}</strong></p>
            {availLoading?<div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:9}}>{HOURS.slice(0,6).map(s=><Skeleton key={s} h={60} r={14} mb={0}/>)}</div>:
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:9,marginBottom:18}}>
              {HOURS.map(s=>{
                const booked=dayBookings.some(a=>a.slot===s&&a.status==="confirmed");
                const open=localSlots.includes(s);
                return(
                  <button key={s} onClick={()=>!booked&&toggleSlot(s)}
                    style={{padding:"15px 7px",borderRadius:14,background:booked?"#FFF0F0":open?h.grad:"#fff",color:booked?"#FF7070":open?"#fff":"#CCC",fontSize:13,fontWeight:500,border:`2px solid ${booked?"#FFCCCC":open?"transparent":"#EBEBEB"}`,cursor:booked?"not-allowed":"pointer",transition:"all .18s ease",lineHeight:1.4}}>
                    {s}<div style={{fontSize:9,marginTop:2,opacity:.8}}>{booked?"Réservé":open?"Ouvert":"Fermé"}</div>
                  </button>
                );
              })}
            </div>}
            <button className="bh" onClick={saveAvail} disabled={saving}
              style={{width:"100%",padding:"16px",borderRadius:16,border:"none",background:h.grad,color:"#fff",fontSize:13,fontWeight:500,letterSpacing:".08em",textTransform:"uppercase",cursor:"pointer",boxShadow:`0 6px 22px ${h.accent}44`,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
              {saving?<><Spinner/>Sauvegarde...</>:"Enregistrer les créneaux"}
            </button>
          </div>
        )}

        {tab==="rdv"&&(
          <div className="fi">
            <p style={{fontSize:11,color:"#AAA",marginBottom:14}}>{dayBookings.filter(a=>a.status==="confirmed").length} confirmé(s) · <strong style={{color:h.primary}}>{fmtShort(selDate)}</strong></p>
            {rdvLoading?[1,2,3].map(i=><Skeleton key={i} h={100} r={16} mb={11}/>):
             dayBookings.length===0?<Empty icon="🗓" text="Aucun rendez-vous" sub="Profitez de votre journée !"/>:
             dayBookings.map((a,i)=>{
               const svc=SERVICES.find(s=>s.id===(a.service_id||a.service));
               const acting=actionRef===a.ref;
               return(
                 <div key={a.id||a.ref} className="su" style={{animationDelay:`${i*.06}s`,background:"#fff",borderRadius:16,padding:"15px 18px",marginBottom:11,boxShadow:"0 2px 12px rgba(0,0,0,.05)",borderLeft:`4px solid ${a.status==="confirmed"?h.primary:a.status==="done"?"#1565C0":"#CCC"}`,opacity:a.status==="cancelled"?.55:1}}>
                   <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8}}>
                     <div style={{flex:1}}>
                       <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}>
                         <div style={{fontFamily:"Cormorant Garamond",fontSize:19,color:h.dark,fontWeight:600}}>{a.client_name||a.name}</div>
                         <StatusBadge status={a.status}/>
                       </div>
                       {(a.client_phone||a.phone)&&<div style={{fontSize:12,color:"#AAA",marginBottom:6}}>{a.client_phone||a.phone}</div>}
                       <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:a.status==="confirmed"?10:0}}>
                         <span style={{background:h.light,color:h.primary,fontSize:11,padding:"3px 10px",borderRadius:10,fontWeight:500}}>{svc?.label}</span>
                         <span style={{background:"#F5F5F5",color:"#888",fontSize:11,padding:"3px 10px",borderRadius:10}}>{svc?.duration} min</span>
                         <span style={{background:"#F5F5F5",color:"#999",fontSize:10,padding:"3px 8px",borderRadius:10,fontFamily:"monospace"}}>{a.ref}</span>
                       </div>
                       {a.status==="confirmed"&&(
                         <div style={{display:"flex",gap:7}}>
                           <button onClick={()=>handleAction("done",a.ref)} disabled={acting} style={{padding:"5px 12px",borderRadius:10,border:"none",background:"#E3F2FD",color:"#1565C0",fontSize:11,fontWeight:500,cursor:"pointer",display:"flex",alignItems:"center",gap:4}}>
                             {acting?<Spinner color="#1565C0" size={11}/>:"✓"} Terminé
                           </button>
                           <button onClick={()=>handleAction("cancel",a.ref)} disabled={acting} style={{padding:"5px 12px",borderRadius:10,border:"none",background:"#FFEBEE",color:"#C62828",fontSize:11,fontWeight:500,cursor:"pointer",display:"flex",alignItems:"center",gap:4}}>
                             {acting?<Spinner color="#C62828" size={11}/>:"✗"} Annuler
                           </button>
                         </div>
                       )}
                     </div>
                     <div style={{fontFamily:"Cormorant Garamond",fontSize:28,color:h.primary,fontWeight:600,flexShrink:0}}>{a.slot}</div>
                   </div>
                 </div>
               );
             })
            }
          </div>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  ROOT
// ════════════════════════════════════════════════════════════════

export default function App(){
  const [screen,setScreen]=useState("home");
  const {toasts,show:toast}=useToast();
  return(
    <div style={{maxWidth:480,margin:"0 auto",minHeight:"100vh",background:"#FAF8F5",fontFamily:"'Jost',sans-serif"}}>
      <Sty/>
      <Toasts toasts={toasts}/>
      <DemoBadge/>
      {screen==="home"   &&<Home         onClient={()=>setScreen("book")} onAdmin={()=>setScreen("admin")} onCancel={()=>setScreen("cancel")}/>}
      {screen==="book"   &&<ClientBook   onBack={()=>setScreen("home")} toast={toast}/>}
      {screen==="cancel" &&<ClientCancel onBack={()=>setScreen("home")} toast={toast}/>}
      {screen==="admin"  &&<Admin        onBack={()=>setScreen("home")} toast={toast}/>}
    </div>
  );
}
