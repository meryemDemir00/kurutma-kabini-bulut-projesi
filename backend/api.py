import json
import os
import socket

import paho.mqtt.publish as publish
import psycopg2
from fastapi import Body, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from psycopg2.extras import RealDictCursor

app = FastAPI(title="Kurutma Kabini API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "CORS_ALLOW_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(","),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

DB_HOST = os.getenv("DB_HOST", "postgres")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("POSTGRES_DB", "kabin_db")
DB_USER = os.getenv("POSTGRES_USER", "kabin")
DB_PASS = os.getenv("POSTGRES_PASSWORD", "kabin123")
MQTT_HOST = os.getenv("MQTT_HOST", "mosquitto")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))


def get_conn():
    return psycopg2.connect(
        host=DB_HOST,
        port=DB_PORT,
        dbname=DB_NAME,
        user=DB_USER,
        password=DB_PASS,
        cursor_factory=RealDictCursor,
    )


def mqtt_is_healthy():
    try:
        with socket.create_connection((MQTT_HOST, MQTT_PORT), timeout=1):
            return True
    except OSError:
        return False


class KomutModel(BaseModel):
    komut: str = Field(
        pattern="^(RESET|HEDEF_SICAKLIK|FAN_GUCU|KURUTMA_BASLAT|KURUTMA_DURDUR|ESTOP)$"
    )
    deger: float | None = None


class YeniOturumModel(BaseModel):
    urun_adi: str = Field(min_length=1, max_length=120)
    hedef_sicaklik: float = Field(ge=35, le=54)
    hedef_nem: float = Field(ge=0, le=100)


class OturumBitisModel(BaseModel):
    ucret_tl: float = Field(default=0, ge=0, le=10000)


class OdemeModel(BaseModel):
    yontem: str = Field(pattern="^(Kart|Nakit)$")


@app.get("/api/durum")
def sistem_durumu():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT * FROM oturumlar WHERE durum = 'AKTIF' "
                "ORDER BY oturum_id DESC LIMIT 1"
            )
            oturum = cur.fetchone()
            cur.execute(
                "SELECT * FROM telemetri ORDER BY kayit_id DESC LIMIT 30"
            )
            kayitlar = cur.fetchall()
            cur.execute(
                """
                SELECT o.oturum_id, o.urun_adi, o.baslangic_zamani,
                       o.bitis_zamani, o.hedef_sicaklik, o.durum,
                       o.ucret_tl,
                       COALESCE(ROUND(AVG(t.sicaklik), 1), o.hedef_sicaklik) AS ort_sicaklik,
                       COALESCE(ROUND(AVG(t.bagil_nem), 1), 0) AS ort_nem,
                       COALESCE(ROUND(AVG(t.guc_tuketimi), 1), 0) AS ort_guc,
                       COUNT(t.kayit_id) AS ornek_sayisi
                FROM oturumlar o
                LEFT JOIN telemetri t ON o.oturum_id = t.oturum_id
                GROUP BY o.oturum_id
                ORDER BY o.oturum_id DESC
                LIMIT 10
                """
            )
            oturum_gecmisi = cur.fetchall()
        return {
            "servisler": {
                "postgresql": "AKTIF",
                "mqtt": "AKTIF" if mqtt_is_healthy() else "KAPALI",
            },
            "aktif_oturum": oturum,
            "son_telemetri": kayitlar[0] if kayitlar else None,
            "gecmis": list(reversed(kayitlar)),
            "oturum_gecmisi": oturum_gecmisi,
        }
    finally:
        conn.close()


@app.post("/api/oturum")
def oturum_baslat(veri: YeniOturumModel):
    conn = get_conn()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE oturumlar SET durum = 'TAMAMLANDI', "
                    "bitis_zamani = CURRENT_TIMESTAMP WHERE durum = 'AKTIF'"
                )
                cur.execute(
                    "INSERT INTO oturumlar "
                    "(urun_adi, hedef_sicaklik, hedef_nem, durum) "
                    "VALUES (%s, %s, %s, 'AKTIF') RETURNING *",
                    (veri.urun_adi, veri.hedef_sicaklik, veri.hedef_nem),
                )
                yeni = cur.fetchone()
        return {"mesaj": "Yeni oturum baslatildi", "oturum": yeni}
    finally:
        conn.close()


@app.post("/api/oturum/bitir")
def oturum_bitir(veri: OturumBitisModel = Body(default=OturumBitisModel())):
    conn = get_conn()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE oturumlar SET durum = 'TAMAMLANDI', "
                    "bitis_zamani = CURRENT_TIMESTAMP, ucret_tl = %s "
                    "WHERE durum = 'AKTIF' RETURNING oturum_id",
                    (veri.ucret_tl,),
                )
                oturum = cur.fetchone()
        if not oturum:
            raise HTTPException(status_code=404, detail="Aktif oturum bulunamadi")
        return {"mesaj": "Aktif oturum tamamlandi", "oturum_id": oturum["oturum_id"]}
    finally:
        conn.close()


@app.post("/api/oturum/{oturum_id}/odeme")
def oturum_odemeyi_tamamla(oturum_id: int, veri: OdemeModel):
    conn = get_conn()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    "ALTER TABLE oturumlar ADD COLUMN IF NOT EXISTS "
                    "odeme_durumu TEXT NOT NULL DEFAULT 'BEKLEMEDE'"
                )
                cur.execute(
                    "ALTER TABLE oturumlar ADD COLUMN IF NOT EXISTS "
                    "odeme_yontemi TEXT"
                )
                cur.execute(
                    "UPDATE oturumlar SET odeme_durumu = 'TAMAMLANDI', "
                    "odeme_yontemi = %s WHERE oturum_id = %s "
                    "AND durum = 'TAMAMLANDI' AND ucret_tl > 0 "
                    "AND odeme_durumu = 'BEKLEMEDE' RETURNING oturum_id, ucret_tl",
                    (veri.yontem, oturum_id),
                )
                odeme = cur.fetchone()
        if not odeme:
            raise HTTPException(
                status_code=409,
                detail="Oturum bulunamadi, ucret yok veya odeme daha once tamamlandi",
            )
        return {
            "mesaj": "Odeme uygulama kaydina islendi",
            "oturum_id": odeme["oturum_id"],
            "ucret_tl": odeme["ucret_tl"],
            "odeme_durumu": "TAMAMLANDI",
            "odeme_yontemi": veri.yontem,
        }
    finally:
        conn.close()


@app.post("/api/komut")
def komut_gonder(veri: KomutModel):
    try:
        mesaj = json.dumps({"komut": veri.komut, "deger": veri.deger})
        publish.single(
            "kabin/komut", payload=mesaj, hostname=MQTT_HOST, port=MQTT_PORT
        )
        return {"durum": "GONDERILDI", "iletilen": json.loads(mesaj)}
    except OSError as exc:
        raise HTTPException(
            status_code=503, detail="MQTT broker'a komut iletilemedi"
        ) from exc
