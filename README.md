# Akıllı Kıyafet Kurutma Kabini Yönetim Sistemi

**Ders:** TBL345 Bulut Bilişimde Sanallaştırma Teknolojilerine Giriş  
**Öğrenci:** Meryem Demir (`241307039`)  
**Bulut Altyapısı:** AWS EC2

Bu depo, kurutma oturumlarını web arayüzünde izleyen eğitim amaçlı bir yazılım prototipidir. Değerler Python simülatöründen gelir; gerçek sensör, ısıtıcı, fan veya fiziksel güvenlik devresi yoktur. Oturum tutarı; hizmet bedeli, kullanım süresi ve enerji tüketimine göre hesaplanır. Harici ödeme sağlayıcısı bağlı değildir.

## Mimari ve Servisler

Sistem, AWS EC2 sanal sunucu altyapısı üzerinde çalışacak biçimde konteynerleştirilmiş altı servisten oluşur:

- **frontend:** React üretim derlemesini Nginx sunar (`80` portu); `/api` isteklerini API servisine yönlendirir.
- **api:** FastAPI ile oturum, durum ve MQTT komut uçları (`8000` portu).
- **mosquitto:** `kabin/komut` ve `kabin/telemetri` MQTT konuları (`1883` portu).
- **simulator:** Komutlara göre örnek sıcaklık, nem, fan ve güç telemetrisi üretir.
- **ingestor:** MQTT telemetrisini aktif oturumla ilişkilendirip PostgreSQL'e yazar.
- **postgres:** `oturumlar` ve `telemetri` tabloları (`5432` portu); şema `docker/postgres-init.sql` içindedir.

## Çalıştırma Adımları

Docker Engine ve Compose eklentisi kurulu olan sunucuda veya yerel ortamda servisleri başlatmak için `docker/.env` dosyasının hazır olduğundan emin olun (gerçek parolaları depoya eklemeyin):

```powershell
docker compose up -d --build
docker compose ps