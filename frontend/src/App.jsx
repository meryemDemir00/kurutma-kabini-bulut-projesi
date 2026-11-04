import { useEffect, useState } from "react";

const PROFILLER = [
  { ad: "Kısa Boy", min: 100, max: 159, sicaklik: 45, fan: 50 },
  { ad: "Orta Boy", min: 160, max: 179, sicaklik: 50, fan: 60 },
  { ad: "Uzun Boy", min: 180, max: 220, sicaklik: 55, fan: 75 },
];

const GERI_SAYIM_SN = 5;

const DURUM_CONFIG = {
  BEKLEME: { etiket: "Beklemede", sinif: "durum-bekleme" },
  GERI_SAYIM: { etiket: "Başlatılıyor", sinif: "durum-gerisayim" },
  CALISIYOR: { etiket: "Çalışıyor", sinif: "durum-calisiyor" },
  ALARM: { etiket: "Durduruldu", sinif: "durum-alarm" },
};

function profilBul(boyDegeri) {
  const boyNum = Number(boyDegeri);
  if (!boyNum) return null;
  return PROFILLER.find((p) => boyNum >= p.min && boyNum <= p.max) || null;
}

export default function App() {
  const [boy, setBoy] = useState("");
  const [sicaklik, setSicaklik] = useState(45);
  const [fan, setFan] = useState(50);
  const [nem, setNem] = useState(80);
  const [guc, setGuc] = useState(0);

  const [durum, setDurum] = useState("BEKLEME");
  const [geriSayim, setGeriSayim] = useState(GERI_SAYIM_SN);
  const [sure, setSure] = useState(0);
  const [oturumlar, setOturumlar] = useState([]);

  const profil = profilBul(boy);

  useEffect(() => {
    let timer;

    if (durum === "GERI_SAYIM") {
      timer = setTimeout(() => {
        if (geriSayim <= 1) {
          setDurum("CALISIYOR");
          setSure(0);
          setNem(80);
        } else {
          setGeriSayim((prev) => prev - 1);
        }
      }, 1000);
    }

    if (durum === "CALISIYOR") {
      timer = setTimeout(() => {
        setSure((prev) => prev + 1);
        setNem((prevNem) => (prevNem > 35 ? prevNem - 1 : 35));
        setGuc(Math.round(sicaklik * 25 + fan * 4));
      }, 1000);
    }

    if (durum === "BEKLEME" || durum === "ALARM") {
      setGuc(0);
    }

    return () => clearTimeout(timer);
  }, [durum, geriSayim, sure, sicaklik, fan]);

  function handleBoyChange(e) {
    const deger = e.target.value;
    setBoy(deger);
    const bulunanProfil = profilBul(deger);
    if (bulunanProfil) {
      setSicaklik(bulunanProfil.sicaklik);
      setFan(bulunanProfil.fan);
    }
  }

  function handleKabinGiris() {
    if (!profil || durum === "ALARM") return;
    setGeriSayim(GERI_SAYIM_SN);
    setSure(0);
    setNem(80);
    setDurum("GERI_SAYIM");
  }

  function handleKabinCikis() {
    if (durum === "CALISIYOR") {
      const yeniKayit = {
        id: oturumlar.length + 1,
        tarih: new Date().toLocaleTimeString("tr-TR"),
        boy: Number(boy),
        profilAdi: profil ? profil.ad : "-",
        calismaSuresi: sure,
        sonNem: nem,
        ortalamaSicaklik: sicaklik,
        fanGucu: fan,
        harcananGuc: guc,
      };
      setOturumlar([yeniKayit, ...oturumlar]);
    }
    setDurum("BEKLEME");
  }

  function handleDurdur() {
    setDurum("ALARM");
    setGuc(0);
  }

  function handleSifirla() {
    setSicaklik(45);
    setDurum("BEKLEME");
  }

  return (
    <div className="panel-container">
      {/* Üst Çubuk */}
      <header className="panel-header">
        <div>
          <h1>Kurutma Kabini Kontrol Paneli</h1>
        </div>
        <div className="saglik-ve-durum">
          <div className="servis-saglik-kutusu">
            <div className="servis-item">
              <span className="dot dot-online"></span>
              <span>MQTT</span>
            </div>
            <div className="servis-item">
              <span className="dot dot-online"></span>
              <span>PostgreSQL</span>
            </div>
          </div>
          <span className={`durum-rozet ${DURUM_CONFIG[durum].sinif}`}>
            {DURUM_CONFIG[durum].etiket}
          </span>
        </div>
      </header>

      {/* Alarm Durumu */}
      {durum === "ALARM" && (
        <div className="alarm-banner">
          <span>Kabin durduruldu.</span>
          <button className="btn-sifirla" onClick={handleSifirla}>
            Sıfırla
          </button>
        </div>
      )}

      {/* Ana Paneller */}
      <div className="dashboard-grid">
        {/* Ayarlar */}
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
                    Önerilen: {profil.sicaklik}°C | %{profil.fan} Fan
                  </div>
                </>
              ) : (
                <div className="profil-bos">Boy bilgisi girildiğinde profil otomatik seçilir.</div>
              )}
            </div>

            <div className="parametre-slider-grup">
              <div className="slider-etiket">
                <span>Hedef Sıcaklık</span>
                <strong>{sicaklik} °C</strong>
              </div>
              <input
                type="range"
                min="30"
                max="60"
                value={sicaklik}
                onChange={(e) => setSicaklik(Number(e.target.value))}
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
                onChange={(e) => setFan(Number(e.target.value))}
                disabled={durum === "ALARM"}
              />
            </div>
          </div>
        </div>

        {/* Canlı Değerler */}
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
                Kişi Çıktı
              </button>
              <button
                type="button"
                className="btn btn-alarm"
                onClick={handleDurdur}
                disabled={durum === "BEKLEME" || durum === "ALARM"}
              >
                Durdur
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Oturumlar */}
      <div className="panel-card" style={{ marginTop: "20px" }}>
        <div className="card-header">
          <h3>Geçmiş Oturumlar</h3>
          <span className="kayit-sayac">{oturumlar.length} kayıt</span>
        </div>
        <div className="card-body">
          {oturumlar.length === 0 ? (
            <div className="tablo-bos-mesaj">Kayıtlı oturum bulunmuyor.</div>
          ) : (
            <div className="tablo-sarmalayici">
              <table className="veri-tablosu">
                <thead>
                  <tr>
                    <th>Sıra</th>
                    <th>Saat</th>
                    <th>Boy</th>
                    <th>Profil</th>
                    <th>Süre</th>
                    <th>Nem</th>
                    <th>Sıcaklık</th>
                    <th>Fan</th>
                    <th>Tüketim</th>
                  </tr>
                </thead>
                <tbody>
                  {oturumlar.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td>{o.tarih}</td>
                      <td>{o.boy} cm</td>
                      <td>{o.profilAdi}</td>
                      <td>{o.calismaSuresi} sn</td>
                      <td>%{o.sonNem}</td>
                      <td>{o.ortalamaSicaklik} °C</td>
                      <td>%{o.fanGucu}</td>
                      <td>{o.harcananGuc} W</td>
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