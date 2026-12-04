# Kurutma Kabini Bulut Izleme ve Kontrol Sistemi

Bu proje, insan kurutma kabininin sicaklik, bagil nem, fan hizi ve isitici guc tuketimi verilerinin bulut ortaminda gercek zamanli izlenmesi, kontrol edilmesi ve oturum bazli kaydedilmesi amaciyla gelistirilmis mikroservis tabanli bir IoT uygulamasidir.

## Sistem Mimarisi

Proje Docker Compose ile birbirine bagli 6 konteynerden olusur ve AWS EC2 (Ubuntu) uzerinde calisir:

* **kabin-simulator (Python):** Kabin ici termodinamik davranisi, isitma-sogutma egrilerini ve bagil nem degisimini 2 saniyelik periyotlarla simule ederek MQTT broker uzerine iletir.
* **kabin-mqtt (Eclipse Mosquitto):** Sensor verileri (`kabin/telemetri`) ile arayuz kontrol komutlarini (`kabin/komut`) tasiyan mesajlasma katmanidir.
* **kabin-ingestor (Python):** MQTT hattindan gelen telemetri verilerini dinler ve yalnizca aktif bir kurutma oturumu acikken PostgreSQL veritabanina yazar.
* **kabin-db (PostgreSQL 16):** Kurutma oturumlarini (`oturumlar`) ve zaman serisi sensor olcumlerini (`telemetri`) kalici olarak saklar.
* **kabin-api (FastAPI):** Veritabani kayitlarini sorgulayan, yeni oturum baslatan/sonlandiran ve kontrol komutlarini MQTT hattina aktaran REST API servisidir.
* **kabin-frontend (React + Nginx):** Kullanici boyuna gore otomatik bolge secimi yapan, canli sicaklik/nem egrilerini cizen ve gecmis kayitlari Turkce Excel uyumlu CSV formatinda disa aktaran web arayuzudur.

## Tasarim Kriterleri ve Guvenlik Parametreleri

* **Bolgesel Hava Akisi:** Kullanici boyuna gore kabin ici 4 isitma/ufleme bolgesinden yalnizca ilgili olanlar aktif edilir (Kisa boy profillerde ust bolge kapali tutularak enerji tasarrufu saglanir).
* **Termal Guvenlik Siniri:** Cilt yanigi riskini onlemek amaciyla hedef sicaklik ust siniri 54 C ile sinirlandirilmis, 55 C ve uzeri durumlar icin acil durdurma (`ESTOP`) kilidi tanimlanmistir.
* **Konfor Araligi:** Hedef sicaklik profilleri (45 C - 50 C) ve hava akis hizlari termal konfor sinirlari dikkate alinarak belirlenmistir.

## Kaynak Tuketimi (AWS EC2)

Konteynerlerin sunucu uzerindeki anlik bellek ve islemci kullanim degerleri:

| Konteyner | Gorev | RAM Kullanimi | CPU |
| :--- | :--- | :--- | :--- |
| `kabin-api` | FastAPI Backend | ~39.1 MiB | %0.17 |
| `kabin-db` | PostgreSQL 16 | ~26.5 MiB | %0.00 |
| `kabin-simulator` | Termodinamik Simulator | ~17.0 MiB | %0.01 |
| `kabin-ingestor` | MQTT Veri Yazici | ~16.5 MiB | %0.01 |
| `kabin-mqtt` | Mosquitto Broker | ~4.0 MiB | %0.05 |
| `kabin-frontend` | React & Nginx | ~3.4 MiB | %0.00 |

## Kurulum ve Calistirma

```bash
git clone [https://github.com/meryemDemir00/kurutma-kabini-bulut-projesi.git](https://github.com/meryemDemir00/kurutma-kabini-bulut-projesi.git)
cd kurutma-kabini-bulut-projesi
docker compose up -d --build
```
