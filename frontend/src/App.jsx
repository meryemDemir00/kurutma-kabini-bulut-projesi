import { useEffect, useState } from "react";

// NOT: Bu profil değerleri ÖRNEKTİR. Nihai değerleri tasarım kararı olarak
// belirleyip raporda gerekçelendireceğiz.
const PROFILLER = [
  { ad: "Kısa boy", min: 100, max: 159, sicaklik: 45, fan: 50 },
  { ad: "Orta boy", min: 160, max: 179, sicaklik: 50, fan: 60 },
  { ad: "Uzun boy", min: 180, max: 220, sicaklik: 55, fan: 70 },
];

const GERI_SAYIM_SN = 5;

const DURUM_YAZISI = {
  BEKLEME: "Beklemede",
  GERI_SAYIM: "Geri sayım",
  CALISIYOR: "Çalışıyor",
};

function profilBul(boy) {
  return PROFILLER.find((p) => boy >= p.min && boy <= p.max) || null;
}

export default function App() {
  const [boy, setBoy] = useState("");
  const [sicaklik, setSicaklik] = useState(45);
  const [fan, setFan] = useState(50);

  const [durum, setDurum] = useState("BEKLEME");
  const [geriSayim, setGeriSayim] = useState(GERI_SAYIM_SN);
  const [sure, setSure] = useState(0);
  const [oturumlar, setOturumlar] = useState([]);

  const profil = profilBul(Number(boy));

  // Her saniye bir adım ilerleyen sayaç
  useEffect(() => {
    if (durum === "GERI_SAYIM") {
      const id = setTimeout(() => {
        if (geriSayim <= 1) {
          setDurum("CALISIYOR");
          setSure(0);
        } else {
          setGeriSayim(geriSayim - 1);
        }
      }, 1000);
      return () => clearTimeout(id);
    }
    if (durum === "CALISIYOR") {
      const id = setTimeout(() => setSure(sure + 1), 1000);
      return () => clearTimeout(id);
    }
  }, [durum, geriSayim, sure]);

  function boyDegisti(e) {
    const deger = e.target.value;
    setBoy(deger);
    const p = profilBul(Number(deger));
    if (p) {
      setSicaklik(p.sicaklik);
      setFan(p.fan);
    }
  }

  function kisiGirdi() {
    if (!profil) return;
    setGeriSayim(GERI_SAYIM_SN);
    setSure(0);
    setDurum("GERI_SAYIM");
  }

  function kisiCikti() {
    if (durum === "CALISIYOR") {
      setOturumlar([
        {
          no: oturumlar.length + 1,
          boy: Number(boy),
          profil: profil ? profil.ad : "-",
          sure,
          sicaklik,
          fan,
        },
        ...oturumlar,
      ]);
    }
    setDurum("BEKLEME");
  }

  return (
    <div>
      <h1>Akıllı Kıyafet Kurutma Kabini</h1>

      <h2>Boy ve profil</h2>
      <label>
        Boyunuz (cm):{" "}
        <input type="number" value={boy} onChange={boyDegisti} placeholder="örn. 170" />
      </label>
      <p>{profil ? `Seçilen profil: ${profil.ad}` : "Geçerli bir boy girin (100-220 cm)"}</p>

      <h2>Ayarlar</h2>
      <p>
        Hedef sıcaklık: <strong>{sicaklik} °C</strong>
      </p>
      <input
        type="range"
        min="30"
        max="60"
        value={sicaklik}
        onChange={(e) => setSicaklik(Number(e.target.value))}
      />
      <p>
        Fan gücü: <strong>%{fan}</strong>
      </p>
      <input
        type="range"
        min="20"
        max="100"
        value={fan}
        onChange={(e) => setFan(Number(e.target.value))}
      />

      <h2>Kabin durumu</h2>
      <p>
        Durum: <strong>{DURUM_YAZISI[durum]}</strong>
      </p>
      {durum === "GERI_SAYIM" && <p>{geriSayim} saniye sonra başlıyor...</p>}
      {durum === "CALISIYOR" && <p>Çalışma süresi: {sure} sn</p>}

      <button onClick={kisiGirdi} disabled={!profil || durum !== "BEKLEME"}>
        Kişi girdi
      </button>{" "}
      <button onClick={kisiCikti} disabled={durum === "BEKLEME"}>
        Kişi çıktı
      </button>
      <p>(Gerçek kabinde bu iki durumu sensör algılar, burada düğmeyle taklit edilir.)</p>

      <h2>Oturum geçmişi</h2>
      {oturumlar.length === 0 ? (
        <p>Henüz tamamlanmış oturum yok.</p>
      ) : (
        <table border="1" cellPadding="6">
          <thead>
            <tr>
              <th>No</th>
              <th>Boy (cm)</th>
              <th>Profil</th>
              <th>Süre (sn)</th>
              <th>Sıcaklık (°C)</th>
              <th>Fan (%)</th>
            </tr>
          </thead>
          <tbody>
            {oturumlar.map((o) => (
              <tr key={o.no}>
                <td>{o.no}</td>
                <td>{o.boy}</td>
                <td>{o.profil}</td>
                <td>{o.sure}</td>
                <td>{o.sicaklik}</td>
                <td>{o.fan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}