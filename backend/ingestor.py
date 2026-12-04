import json
import os
import time
import psycopg2
import paho.mqtt.client as mqtt

DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("POSTGRES_DB")
DB_USER = os.getenv("POSTGRES_USER")
DB_PASS = os.getenv("POSTGRES_PASSWORD")
MQTT_HOST = os.getenv("MQTT_HOST", "127.0.0.1")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
MQTT_TOPIC = "kabin/telemetri"

def get_db_connection():
    return psycopg2.connect(
        host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER, password=DB_PASS
    )

def ensure_active_session(cur):
    cur.execute("SELECT oturum_id FROM oturumlar WHERE durum = 'AKTIF' ORDER BY oturum_id DESC LIMIT 1;")
    row = cur.fetchone()
    if row:
        return row[0]
    cur.execute(
        "INSERT INTO oturumlar (urun_adi, hedef_sicaklik, hedef_nem, durum) VALUES (%s, %s, %s, 'AKTIF') RETURNING oturum_id;",
        return None
    return cur.fetchone()[0]

def on_connect(client, userdata, flags, rc, properties=None):
    print(f"MQTT baglantisi kuruldu (kod: {rc}), dinlenen konu: {MQTT_TOPIC}", flush=True)
    client.subscribe(MQTT_TOPIC)

def on_message(client, userdata, msg):
    try:
        payload = json.loads(msg.payload.decode("utf-8"))
        sicaklik = float(payload["sicaklik"])
        bagil_nem = float(payload["bagil_nem"])
        guc_tuketimi = float(payload.get("guc_tuketimi", 0.0))
        fan_durumu = bool(payload.get("fan_durumu", True))

        conn = get_db_connection()
        with conn:
            with conn.cursor() as cur:
                oturum_id = payload.get("oturum_id") or ensure_active_session(cur)
                cur.execute(
                    """
                    INSERT INTO telemetri (oturum_id, sicaklik, bagil_nem, guc_tuketimi, fan_durumu)
                    VALUES (%s, %s, %s, %s, %s);
                    """,
                    (oturum_id, sicaklik, bagil_nem, guc_tuketimi, fan_durumu)
                )
        conn.close()
        print(f"Kaydedildi -> Oturum: {oturum_id} | Sicaklik: {sicaklik}C | Nem: %{bagil_nem} | Guc: {guc_tuketimi}W", flush=True)
    except Exception as e:
        print(f"Veri isleme hatasi: {e}", flush=True)

if __name__ == "__main__":
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.on_connect = on_connect
    client.on_message = on_message
    while True:
        try:
            client.connect(MQTT_HOST, MQTT_PORT, 60)
            client.loop_forever()
        except Exception as err:
            print(f"Baglanti bekleniyor: {err}", flush=True)
            time.sleep(3)
