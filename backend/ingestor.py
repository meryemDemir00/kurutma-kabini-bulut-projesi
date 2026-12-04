import json
import os
import psycopg2
import paho.mqtt.client as mqtt

DB_HOST = os.getenv('DB_HOST', 'db')
DB_NAME = os.getenv('DB_NAME', 'kabin_db')
DB_USER = os.getenv('DB_USER', 'kabin')
DB_PASS = os.getenv('DB_PASS', 'kabin123')
MQTT_HOST = os.getenv('MQTT_HOST', 'mqtt')
MQTT_PORT = int(os.getenv('MQTT_PORT', '1883'))

def get_db():
    return psycopg2.connect(host=DB_HOST, dbname=DB_NAME, user=DB_USER, password=DB_PASS)

def on_connect(client, userdata, flags, rc):
    client.subscribe('kabin/telemetri')

def on_message(client, userdata, msg):
    try:
        data = json.loads(msg.payload.decode('utf-8'))
        conn = get_db()
        cur = conn.cursor()
        cur.execute(" SELECT oturum_id FROM oturumlar WHERE durum = AKTIF ORDER BY oturum_id DESC LIMIT 1\)
 row = cur.fetchone()
 if row:
 oturum_id = row[0]
 cur.execute(
 '''
 INSERT INTO telemetri (oturum_id, sicaklik, nem, fan_hizi, isitici_gucu)
 VALUES (%s, %s, %s, %s, %s)
 ''',
 (
 oturum_id,
 data.get('sicaklik', 0),
 data.get('nem', 0),
 data.get('fan_hizi', 0),
 data.get('isitici_gucu', 0),
 )
 )
 conn.commit()
 cur.close()
 conn.close()
 except Exception as e:
 print('Veri isleme hatasi:', e)

client = mqtt.Client()
client.on_connect = on_connect
client.on_message = on_message
client.connect(MQTT_HOST, MQTT_PORT, 60)
client.loop_forever()
