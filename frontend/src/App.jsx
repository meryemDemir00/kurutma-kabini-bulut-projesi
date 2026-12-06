import { useEffect, useRef, useState } from "react";
import { hesaplaOturumUcreti } from "./ucret.js";

const API_URL = import.meta.env.VITE_API_URL || "";

const PROFILLER = [
  { ad: "Kısa Boy", min: 100, max: 159, sicaklik: 45, fan: 50, aktifNozul: 2 },
  { ad: "Orta Boy", min: 160, max: 179, sicaklik: 48, fan: 60, aktifNozul: 3 },
  { ad: "Uzun Boy", min: 180, max: 220, sicaklik: 50, fan: 75, aktifNozul: 4 },
];

const GERI_SAYIM_SN = 5;

const DURUM_CONFIG = {
  BEKLEME: { etiket: "Beklemede", sinif: "durum-bekleme" },
  GERI_SAYIM: { etiket: "Başlatılıyor", sinif: "durum-gerisayim" },
  CALISIYOR: { etiket: "Çalışıyor", sinif: "durum-calisiyor" },
  ALARM: { etiket: "Durduruldu", sinif: "durum-alarm" },
};

function sureBicimlendir(saniye) {
  const top = Math.max(0, Math.floor(Number(saniye) || 0));
  const dk = Math.floor(top / 60);
  const sn = top % 60;
  if (dk > 0) return `${dk} dk ${sn} sn (${top} sn)`;
  return `${sn} sn`;
}

function tlBicimlendir(tutar) {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(tutar) || 0);
}

function profilBul(boyDegeri) {
  const boyNum = Number(boyDegeri);
  if (!boyNum) return null;
  return PROFILLER.find((p) => boyNum >= p.min && boyNum <= p.max) || null;
}

function KabinKesitGosterimi({ boy, profil, durum, sicaklik, fan }) {
  const iceride = durum === "GERI_SAYIM" || durum === "CALISIYOR" || durum === "ALARM";
  const calisiyor = durum === "CALISIYOR";
  const alarm = durum === "ALARM";

  const boyNum = Math.min(220, Math.max(100, Number(boy) || 170));
  const olcek = 0.68 + ((boyNum - 100) / 120) * 0.34;
  const aktifNozulSayisi = profil ? profil.aktifNozul : 3;
  const kisiX = iceride ? 185 : 42;

  return (
    <div className="dijital-ikiz-kutu">
      <svg viewBox="0 0 340 255" width="100%" height="230" role="img" aria-label="Kurutma Kabini Kesiti">
        <defs>
          <linearGradient id="kabinIcGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={alarm ? "#fef2f2" : calisiyor ? "#fff7ed" : "#f8fafc"} />
            <stop offset="100%" stopColor={alarm ? "#fee2e2" : calisiyor ? "#ffedd5" : "#f1f5f9"} />
          </linearGradient>
        </defs>

        <line x1="12" y1="226" x2="328" y2="226" stroke="#cbd5e1" strokeWidth="2" />
        <text x="18" y="242" fontSize="10" fill="#64748b">Giriş Alanı</text>
        <text x="155" y="242" fontSize="10" fill="#64748b">Kurutma Kabini (220 cm)</text>

        <rect
          x="115"
          y="24"
          width="175"
          height="202"
          rx="6"
          fill="url(#kabinIcGrad)"
          stroke={alarm ? "#dc2626" : calisiyor ? "#ea580c" : "#94a3b8"}
          strokeWidth="2.5"
        />

        <rect x="125" y="14" width="155" height="14" rx="3" fill="#334155" />
        <text x="202" y="24" textAnchor="middle" fontSize="9" fill="#f8fafc">
          ÜST HAVA BESLEME (%{fan})
        </text>

        {iceride ? (
          <line x1="115" y1="36" x2="115" y2="224" stroke="#1e293b" strokeWidth="4" />
        ) : (
          <line x1="115" y1="36" x2="88" y2="48" stroke="#475569" strokeWidth="3" strokeDasharray="4 2" />
        )}

        {[0, 1, 2, 3].map((idx) => {
          const yPos = 192 - idx * 42;
          const aktif = idx < aktifNozulSayisi;
          return (
            <g key={idx}>
              <rect
                x="276"
                y={yPos}
                width="10"
                height="18"
                rx="2"
                fill={aktif ? (alarm ? "#dc2626" : calisiyor ? "#f97316" : "#2563eb") : "#cbd5e1"}
              />
              {calisiyor && aktif && (
                <g stroke="#f97316" strokeWidth="1.8" fill="none" strokeLinecap="round">
                  <path d={`M 270 ${yPos + 5} Q 254 ${yPos + 1} 238 ${yPos + 5} T 212 ${yPos + 5}`}>
                    <animate attributeName="opacity" values="0.2;1;0.2" dur="1.1s" repeatCount="indefinite" begin={`${idx * 0.2}s`} />
                  </path>
                  <path d={`M 270 ${yPos + 13} Q 254 ${yPos + 9} 238 ${yPos + 13} T 212 ${yPos + 13}`}>
                    <animate attributeName="opacity" values="1;0.2;1" dur="1.1s" repeatCount="indefinite" begin={`${idx * 0.2}s`} />
                  </path>
                </g>
              )}
            </g>
          );
        })}

        <g
          style={{
            transform: `translate(${kisiX}px, 225px) scale(${olcek})`,
            transition: "transform 0.85s ease-in-out",
          }}
        >
          <circle cx="0" cy="-126" r="13" fill="#334155" />
          <rect x="-11" y="-110" width="22" height="54" rx="8" fill="#1e293b" />
          <line x1="-14" y1="-104" x2="-18" y2="-62" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <line x1="14" y1="-104" x2="18" y2="-62" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <line x1="-6" y1="-56" x2="-7" y2="-2" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
          <line x1="6" y1="-56" x2="7" y2="-2" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
          <text x="0" y="-146" textAnchor="middle" fontSize="12" fontWeight="600" fill="#0f172a">
            {boy ? `${boy} cm` : "170 cm"}
          </text>
        </g>

        <text x="195" y="46" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
          {alarm
            ? "ACİL DURDURMA - AKIŞ KESİLDİ"
            : calisiyor
            ? `AKTİF KURUTMA (${sicaklik} °C)`
            : iceride
            ? "KABİN HAZIRLANIYOR..."
            : "KABİN BOŞ"}
        </text>
      </svg>
    </div>
  );
}

function TelemetriGrafik({ gecmis }) {
  const sonOturumId = gecmis && gecmis.length > 0 ? gecmis[gecmis.length - 1].oturum_id : null;
  const veriler = gecmis ? gecmis.filter((d) => d.oturum_id === sonOturumId) : [];

  if (veriler.length < 2) {
    return (
      <div className="tablo-bos-mesaj">
        Yeni oturum telemetrisi toplanıyor...
      </div>
    );
  }

  const w = 560;
  const h = 210;
  const padL = 42;
  const padR = 42;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const sicakliklar = veriler.map((d) => Number(d.sicaklik));
  const nemler = veriler.map((d) => Number(d.bagil_nem));

  const getCoord = (val, i, minVal, maxVal) => {
    const x = padL + (i / (veriler.length - 1)) * plotW;
    const norm = Math.min(1, Math.max(0, (val - minVal) / (maxVal - minVal)));
    const y = padT + plotH - norm * plotH;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  };

  const sicaklikCoords = sicakliklar.map((v, i) => getCoord(v, i, 20, 60));
  const nemCoords = nemler.map((v, i) => getCoord(v, i, 0, 100));

  const toLine = (coords) => coords.map((p) => `${p[0]},${p[1]}`).join(" ");
  const toArea = (coords) =>
    `${padL},${padT + plotH} ${toLine(coords)} ${coords[coords.length - 1][0]},${padT + plotH}`;

  const sonSicaklik = sicaklikCoords[sicaklikCoords.length - 1];
  const sonNem = nemCoords[nemCoords.length - 1];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "13px",
          color: "#334155",
          paddingBottom: "8px",
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 500 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: "#ea580c", display: "inline-block" }} />
            Sıcaklık (°C)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 500 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: "#0284c7", display: "inline-block" }} />
            Bağıl Nem (%RH)
          </span>
        </div>
        <span style={{ fontSize: "12px", color: "#64748b" }}>
          Oturum #{sonOturumId} ({veriler.length} örnek)
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="210" style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="sicaklikArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ea580c" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ea580c" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="nemArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[
          { oran: 0, sEtiket: "60°C", nEtiket: "%100" },
          { oran: 0.5, sEtiket: "40°C", nEtiket: "%50" },
          { oran: 1, sEtiket: "20°C", nEtiket: "%0" },
        ].map((satir, idx) => {
          const y = padT + plotH * satir.oran;
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray={satir.oran === 1 ? "0" : "4 4"}
              />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#ea580c" fontWeight="500">
                {satir.sEtiket}
              </text>
              <text x={w - padR + 8} y={y + 4} textAnchor="start" fontSize="10" fill="#0284c7" fontWeight="500">
                {satir.nEtiket}
              </text>
            </g>
          );
        })}

        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#cbd5e1" strokeWidth="1" />
        <line x1={w - padR} y1={padT} x2={w - padR} y2={padT + plotH} stroke="#cbd5e1" strokeWidth="1" />

        <polygon fill="url(#nemArea)" points={toArea(nemCoords)} />
        <polygon fill="url(#sicaklikArea)" points={toArea(sicaklikCoords)} />

        <polyline fill="none" stroke="#0284c7" strokeWidth="2.4" strokeLinejoin="round" points={toLine(nemCoords)} />
        <polyline fill="none" stroke="#ea580c" strokeWidth="2.6" strokeLinejoin="round" points={toLine(sicaklikCoords)} />

        <circle cx={sonNem[0]} cy={sonNem[1]} r="4" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
        <circle cx={sonSicaklik[0]} cy={sonSicaklik[1]} r="4.5" fill="#ea580c" stroke="#ffffff" strokeWidth="1.5" />

        <text x={padL} y={h - 6} textAnchor="start" fontSize="10" fill="#64748b">Başlangıç</text>
        <text x={padL + plotW / 2} y={h - 6} textAnchor="middle" fontSize="10" fill="#64748b">Zaman Akışı (2 sn / örnek)</text>
        <text x={w - padR} y={h - 6} textAnchor="end" fontSize="10" fill="#64748b">Şimdi</text>
      </svg>
    </div>
  );
}

export default function App() {
  const [boy, setBoy] = useState("");
  const [hedefSicaklik, setHedefSicaklik] = useState(48);
  const [sicaklik, setSicaklik] = useState(48);
  const [fan, setFan] = useState(60);
  const [nem, setNem] = useState(80);
  const [guc, setGuc] = useState(0);

  const [mqttAktif, setMqttAktif] = useState(false);
  const [dbAktif, setDbAktif] = useState(false);
  const [gecmisTelemetri, setGecmisTelemetri] = useState([]);

  const [durum, setDurum] = useState("BEKLEME");
  const [geriSayim, setGeriSayim] = useState(GERI_SAYIM_SN);
  const [sure, setSure] = useState(0);
  const sureRef = useRef(0);
  const [gucOrnekleri, setGucOrnekleri] = useState([]);
  const [oturumlar, setOturumlar] = useState([]);

  const [odemeOzeti, setOdemeOzeti] = useState(null);
  const [odemeAsamasi, setOdemeAsamasi] = useState("ozet");
  const [odemeYontemi, setOdemeYontemi] = useState("Kart");
  const [odemeHatasi, setOdemeHatasi] = useState("");
  const [odemeMesaji, setOdemeMesaji] = useState("");
  const oturumIdRef = useRef(null);
  const sureBaslangicRef = useRef(null);

  const profil = profilBul(boy);

  useEffect(() => {
    sureRef.current = sure;
  }, [sure]);

  useEffect(() => {
    let aktif = true;

    async function bulutVerisiCek() {
      try {
        const res = await fetch(`${API_URL}/api/durum`);
        if (!res.ok) throw new Error("API yanit vermedi");
        const data = await res.json();

        if (!aktif) return;
        setMqttAktif(data.servisler?.mqtt === "AKTIF");
        setDbAktif(data.servisler?.postgresql === "AKTIF");

        if (Array.isArray(data.gecmis)) {
          setGecmisTelemetri(data.gecmis);
        }

        if (Array.isArray(data.oturum_gecmisi)) {
          const temizOturumlar = data.oturum_gecmisi.filter(
            (o) => !/yuk deney/i.test(String(o.urun_adi || ""))
          );
          setOturumlar(temizOturumlar);
        }

        if (durum === "CALISIYOR" && !data.aktif_oturum && sureRef.current > 4) {
          setDurum("BEKLEME");
          setGuc(0);
          return;
        }

        if (data.son_telemetri && durum === "CALISIYOR") {
          const gucDeger = Number(data.son_telemetri.guc_tuketimi);
          setSicaklik(Number(data.son_telemetri.sicaklik));
          setNem(Number(data.son_telemetri.bagil_nem));
          setGuc(gucDeger);
          setGucOrnekleri((prev) => [...prev, gucDeger]);
        }
      } catch {
        if (!aktif) return;
        setMqttAktif(false);
        setDbAktif(false);
      }
    }

    bulutVerisiCek();
    const interval = setInterval(bulutVerisiCek, 3000);
    return () => {
      aktif = false;
      clearInterval(interval);
    };
  }, [durum]);

  useEffect(() => {
    if (durum !== "GERI_SAYIM") return undefined;

    const timer = setTimeout(() => {
      if (geriSayim <= 1) {
        sureBaslangicRef.current = Date.now();
        setDurum("CALISIYOR");
        setSure(0);
        setGucOrnekleri([]);
        mqttKomutGonder("KURUTMA_BASLAT");
      } else {
        setGeriSayim((prev) => prev - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [durum, geriSayim]);

  useEffect(() => {
    if (durum !== "CALISIYOR") return undefined;
    if (sureBaslangicRef.current === null) sureBaslangicRef.current = Date.now();
    const guncelle = () => {
      const yeniSure = Math.floor((Date.now() - sureBaslangicRef.current) / 1000);
      sureRef.current = yeniSure;
      setSure(yeniSure);
    };
    guncelle();
    const timer = setInterval(guncelle, 250);
    return () => clearInterval(timer);
  }, [durum]);

  async function mqttKomutGonder(komut, deger = null) {
    try {
      await fetch(`${API_URL}/api/komut`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ komut, deger }),
      });
    } catch {
      // Baglanti koparsa arayuz donmasin
    }
  }

  function handleBoyChange(e) {
    const deger = e.target.value;
    setBoy(deger);
    const bulunanProfil = profilBul(deger);
    if (bulunanProfil) {
      setHedefSicaklik(bulunanProfil.sicaklik);
      setSicaklik(bulunanProfil.sicaklik);
      setFan(bulunanProfil.fan);
    }
  }

  function handleHedefSicaklikChange(yeniDeger) {
    setHedefSicaklik(yeniDeger);
    if (durum !== "CALISIYOR") {
      setSicaklik(yeniDeger);
    }
    mqttKomutGonder("HEDEF_SICAKLIK", yeniDeger);
  }

  function handleFanChange(yeniFan) {
    setFan(yeniFan);
    mqttKomutGonder("FAN_GUCU", yeniFan);
  }

  async function handleKabinGiris() {
    if (!profil || durum === "ALARM") return;
    setOdemeMesaji("");
    setOdemeHatasi("");
    setOdemeOzeti(null);
    setOdemeAsamasi("ozet");
    setGeriSayim(GERI_SAYIM_SN);
    sureRef.current = 0;
    setSure(0);
    sureBaslangicRef.current = null;
    oturumIdRef.current = null;
    setGucOrnekleri([]);
    setDurum("GERI_SAYIM");

    await mqttKomutGonder("RESET");
    await mqttKomutGonder("HEDEF_SICAKLIK", hedefSicaklik);
    await mqttKomutGonder("FAN_GUCU", fan);

    try {
      const yanit = await fetch(`${API_URL}/api/oturum`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          urun_adi: `${profil.ad} (${boy} cm)`,
          hedef_sicaklik: hedefSicaklik,
          hedef_nem: 20.0,
        }),
      });
      if (!yanit.ok) throw new Error("Oturum kaydi olusturulamadi");
      const kayit = await yanit.json();
      oturumIdRef.current = kayit.oturum?.oturum_id ?? null;
    } catch {
      // API gecici olarak ulasilamazsa lokal sayac devam eder
    }
  }

  function odemeOzetiHazirla() {
    const sureSn = Math.max(0, sureRef.current);
    const ortGucW =
      gucOrnekleri.length > 0
        ? gucOrnekleri.reduce((top, val) => top + val, 0) / gucOrnekleri.length
        : guc > 0
        ? guc
        : 420;
    const ucret = hesaplaOturumUcreti(sureSn, ortGucW);

    return {
      profilAdi: profil ? `${profil.ad} (${boy} cm)` : "Standart Kabin",
      sureSn,
      sureEtiket: sureBicimlendir(sureSn),
      ortGucW: ortGucW.toFixed(1),
      enerjiKwh: ucret.enerjiKwh.toFixed(4),
      hizmetBedeliTl: ucret.hizmetBedeliTl.toFixed(2),
      kullanimBedeliTl: ucret.kullanimBedeliTl.toFixed(2),
      enerjiBedeliTl: ucret.enerjiBedeliTl.toFixed(2),
      ucretlendirilenDakika: ucret.ucretlendirilenDakika,
      ucretUygulanir: ucret.ucretUygulanir,
      tutarTl: ucret.tutarTl.toFixed(2),
    };
  }

  async function handleKabinCikis() {
    const bitisAnindakiSure = sureBaslangicRef.current === null
      ? sureRef.current
      : Math.floor((Date.now() - sureBaslangicRef.current) / 1000);
    sureRef.current = bitisAnindakiSure;
    setSure(bitisAnindakiSure);
    sureBaslangicRef.current = null;
    const ozet = odemeOzetiHazirla();
    setDurum("BEKLEME");
    setGuc(0);
    await mqttKomutGonder("KURUTMA_DURDUR");
    setOdemeOzeti(ozet);
    setOdemeAsamasi("ozet");
    try {
      const yanit = await fetch(`${API_URL}/api/oturum/bitir`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ucret_tl: Number(ozet.tutarTl) }),
      });
      if (!yanit.ok) throw new Error("Oturum kapatilamadi");
      const kayit = await yanit.json();
      oturumIdRef.current = kayit.oturum_id ?? oturumIdRef.current;
    } catch {
      setOdemeHatasi("Oturum kaydı tamamlanamadı. Bağlantıyı kontrol edip yeniden deneyin.");
    }
  }

  function handleOzetKapat() {
    setOdemeAsamasi("odeme");
  }

  async function handleOdemeTamamla() {
    if (odemeOzeti?.ucretUygulanir) {
      if (!oturumIdRef.current) {
        setOdemeHatasi("Ödeme kaydı için oturum numarası bulunamadı. Lütfen sayfayı yenileyip yeniden deneyin.");
        return;
      }
      setOdemeHatasi("");
      try {
        const yanit = await fetch(`${API_URL}/api/oturum/${oturumIdRef.current}/odeme`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ yontem: odemeYontemi }),
        });
        if (!yanit.ok) {
          const hata = await yanit.json().catch(() => ({}));
          throw new Error(hata.detail || "Ödeme kaydı tamamlanamadı.");
        }
        setOdemeMesaji(`Ödeme kaydı tamamlandı: ${tlBicimlendir(odemeOzeti.tutarTl)} ₺ · ${odemeYontemi}`);
      } catch (hata) {
        setOdemeHatasi(hata.message || "Ödeme kaydı tamamlanamadı. Bağlantıyı kontrol edin.");
        return;
      }
    }
    setOdemeOzeti(null);
    setOdemeAsamasi("ozet");
    setOdemeYontemi("Kart");
    setBoy("");
    setHedefSicaklik(48);
    setSicaklik(48);
    setFan(60);
    setNem(80);
    setGuc(0);
    setGucOrnekleri([]);
    setGeriSayim(GERI_SAYIM_SN);
    sureRef.current = 0;
    setSure(0);
    sureBaslangicRef.current = null;
    oturumIdRef.current = null;
    setDurum("BEKLEME");
    await mqttKomutGonder("RESET");
  }

  async function handleDurdur() {
    setDurum("ALARM");
    setGuc(0);
    await mqttKomutGonder("ESTOP");
    try {
      await fetch(`${API_URL}/api/oturum/bitir`, { method: "POST" });
    } catch {
      // Hata yoksay
    }
  }

  async function handleSifirla() {
    setHedefSicaklik(48);
    setSicaklik(48);
    setFan(60);
    setDurum("BEKLEME");
    setGuc(0);
    await mqttKomutGonder("RESET");
  }

    function handleCsvIndir() {
    if (!oturumlar || oturumlar.length === 0) return;
    const fmt = (val) => String(val ?? 0).replace(".", ",");
    const basliklar = [
      "Oturum ID",
      "Baslangic",
      "Profil",
      "Hedef Sicaklik (C)",
      "Ort. Sicaklik (C)",
      "Ortalama Nem (%)",
      "Ort. Guc (W)",
      "Ucret (TL)",
      "Durum",
    ];
    const satirlar = oturumlar.map((o) => [
      o.oturum_id,
      o.baslangic_zamani ? new Date(o.baslangic_zamani).toLocaleString("tr-TR") : "-",
      `"${o.urun_adi}"`,
      fmt(o.hedef_sicaklik),
      fmt(o.ort_sicaklik),
      fmt(o.ort_nem),
      fmt(o.ort_guc),
      fmt(Number(o.ucret_tl ?? 0).toFixed(2)),
      o.durum,
    ]);
    const csvIcerik =
      "\uFEFF" + [basliklar.join(";"), ...satirlar.map((s) => s.join(";"))].join("\n");
    const blob = new Blob([csvIcerik], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kurutma-kabini-rapor-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="panel-container">
      {odemeOzeti && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
            padding: "16px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "420px",
              background: "#ffffff",
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
              color: "#0f172a",
            }}
          >
            <>
              {odemeAsamasi === "ozet" ? (
                <>
              <h2 style={{ margin: "0 0 6px 0", fontSize: "20px" }}>Oturum Özeti</h2>
                <p style={{ margin: "0 0 18px 0", fontSize: "13px", color: "#64748b" }}>
                  {odemeOzeti.profilAdi}
                </p>

                <div style={{ display: "grid", gap: "10px", fontSize: "14px", marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Kullanılan Süre</span>
                    <strong>{odemeOzeti.sureEtiket}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Ortalama Güç</span>
                    <strong>{odemeOzeti.ortGucW} W</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Enerji Tüketimi</span>
                    <strong>{odemeOzeti.enerjiKwh} kWh</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Hizmet Bedeli</span>
                    <strong>{tlBicimlendir(odemeOzeti.hizmetBedeliTl)} ₺</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Kullanım Bedeli ({odemeOzeti.ucretlendirilenDakika} dk)</span>
                    <strong>{tlBicimlendir(odemeOzeti.kullanimBedeliTl)} ₺</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Enerji Bedeli</span>
                    <strong>{tlBicimlendir(odemeOzeti.enerjiBedeliTl)} ₺</strong>
                  </div>
                  <hr style={{ border: 0, borderTop: "1px solid #e2e8f0", margin: "4px 0" }} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "17px" }}>
                    <span>Toplam Tutar</span>
                    <strong>{tlBicimlendir(odemeOzeti.tutarTl)} ₺</strong>
                  </div>
                </div>

                {!odemeOzeti.ucretUygulanir && (
                  <p style={{ margin: "-6px 0 16px", fontSize: "13px", color: "#64748b" }}>
                    Oturum 8 saniyeyi aşmadığı için ücret yansıtılmadı.
                  </p>
                )}

                <button
                  type="button"
                  onClick={odemeOzeti.ucretUygulanir ? handleOzetKapat : handleOdemeTamamla}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    fontSize: "15px",
                    fontWeight: 600,
                    borderRadius: "8px",
                    border: "none",
                    background: "#0f172a",
                    color: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  {odemeOzeti.ucretUygulanir ? "Ödemeye Geç" : "Oturumu Kapat"}
                </button>
                </>
              ) : (
                <>
                  <h2 style={{ margin: "0 0 6px 0", fontSize: "20px" }}>Ödeme</h2>
                  <p style={{ margin: "0 0 18px 0", fontSize: "13px", color: "#64748b" }}>
                    Oturum tutarı: <strong>{tlBicimlendir(odemeOzeti.tutarTl)} ₺</strong>
                  </p>
                  <label htmlFor="odemeYontemi" style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600 }}>
                    Ödeme yöntemi
                  </label>
                  <select
                    id="odemeYontemi"
                    value={odemeYontemi}
                    onChange={(e) => setOdemeYontemi(e.target.value)}
                    style={{ width: "100%", padding: "11px", marginBottom: "14px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#fff", fontSize: "15px" }}
                  >
                    <option value="Kart">Kart</option>
                    <option value="Nakit">Nakit</option>
                  </select>
                  <p style={{ margin: "0 0 18px 0", fontSize: "12px", lineHeight: 1.5, color: "#64748b" }}>
                    Ödeme onayı bu prototip içinde alınır; banka veya harici ödeme kuruluşu bağlantısı bulunmamaktadır.
                  </p>
                  {odemeHatasi && (
                    <p role="alert" style={{ margin: "0 0 12px", color: "#b91c1c", fontSize: "13px" }}>
                      {odemeHatasi}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleOdemeTamamla}
                    style={{ width: "100%", padding: "12px 16px", fontSize: "15px", fontWeight: 600, borderRadius: "8px", border: "none", background: "#0f766e", color: "#fff", cursor: "pointer", marginBottom: "8px" }}
                  >
                    Ödemeyi Tamamla
                  </button>
                  <button
                    type="button"
                    onClick={() => setOdemeAsamasi("ozet")}
                    style={{ width: "100%", padding: "10px 16px", fontSize: "14px", fontWeight: 600, borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff", color: "#334155", cursor: "pointer" }}
                  >
                    Özete Dön
                  </button>
                </>
              )}
            </>
          </div>
        </div>
      )}

      <header className="panel-header">
        <div>
          <h1>Kurutma Kabini Kontrol Paneli</h1>
        </div>
        <div className="saglik-ve-durum">
          <div className="servis-saglik-kutusu">
            <div className="servis-item">
              <span className={`dot ${mqttAktif ? "dot-online" : ""}`}></span>
              <span>MQTT</span>
            </div>
            <div className="servis-item">
              <span className={`dot ${dbAktif ? "dot-online" : ""}`}></span>
              <span>PostgreSQL</span>
            </div>
          </div>
          <span className={`durum-rozet ${DURUM_CONFIG[durum].sinif}`}>
            {DURUM_CONFIG[durum].etiket}
          </span>
        </div>
      </header>

      {odemeMesaji && (
        <div role="status" style={{ marginBottom: "16px", padding: "12px 16px", borderRadius: "8px", background: "#ecfdf5", color: "#047857", fontWeight: 600 }}>
          {odemeMesaji}
        </div>
      )}

      {durum === "ALARM" && (
        <div className="alarm-banner">
          <span>Kabin durduruldu (Güvenlik kilidi / Acil durdurma).</span>
          <button className="btn-sifirla" onClick={handleSifirla}>
            Sıfırla
          </button>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="panel-card">
          <div className="card-header">
            <h3>Kabin Ayarları</h3>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label htmlFor="boyInput">Kullanıcı Boyu (cm)</label>
              <input
                id="boyInput"
                type="number"
                min="100"
                max="220"
                value={boy}
                onChange={handleBoyChange}
                placeholder="Örn: 175"
                disabled={durum === "CALISIYOR" || durum === "ALARM"}
              />
            </div>

            <div className="profil-ozet-kutu">
              {profil ? (
                <>
                  <div className="profil-baslik">{profil.ad}</div>
                  <div className="profil-detay">
                    Önerilen: {profil.sicaklik}°C | %{profil.fan} Fan | {profil.aktifNozul} Aktif Nozul
                  </div>
                </>
              ) : (
                <div className="profil-bos">Boy bilgisi girildiğinde profil otomatik seçilir.</div>
              )}
            </div>

            <div className="parametre-slider-grup">
              <div className="slider-etiket">
                <span>Hedef Sıcaklık</span>
                <strong>{hedefSicaklik} °C</strong>
              </div>
              <input
                type="range"
                min="35"
                max="54"
                value={hedefSicaklik}
                onChange={(e) => handleHedefSicaklikChange(Number(e.target.value))}
                disabled={durum === "ALARM"}
              />

              <div className="slider-etiket" style={{ marginTop: "14px" }}>
                <span>Fan Gücü</span>
                <strong>%{fan}</strong>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={fan}
                onChange={(e) => handleFanChange(Number(e.target.value))}
                disabled={durum === "ALARM"}
              />
            </div>
          </div>
        </div>

        <div className="panel-card">
          <div className="card-header">
            <h3>Kabin Fiziksel Durum Simülasyonu</h3>
            <span className="kayit-sayac">
              {profil ? `${profil.aktifNozul}/4 Bölge` : "Otomatik Yükseklik"}
            </span>
          </div>
          <div className="card-body">
            <KabinKesitGosterimi
              boy={boy}
              profil={profil}
              durum={durum}
              sicaklik={sicaklik}
              fan={fan}
            />
          </div>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginTop: "20px" }}>
        <div className="panel-card">
          <div className="card-header">
            <h3>Canlı Durum</h3>
          </div>
          <div className="card-body">
            <div className="telemetri-metrikler">
              <div className="metrik-kutu">
                <span className="metrik-baslik">Sıcaklık</span>
                <span className="metrik-deger">{sicaklik} <small>°C</small></span>
              </div>
              <div className="metrik-kutu">
                <span className="metrik-baslik">Nem</span>
                <span className="metrik-deger">%{nem}</span>
              </div>
              <div className="metrik-kutu">
                <span className="metrik-baslik">Fan</span>
                <span className="metrik-deger">%{fan}</span>
              </div>
              <div className="metrik-kutu">
                <span className="metrik-baslik">Güç</span>
                <span className="metrik-deger">{guc} <small>W</small></span>
              </div>
              <div className="metrik-kutu" style={{ gridColumn: "span 2" }}>
                <span className="metrik-baslik">Süre</span>
                <span className="metrik-deger">{sure} <small>sn</small></span>
              </div>
            </div>

            <div className="durum-aciklama-alani">
              {durum === "BEKLEME" && <span>Kabin beklemede.</span>}
              {durum === "GERI_SAYIM" && (
                <span className="durum-uyari">Başlamaya {geriSayim} saniye...</span>
              )}
              {durum === "CALISIYOR" && (
                <span className="durum-aktif">Kurutma işlemi yapılıyor.</span>
              )}
              {durum === "ALARM" && <span className="durum-hata">İşlem durduruldu.</span>}
            </div>

            <div className="buton-grubu">
              <button
                type="button"
                className="btn btn-baslat"
                onClick={handleKabinGiris}
                disabled={!profil || durum !== "BEKLEME"}
              >
                Kişi Girdi
              </button>
              <button
                type="button"
                className="btn btn-durdur"
                onClick={handleKabinCikis}
                disabled={durum !== "CALISIYOR"}
              >
                Durdur
              </button>
              <button
                type="button"
                className="btn btn-alarm"
                onClick={handleDurdur}
                disabled={durum === "BEKLEME" || durum === "ALARM"}
              >
                Acil Durdur
              </button>
            </div>
          </div>
        </div>

        <div className="panel-card">
          <div className="card-header">
            <h3>Sıcaklık ve Bağıl Nem Eğrisi</h3>
          </div>
          <div className="card-body">
            <TelemetriGrafik gecmis={gecmisTelemetri} />
          </div>
        </div>
      </div>

      <div className="panel-card" style={{ marginTop: "20px" }}>
        <div className="card-header">
          <h3>Veritabanı Oturum Kayıtları</h3>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span className="kayit-sayac">{oturumlar.length} oturum</span>
            {oturumlar.length > 0 && (
              <button
                type="button"
                onClick={handleCsvIndir}
                style={{
                  padding: "4px 10px",
                  fontSize: "12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                CSV İndir
              </button>
            )}
          </div>
        </div>
        <div className="card-body">
          {oturumlar.length === 0 ? (
            <div className="tablo-bos-mesaj">Kayıtlı oturum bulunmuyor.</div>
          ) : (
            <div className="tablo-sarmalayici">
              <table className="veri-tablosu">
                <thead>
                  <tr>
                    <th>Oturum ID</th>
                    <th>Başlangıç</th>
                    <th>Profil / Kullanıcı</th>
                    <th>Hedef</th>
                    <th>Ort. Sıcaklık</th>
                    <th>Son Nem</th>
                    <th>Ort. Güç</th>
                    <th>Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {oturumlar.map((o) => (
                    <tr key={o.oturum_id}>
                      <td>#{o.oturum_id}</td>
                      <td>
                        {o.baslangic_zamani
                          ? new Date(o.baslangic_zamani).toLocaleTimeString("tr-TR")
                          : "-"}
                      </td>
                      <td>{o.urun_adi}</td>
                      <td>{o.hedef_sicaklik} °C</td>
                      <td>{o.ort_sicaklik} °C</td>
                      <td>%{o.ort_nem}</td>
                      <td>{o.ort_guc} W</td>
                      <td>{o.durum}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
