# Akıllı Kıyafet Kurutma Kabini Yönetim Sistemi

**Ders:** TBL345 – Bulut Bilişimde Sanallaştırma Teknolojilerine Giriş  
**Öğrenci:** Meryem Demir (`241307039`)  
**Bulut ortamı:** AWS EC2  
**Uygulama türü:** Docker Compose ile dağıtılan web tabanlı yazılım prototipi

## Proje özeti

Bu proje, kurutma kabini oturumlarını web arayüzünden başlatmak ve izlemek için hazırlanmıştır. React arayüzü; oturum durumu, süre, sıcaklık, nem, fan ve güç telemetrisini gösterir. Oturum kayıtları PostgreSQL’de tutulur. MQTT üzerinden kabin komutları iletilir ve simülatör telemetri üretir.

Uygulama eğitim amaçlı bir yazılım prototipidir. Sıcaklık, nem ve güç değerleri Python simülatöründen gelir; fiziksel sensör, ısıtıcı, fan veya bağımsız bir güvenlik devresi bu teslimde bulunmaz. Ödeme ekranı oturum tutarını ve onay akışını gösterir; harici bir ödeme kuruluşuna işlem göndermez.

## Ders isterleriyle ilişki

| İster | Projedeki karşılığı |
| --- | --- |
| Somut bir problemin seçilmesi ve açıklanması | Kurutma kabini kullanımının oturum, telemetri ve ücret bilgileriyle izlenmesi; sektör araştırması ve literatür değerlendirmesi raporda açıklanır. |
| Materyal, yöntem ve mimari | React, Nginx, FastAPI, MQTT, Python simülatörü ve PostgreSQL bileşenleri bu README’de ve rapordaki mimari bölümünde tanıtılır. |
| Akış, sözde kod, durum modeli ve ERD | Raporun algoritma/modelleme bölümü ile `docs/` altındaki diyagramlar kullanılır. |
| Sanallaştırma ve bulut üzerinde çalışma | Servisler Docker Compose ile konteynerleştirilmiştir; bulut dağıtım ortamı AWS EC2 olarak raporlanmıştır. |
| Deneysel sonuç ve değerlendirme | Deney yöntemi ve gözlenen sonuçlar raporun deneysel değerlendirme bölümünde, ilgili ekran görüntüleri ve CSV örnekleri teslim ZIP’indeki `ekler_ve_veri_setleri/` klasöründe yer alır. Yeni ölçüm yapılmadan kaynak tüketimi veya performans değeri varsayılmamalıdır. |
| Sonuç, katkı, sınırlılıklar ve kaynakça | Raporun sonuç/tartışma ve kaynaklar bölümlerinde verilir. |
| Sunum videosu ve dosya paketi | İstenen 5–10 dakikalık video teslim öncesi `video/` klasörüne eklenir. Son ZIP, rapor, kaynak kod, veri/ekler ve video dosyasını içermelidir. |

## Mimari

```mermaid
flowchart LR
    B[Tarayıcı] -->|HTTP :80| F[React arayüzü / Nginx]
    F -->|/api proxy| A[FastAPI]
    A -->|SQL| P[(PostgreSQL)]
    A -->|kabin/komut| M[Mosquitto MQTT]
    S[Python simülatörü] -->|kabin/telemetri| M
    M --> I[Python ingestor]
    I -->|telemetri kaydı| P
```

### Servisler

| Servis | Görevi | Compose içindeki erişim |
| --- | --- | --- |
| `frontend` | React üretim dosyalarını Nginx ile sunar; `/api/` isteklerini API’ye yönlendirir. | Web `80` |
| `api` | Oturum başlatma/bitirme, sistem durumu ve MQTT komut uçlarını sağlar. | API `8000`; Nginx servise iç ağdan erişir. |
| `mosquitto` | `kabin/komut` ve `kabin/telemetri` mesajlarını taşır. | MQTT `1883`; ana bilgisayarda yalnızca `127.0.0.1` |
| `simulator` | Komutlara göre örnek sıcaklık, nem, fan ve güç telemetrisi üretir. | Compose iç ağı |
| `ingestor` | MQTT telemetrisini aktif oturumla ilişkilendirip veritabanına kaydeder. | Compose iç ağı |
| `postgres` | Oturum ve telemetri kayıtlarını saklar. | PostgreSQL `5432`; ana bilgisayarda yalnızca `127.0.0.1` |

Uygulamanın ana Compose tanımı depo kökündeki `docker-compose.yml` dosyasıdır. PostgreSQL şeması `docker/postgres-init.sql`, MQTT yapılandırması `docker/mosquitto/mosquitto.conf` dosyasındadır. PostgreSQL verileri `pgdata` adlı Docker volume’ünde saklanır.

### Veri akışı

1. Kullanıcı web arayüzünden profil ve oturum ayarlarını seçer.
2. Arayüz FastAPI’ye oturum isteği gönderir ve MQTT üzerinden başlangıç/ayar komutlarını yayımlar.
3. Simülatör MQTT telemetrisi üretir; ingestor kayıtları PostgreSQL’e yazar.
4. Arayüz `/api/durum` üzerinden servis, aktif oturum ve geçmiş bilgilerini alır.
5. Normal çıkışta oturum özeti gösterilir; kullanıcı onayından sonra arayüz başlangıç durumuna döner. Acil durdurma `ESTOP` komutunu yollar. Bu yazılım komutu fiziksel güvenlik devresinin yerine geçmez.

### Veri modeli

- **`oturumlar`:** Oturum kimliği, ürün/profil adı, başlangıç-bitiş zamanları, hedef sıcaklık/nem, ücret, oturum durumu, ödeme durumu ve ödeme yöntemi.
- **`telemetri`:** Oturumla ilişkili zaman damgalı sıcaklık, bağıl nem, fan hızı ve güç ölçümleri.
- Telemetri sorgularını desteklemek üzere oturum kimliği ve kayıt zamanına göre indeks tanımlanır. Alanların kesin tanımı `docker/postgres-init.sql` içindedir.

### Ücret hesabı

Normal durdurma 8 saniye veya daha kısa sürede yapılırsa oturum ücretsiz kapatılır. Süre 8 saniyeyi aşarsa tutar; **1,50 TL hizmet bedeli + başlanan her dakika için 0,35 TL + ölçülen ortalama güçten hesaplanan kWh başına 4,50 TL** bileşenlerinin toplamıdır. Ücretli oturumda en az bir dakika kullanım bedeli hesaplanır. Tutar oturum kapanışında API’ye gönderilir ve veritabanı/CSV oturum kaydına yazılır. Ödeme onaylandığında seçilen yöntem ve ödeme durumu veritabanında saklanır; harici banka veya kart tahsilatı yapılmaz.

## Gereksinimler

- Docker Desktop (Windows’ta Linux konteynerleri ve Docker Compose eklentisi etkin)
- Web portu `80` ve API portu `8000` kullanılabilir olmalı
- EC2’de çalıştırılacaksa örnek `.env` yerine sunucuya özel parola kullanılmalı; güvenlik grubu yalnızca gereken kaynaklara ve portlara izin vermeli

## Yerel kurulum ve çalıştırma

Komutları `docker-compose.yml` dosyasının bulunduğu proje kökünde, Windows PowerShell ile çalıştırın.

### 1. Ortam dosyasını oluşturun

```powershell
Copy-Item .\docker\.env.example .\docker\.env
notepad .\docker\.env
```

`docker/.env` içindeki `POSTGRES_USER`, `POSTGRES_PASSWORD` ve `POSTGRES_DB` değerlerini kontrol edin. Gerçek parola içeren `.env` dosyasını GitHub’a, rapora veya paylaşılacak ZIP’e koymayın. Teslim paketinde yalnızca örnek yapılandırma bulunur.

### 2. Yapılandırmayı doğrulayın ve servisleri başlatın

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

İlk derleme sırasında Docker imajları indirilir ve frontend/backend imajları oluşturulur; internet bağlantısına ve ilk çalıştırmada daha uzun süreye ihtiyaç olabilir.

### 3. Arayüzü ve servis durumunu kontrol edin

- Web arayüzü: <http://localhost/>
- Sistem durumu: <http://localhost/api/durum>
- API etkileşimli belgeleri: <http://localhost:8000/docs>

PowerShell kontrolü:

```powershell
Invoke-WebRequest http://localhost/ -UseBasicParsing
Invoke-RestMethod http://localhost/api/durum | ConvertTo-Json -Depth 6
```

Durum yanıtında `servisler.postgresql` ve `servisler.mqtt` alanlarının `AKTIF` olması beklenir. Web sayfası açılsa bile bu alanlardan biri `KAPALI` ise ilgili servis günlüklerini inceleyin.

## Kullanım ve kontrol senaryosu

1. Arayüzde desteklenen boy aralığında profil seçin ve oturumu başlatın.
2. Sayaç ve telemetri güncellemelerini izleyin; kayıtlar oturumla birlikte veritabanına aktarılır.
3. **Durdur** normal kapanış ve ücret akışını başlatır. 8 saniye ve altında ücret oluşmaz; daha uzun oturumlarda özet ve ödeme adımı açılır. Ödeme onayı, seçilen ödeme yöntemiyle veritabanına kaydedilir ve arayüzü yeni oturuma hazırlar.
4. Geçmiş oturumları inceleyin ve CSV dışa aktarımını kontrol edin.
5. **Acil Durdur** komutu ayrı bir güvenlik yolu olarak `ESTOP` gönderir ve ödeme akışına girmez. Bu yalnızca yazılım simülasyonudur; acil durdurma sonrasında sistem manuel sıfırlama gerektirir.

CSV dosyası arayüzdeki **CSV İndir** düğmesinden alınır. Beklenen başlıklar arasında oturum kimliği, başlangıç zamanı, profil, hedef/ortalama sıcaklık, ortalama nem/güç, ücret ve durum bulunur.

## Günlükler ve kapatma

```powershell
# Servis durumları
docker compose ps

# Bütün servislerin son günlükleri
docker compose logs --tail=100

# Tek servisi canlı izleme
docker compose logs -f api

# Servisleri durdur; veritabanı volume'ünü koru
docker compose down
```

`docker compose down -v` PostgreSQL ve MQTT için kullanılan kalıcı volume’leri de siler. Veritabanını sıfırlamak istemiyorsanız `-v` kullanmayın.

## Bulut dağıtımı ve ağ erişimi

Proje Docker Compose ile AWS EC2 sanal makinesinde çalışacak şekilde paketlenmiştir. EC2’de de aynı kurulum ve başlatma komutları kullanılır. Kullanıcı arayüzüne HTTP üzerinden erişim için güvenlik grubunda web trafiğine izin verin; SSH erişimini kendi yönetim IP’nizle sınırlandırın. Compose dosyası API `8000` portunu ana bilgisayara yayımlar; dışarıdan API erişimi gerekmiyorsa EC2 güvenlik grubunda bu porta genel erişim açmayın. PostgreSQL ve MQTT port eşlemeleri Compose dosyasında yalnızca `127.0.0.1` arayüzüne bağlıdır.

Bu teslimde HTTPS/TLS sonlandırması, otomatik ölçekleme, CloudWatch alarmı, kullanıcı kimlik doğrulaması ve fiziksel kabin güvenlik donanımı uygulamanın kapsamı dışındadır. Bunlar raporda sınırlılık ve gelecek çalışma olarak değerlendirilir.

## Proje dosyaları

```text
backend/                 FastAPI, MQTT ingestor ve simülatör
docker/                  PostgreSQL şeması, Mosquitto yapılandırması ve .env örneği
docs/                    Mimari, akış, durum ve ERD diyagramları
frontend/                React arayüzü, Nginx yapılandırması ve Dockerfile
docker-compose.yml       Altı servisin ana Compose tanımı
README.md                Bu kurulum ve kullanım kılavuzu
```

Teslim ZIP’inde ayrıca öğrenci numarasıyla adlandırılmış rapor, `ekler_ve_veri_setleri/` altında CSV ve proje ekran görüntüleri ile video eklenecek `video/` klasörü bulunur. Rapor; teorik çerçeve, deneysel değerlendirme, kişisel katkı, kaynakça ve şekilleri içerir.

## Diyagram ve ek dosyalar

- [Sistem mimarisi](docs/mimari.png)
- [Uygulama akış şeması](docs/akis-semasi.png)
- [Oturum durum diyagramı](docs/durum-diyagrami.png)
- [Varlık-ilişki diyagramı](docs/erd.png)

## Kapsam ve teknik notlar

- MQTT broker yapılandırmasında anonim bağlantı etkinleştirilmiştir; servis yalnızca proje ağı ve yerel geliştirme gereksinimleri düşünülerek düzenlenmiştir. Üretim kullanımı için kimlik doğrulama ve TLS yapılandırılmalıdır.
- EC2 güvenlik grubu, Docker port eşlemeleri ve güçlü veritabanı parolası birlikte değerlendirilmelidir.
- Performans/kaynak tüketimi sonuçları ölçüm ortamı ve gözlem süresiyle birlikte raporlanmalıdır; bu README ek ölçüm sonucu iddia etmez.
