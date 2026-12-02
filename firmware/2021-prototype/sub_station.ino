#include <ESP8266WiFi.h>
#include <espnow.h>
#include <UltraDistSensor.h>

#define WIFI_CHANNEL 1

uint8_t Gateway_Mac[] = {0x02, 0x10, 0x11, 0x12, 0x13, 0x14};

typedef struct struct_message {
  int id;
  float distance;
} struct_message;

struct_message myData;

UltraDistSensor sensor;


void setup() {
  Serial.begin(115200);
  sensor.attach(12, 14);

  WiFi.persistent(false);
  WiFi.mode(WIFI_OFF);
  WiFi.forceSleepBegin();
  delay(1);

  WiFi.forceSleepWake();
  delay(1);

  WiFi.mode(WIFI_STA);
  WiFi.disconnect();

  if (esp_now_init() != 0) {
    Serial.println("*** ESP_Now init failed. Going to sleep");
    delay(100);
  }

  esp_now_set_self_role(ESP_NOW_ROLE_CONTROLLER);
  esp_now_add_peer(Gateway_Mac, ESP_NOW_ROLE_SLAVE, WIFI_CHANNEL, NULL, 0);

  esp_now_register_send_cb(OnDataSent);

  myData.id = 1;
  myData.distance = sensor.distanceInCm();
  Serial.println(" ");
  Serial.print("Distance: ");
  Serial.print(myData.distance);
  Serial.print(" cm");
  esp_now_send(Gateway_Mac, (uint8_t *)&myData, sizeof(myData));

}

void loop() {

}

void OnDataSent(uint8_t *mac_addr, uint8_t sendStatus) {
   Serial.println(" ");
  Serial.print("Last Packet Send Status: ");
  if (sendStatus == 0) {
    Serial.print("Delivery success");
  } else {
    Serial.print("Delivery fail");
  }
  goToSleep();
}

void goToSleep() {
  ESP.deepSleep(60e6);
}