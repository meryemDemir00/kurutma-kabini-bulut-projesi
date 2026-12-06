import json
import os
import time

import paho.mqtt.client as mqtt
import psycopg2

DB_HOST = os.getenv("DB_HOST", "postgres")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("POSTGRES_DB", "kabin_db")
DB_USER = os.getenv("POSTGRES_USER", "kabin")
DB_PASS = os.getenv("POSTGRES_PASSWORD", "kabin123")
MQTT_HOST = os.getenv("MQTT_HOST", "mosquitto")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))


def store_reading(data):
    conn = psycopg2.connect(
        host=DB_HOST,
        port=DB_PORT,
        dbname=DB_NAME,
        user=DB_USER,
        password=DB_PASS,
    )
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT oturum_id FROM oturumlar "
                    "WHERE durum = 'AKTIF' ORDER BY oturum_id DESC LIMIT 1"
                )
                row = cur.fetchone()
                if row is None:
                    return False

                cur.execute(
                    "INSERT INTO telemetri "
                    "(oturum_id, sicaklik, bagil_nem, fan_hizi, guc_tuketimi) "
                    "VALUES (%s, %s, %s, %s, %s)",
                    (
                        row[0],
                        float(data["sicaklik"]),
                        float(data["bagil_nem"]),
                        int(data["fan_hizi"]),
                        float(data["guc_tuketimi"]),
                    ),
                )
        return True
    finally:
        conn.close()


def on_connect(client, userdata, flags, rc):
    if rc == 0:
        client.subscribe("kabin/telemetri", qos=1)


def on_message(client, userdata, msg):
    try:
        data = json.loads(msg.payload.decode("utf-8"))
        store_reading(data)
    except (ValueError, KeyError, TypeError, psycopg2.Error) as exc:
        print(f"Telemetri kaydedilemedi: {exc}", flush=True)


def main():
    client = mqtt.Client(client_id="kabin-ingestor")
    client.on_connect = on_connect
    client.on_message = on_message
    while True:
        try:
            client.connect(MQTT_HOST, MQTT_PORT, 60)
            client.loop_forever()
        except OSError as exc:
            print(f"MQTT bağlantısı bekleniyor: {exc}", flush=True)
            time.sleep(3)


if __name__ == "__main__":
    main()
