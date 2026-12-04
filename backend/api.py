import json
import os
import psycopg2
from psycopg2.extras import RealDictCursor
import paho.mqtt.publish as publish
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="CloudDry-IoT API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("POSTGRES_DB")
DB_USER = os.getenv("POSTGRES_USER")
DB_PASS = os.getenv("POSTGRES_PASSWORD")
MQTT_HOST = os.getenv("MQTT_HOST", "127.0.0.1")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))

def get_conn():
    return psycopg2.connect(
        host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER, password=DB_PASS,
        cursor_factory=RealDictCursor
    )

class KomutModel(BaseModel):
    komut: str
    deger: float | None = None

class YeniOturumModel(BaseModel):
    urun_adi: str
    hedef_sicaklik: float
    hedef_nem: float

@app.get("/api/durum")
def sistem_durumu():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM oturumlar WHERE durum = 'AKTIF' ORDER BY oturum_id DESC LIMIT 1;")
            oturum = cur.fetchone()
            cur.execute("SELECT * FROM telemetri ORDER BY kayit_id DESC LIMIT 30;")
            kayitlar = cur.fetchall()
            cur.execute("""
                SELECT o.oturum_id, o.urun_adi, o.baslangic_zamani, o.bitis_zamani, o.hedef_sicaklik, o.durum,
                       COALESCE(ROUND(AVG(t.sicaklik), 1), o.hedef_sicaklik) AS ort_sicaklik,
                       COALESCE(ROUND(MIN(t.bagil_nem), 1), 0) AS son_nem,
                       COALESCE(ROUND(AVG(t.guc_tuketimi), 1), 0) AS ort_guc,
                       COUNT(t.kayit_id) AS ornek_sayisi
                FROM oturumlar o
                LEFT JOIN telemetri t ON o.oturum_id = t.oturum_id
                GROUP BY o.oturum_id
                ORDER BY o.oturum_id DESC
                LIMIT 10;
            """)
            oturum_gecmisi = cur.fetchall()
        return {
            "servisler": {"postgresql": "AKTIF", "mqtt": "AKTIF"},
            "aktif_oturum": oturum,
            "son_telemetri": kayitlar[0] if kayitlar else None,
            "gecmis": list(reversed(kayitlar)),
            "oturum_gecmisi": oturum_gecmisi
        }
    finally:
        conn.close()

@app.post("/api/oturum")
def oturum_baslat(veri: YeniOturumModel):
    conn = get_conn()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute("UPDATE oturumlar SET durum = 'TAMAMLANDI', bitis_zamani = CURRENT_TIMESTAMP WHERE durum = 'AKTIF';")
                cur.execute(
                    "INSERT INTO oturumlar (urun_adi, hedef_sicaklik, hedef_nem, durum) VALUES (%s, %s, %s, 'AKTIF') RETURNING *;",
                    (veri.urun_adi, veri.hedef_sicaklik, veri.hedef_nem)
                )
                yeni = cur.fetchone()
        return {"mesaj": "Yeni oturum baslatildi", "oturum": yeni}
    finally:
        conn.close()

@app.post("/api/oturum/bitir")
def oturum_bitir():
    conn = get_conn()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute("UPDATE oturumlar SET durum = 'TAMAMLANDI', bitis_zamani = CURRENT_TIMESTAMP WHERE durum = 'AKTIF';")
        return {"mesaj": "Aktif oturum tamamlandi"}
    finally:
        conn.close()

@app.post("/api/komut")
def komut_gonder(veri: KomutModel):
    try:
        mesaj = json.dumps({"komut": veri.komut, "deger": veri.deger})
        publish.single("kabin/komut", payload=mesaj, hostname=MQTT_HOST, port=MQTT_PORT)
        return {"durum": "GONDERILDI", "iletilen": json.loads(mesaj)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
