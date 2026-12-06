import json
import os
import time

import paho.mqtt.client as mqtt

MQTT_HOST = os.getenv("MQTT_HOST", "mosquitto")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
SAMPLE_PERIOD = 2

state = {
    "temperature": 24.0,
    "humidity": 58.0,
    "target_temperature": 48.0,
    "fan_speed": 60,
    "running": False,
    "estop": False,
}


def on_connect(client, userdata, flags, rc):
    if rc == 0:
        client.subscribe("kabin/komut", qos=1)


def on_message(client, userdata, msg):
    try:
        command = json.loads(msg.payload.decode("utf-8"))
        name = command.get("komut")
        value = command.get("deger")

        if name == "RESET":
            state["estop"] = False
            state["running"] = False
        elif name == "HEDEF_SICAKLIK" and value is not None:
            state["target_temperature"] = min(54.0, max(35.0, float(value)))
        elif name == "FAN_GUCU" and value is not None:
            state["fan_speed"] = min(100, max(20, int(value)))
        elif name == "KURUTMA_BASLAT" and not state["estop"]:
            state["running"] = True
        elif name == "KURUTMA_DURDUR":
            state["running"] = False
        elif name == "ESTOP":
            state["estop"] = True
            state["running"] = False
    except (ValueError, TypeError, json.JSONDecodeError) as exc:
        print(f"Komut işlenemedi: {exc}", flush=True)


def main():
    client = mqtt.Client(client_id="kabin-simulator")
    client.on_connect = on_connect
    client.on_message = on_message

    while True:
        try:
            client.connect(MQTT_HOST, MQTT_PORT, 60)
            break
        except OSError as exc:
            print(f"MQTT bağlantısı bekleniyor: {exc}", flush=True)
            time.sleep(3)

    client.loop_start()
    try:
        while True:
            if state["running"] and not state["estop"]:
                delta = state["target_temperature"] - state["temperature"]
                state["temperature"] += max(-0.12, min(0.35, delta * 0.08))
                state["humidity"] = max(18.0, state["humidity"] - 0.12)
                heater_power = 650.0 if delta > 0.4 else 0.0
            else:
                state["temperature"] = max(22.0, state["temperature"] - 0.08)
                state["humidity"] = min(58.0, state["humidity"] + 0.05)
                heater_power = 0.0

            if state["temperature"] >= 55.0:
                state["estop"] = True
                state["running"] = False
                heater_power = 0.0

            payload = {
                "sicaklik": round(state["temperature"], 2),
                "bagil_nem": round(state["humidity"], 2),
                "fan_hizi": state["fan_speed"] if state["running"] else 0,
                "guc_tuketimi": heater_power + (18.0 if state["running"] else 0.0),
                "estop": state["estop"],
            }
            client.publish("kabin/telemetri", json.dumps(payload), qos=1)
            time.sleep(SAMPLE_PERIOD)
    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()
