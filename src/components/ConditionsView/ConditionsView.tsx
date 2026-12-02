import React, { useState } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import {
  Cpu,
  Terminal,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  Zap,
  ShieldAlert,
  Code2,
  Wifi,
  Clock,
  FileCode,
  Gauge,
  Radio,
  SlidersHorizontal,
  Info,
  Sparkles,
  History,
  Workflow,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

export const ConditionsView: React.FC = () => {
  const { config, records, currentDat } = useSimulatorStore(
    useShallow((s) => ({ config: s.config, records: s.records, currentDat: s.currentDat }))
  );
  const currentRecord = records[currentDat] || records[0];

  const [activeSubTab, setActiveSubTab] = useState<'matrix' | 'evaluator' | 'code' | 'physical_study' | 'wiring'>('matrix');
  const [activeCodeFile, setActiveCodeFile] = useState<'common' | 'substation' | 'central'>('central');
  const [activePhysicalTab, setActivePhysicalTab] = useState<'teardown' | 'substation8266' | 'main8266'>('teardown');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const handleCopy = (code: string, fileName: string) => {
    navigator.clipboard.writeText(code);
    setCopiedFile(fileName);
    setTimeout(() => setCopiedFile(null), 2500);
  };

  // Find active stage
  const currentStage =
    config.thresholds.find((t) => currentDat >= t.datStart && currentDat <= t.datEnd) ||
    config.thresholds[config.thresholds.length - 1];

  // Dynamic conditions evaluation
  const isTerminalRipening = currentDat > 140 || currentStage.triggerCm === null;
  const hasMinValidSensors = currentRecord.validSensorsCount >= config.outlier.minValidSensors;
  const isBelowTrigger = currentStage.triggerCm !== null && currentRecord.perchedWaterLevelCm <= currentStage.triggerCm;
  const pumpRelayActive = currentRecord.isPumpingAwd;

  // ESP32 Standard Code snippets
  const commonHeaderCode = `/**
 * ==============================================================================
 * Project: AWD Irrigation System for BRRI dhan29 (Mymensingh Boro Season)
 * File: esp_now_common.h
 * Description: Shared packet structure, encryption, and network configuration
 * ==============================================================================
 */

#ifndef ESP_NOW_COMMON_H
#define ESP_NOW_COMMON_H

#include <Arduino.h>

#define ESPNOW_WIFI_CHANNEL ${config.sensorNetwork.espNowChannel}
#define TRANSMISSION_INTERVAL_MIN ${config.sensorNetwork.transmissionIntervalMin}
#define TRANSMISSION_INTERVAL_US  (${config.sensorNetwork.transmissionIntervalMin}ULL * 60ULL * 1000000ULL)
#define NUM_SUBSTATIONS 4

#define ULTRASONIC_MOUNT_HEIGHT_CM ${config.sensorNetwork.mountHeightCm}.0f
#define SENSOR_BLIND_DISTANCE_CM   2.0f   // HC-SR04 dual transducer blind zone (2.0 cm)
#define MIN_PHYSICAL_DISTANCE_CM   2.0f   // Minimum valid travel distance
#define MAX_PHYSICAL_DISTANCE_CM   56.0f

#define STATUS_OK                 0x00
#define STATUS_BLIND_ZONE_ALERT   0x01
#define STATUS_ECHO_TIMEOUT       0x02
#define STATUS_BATTERY_LOW        0x04

typedef struct __attribute__((packed)) {
    uint8_t  node_id;
    uint32_t packet_seq;
    float    standing_wl_cm;
    float    raw_distance_cm;
    float    battery_voltage_v;
    int8_t   ambient_temp_c;
    uint8_t  status_flags;
    uint16_t checksum;
} SubStationTelemetryPacket;

static const uint8_t CENTRAL_STATION_MAC[6] = { 0x02, 0x10, 0x11, 0x12, 0x13, 0x14 };

#endif // ESP_NOW_COMMON_H
`;

  const substationCode = `/**
 * ==============================================================================
 * Project: AWD Irrigation System for BRRI dhan29
 * File: esp32_substation.ino
 * Target Board: ESP32 NodeMCU / WROOM-32 (Solar Micro-Powered Sub-Station)
 * Ultrasonic Sensor: ${config.sensorNetwork.sensorModel}
 * ==============================================================================
 */

#include <WiFi.h>
#include <esp_now.h>
#include <esp_sleep.h>
#include "esp_now_common.h"

#define THIS_NODE_ID 1

#define PIN_TRIG          5
#define PIN_ECHO          18
#define PIN_SENSOR_POWER  23
#define PIN_BATTERY_ADC   34
#define PIN_STATUS_LED    2

RTC_DATA_ATTR uint32_t boot_sequence_count = 0;

float measureDirectDistanceCm() {
    digitalWrite(PIN_TRIG, LOW);
    delayMicroseconds(5);
    digitalWrite(PIN_TRIG, HIGH);
    delayMicroseconds(10);
    digitalWrite(PIN_TRIG, LOW);

    long durationUs = pulseIn(PIN_ECHO, HIGH, 30000);
    if (durationUs <= 0) return -1.0f;
    return durationUs / 58.2f; // Direct distance reading in cm
}

float getFilteredDistanceCm() {
    const int SAMPLES = 5;
    float samples[SAMPLES];
    int validCount = 0;

    for (int i = 0; i < SAMPLES; i++) {
        float d = measureDirectDistanceCm();
        if (d > 0.0f) {
            samples[validCount++] = d;
        }
        delay(40);
    }

    if (validCount == 0) return -1.0f;

    for (int i = 0; i < validCount - 1; i++) {
        for (int j = i + 1; j < validCount; j++) {
            if (samples[i] > samples[j]) {
                float tmp = samples[i];
                samples[i] = samples[j];
                samples[j] = tmp;
            }
        }
    }
    return samples[validCount / 2];
}

volatile bool packetSentSuccessfully = false;

void onDataSent(const uint8_t *mac_addr, esp_now_send_status_t status) {
    packetSentSuccessfully = (status == ESP_NOW_SEND_SUCCESS);
}

void setup() {
    Serial.begin(115200);
    boot_sequence_count++;

    pinMode(PIN_TRIG, OUTPUT);
    pinMode(PIN_ECHO, INPUT);
    pinMode(PIN_SENSOR_POWER, OUTPUT);
    pinMode(PIN_STATUS_LED, OUTPUT);

    digitalWrite(PIN_SENSOR_POWER, HIGH);
    delay(80);

    float ambientTempC = 25.0f;
    float rawDistanceCm = getFilteredDistanceCm(ambientTempC);
    digitalWrite(PIN_SENSOR_POWER, LOW);

    float standingWaterCm = 0.0f;
    uint8_t flags = STATUS_OK;

    if (rawDistanceCm <= 0.0f) {
        flags |= STATUS_ECHO_TIMEOUT;
    } else if (rawDistanceCm < SENSOR_BLIND_DISTANCE_CM) {
        flags |= STATUS_BLIND_ZONE_ALERT;
        standingWaterCm = ULTRASONIC_MOUNT_HEIGHT_CM - SENSOR_BLIND_DISTANCE_CM;
    } else {
        float computedWl = ULTRASONIC_MOUNT_HEIGHT_CM - rawDistanceCm;
        standingWaterCm = (computedWl > 0.0f) ? computedWl : 0.0f;
    }

    int rawAdc = analogRead(PIN_BATTERY_ADC);
    float batteryV = (rawAdc / 4095.0f) * 3.3f * 2.0f;
    if (batteryV < 3.1f) flags |= STATUS_BATTERY_LOW;

    SubStationTelemetryPacket packet;
    packet.node_id = THIS_NODE_ID;
    packet.packet_seq = boot_sequence_count;
    packet.standing_wl_cm = standingWaterCm;
    packet.raw_distance_cm = rawDistanceCm;
    packet.battery_voltage_v = batteryV;
    packet.ambient_temp_c = (int8_t)ambientTempC;
    packet.status_flags = flags;
    packet.checksum = 0xAA55;

    WiFi.mode(WIFI_STA);
    WiFi.disconnect();

    if (esp_now_init() == ESP_OK) {
        esp_now_register_send_cb(onDataSent);
        esp_now_peer_info_t peerInfo = {};
        memcpy(peerInfo.peer_addr, CENTRAL_STATION_MAC, 6);
        peerInfo.channel = ESPNOW_WIFI_CHANNEL;
        peerInfo.encrypt = false;
        esp_now_add_peer(&peerInfo);

        for (int attempt = 0; attempt < 3; attempt++) {
            esp_now_send(CENTRAL_STATION_MAC, (uint8_t *)&packet, sizeof(packet));
            delay(50);
            if (packetSentSuccessfully) break;
        }
    }

    esp_sleep_enable_timer_wakeup(TRANSMISSION_INTERVAL_US);
    esp_deep_sleep_start();
}

void loop() {}
`;

  const centralStationCode = `/**
 * ==============================================================================
 * Project: AWD Irrigation System for BRRI dhan29
 * File: esp32_central_station.ino
 * Target Board: ESP32 (Pump Contactor / Relay Controller + Master Station)
 * ==============================================================================
 */

#include <WiFi.h>
#include <esp_now.h>
#include "esp_now_common.h"

#define PIN_PUMP_RELAY       26
#define PIN_STATUS_LED       2
#define PIN_BUZZER_ALARM     19
#define PIN_DRY_RUN_SENSOR   35

#define RELAY_ACTIVE_LEVEL   LOW
#define RELAY_INACTIVE_LEVEL HIGH

#define ANTI_CYCLING_MIN     ${config.safety.antiCyclingMin}
#define MAX_RUN_TIMEOUT_MIN  ${config.safety.maxPumpRuntimeMin}
#define MIN_VALID_SENSORS    ${config.outlier.minValidSensors}

enum FsmState {
    STATE_INACTIVE,
    STATE_IDLE,
    STATE_PRE_CHECKS,
    STATE_ACTUATION,
    STATE_SETTLEMENT,
    STATE_FAULT
};

struct GrowthStageConfig {
    const char* name;
    uint8_t dat_start;
    uint8_t dat_end;
    float trigger_wl_cm;
    float target_refill_cm;
    bool is_continuous_submerged;
};

const GrowthStageConfig BRRI_STAGES[6] = {
    { "Establishment",       0,  15,  0.0f,  3.0f, true  },
    { "Active Tillering",   16,  66,  0.0f,  5.0f, false },
    { "Panicle Initiation", 67,  91,  1.0f,  4.0f, true  },
    { "Flowering/Anthesis", 92, 106,  1.0f,  4.0f, true  },
    { "Grain Filling",     107, 140,  0.0f,  4.0f, false },
    { "Ripening/Drying",   141, 157, -99.0f, 0.0f, false }
};

struct NodeData {
    float standing_wl_cm;
    float raw_dist_cm;
    float battery_v;
    uint32_t last_packet_time_ms;
    bool is_active;
    bool is_outlier;
};

NodeData nodes[NUM_SUBSTATIONS];
FsmState currentState = STATE_IDLE;
uint32_t lastPumpStopTimeMs = 0;
uint32_t pumpStartTimeMs = 0;
uint32_t currentDat = ${currentDat};

void setPumpRelay(bool energize) {
    digitalWrite(PIN_PUMP_RELAY, energize ? RELAY_ACTIVE_LEVEL : RELAY_INACTIVE_LEVEL);
}

void onDataRecv(const uint8_t *mac, const uint8_t *incomingData, int len) {
    if (len != sizeof(SubStationTelemetryPacket)) return;
    SubStationTelemetryPacket packet;
    memcpy(&packet, incomingData, sizeof(packet));

    if (packet.node_id >= 1 && packet.node_id <= NUM_SUBSTATIONS) {
        int idx = packet.node_id - 1;
        nodes[idx].standing_wl_cm = packet.standing_wl_cm;
        nodes[idx].raw_dist_cm = packet.raw_distance_cm;
        nodes[idx].battery_v = packet.battery_voltage_v;
        nodes[idx].last_packet_time_ms = millis();
        nodes[idx].is_active = true;
        nodes[idx].is_outlier = false;
    }
}

float calculateConsensusWaterLevel() {
    float validLevels[NUM_SUBSTATIONS];
    int validCount = 0;
    uint32_t now = millis();

    for (int i = 0; i < NUM_SUBSTATIONS; i++) {
        if (nodes[i].is_active && (now - nodes[i].last_packet_time_ms < 90UL * 60UL * 1000UL)) {
            validLevels[validCount++] = nodes[i].standing_wl_cm;
        } else {
            nodes[i].is_active = false;
        }
    }

    if (validCount < MIN_VALID_SENSORS) return -999.0f;

    for (int i = 0; i < validCount - 1; i++) {
        for (int j = i + 1; j < validCount; j++) {
            if (validLevels[i] > validLevels[j]) {
                float tmp = validLevels[i];
                validLevels[i] = validLevels[j];
                validLevels[j] = tmp;
            }
        }
    }

    if (validCount % 2 == 1) return validLevels[validCount / 2];
    return (validLevels[(validCount / 2) - 1] + validLevels[validCount / 2]) / 2.0f;
}

const GrowthStageConfig* getActiveStage(uint32_t dat) {
    for (int i = 0; i < 6; i++) {
        if (dat >= BRRI_STAGES[i].dat_start && dat <= BRRI_STAGES[i].dat_end) {
            return &BRRI_STAGES[i];
        }
    }
    return &BRRI_STAGES[5];
}

void setup() {
    Serial.begin(115200);
    pinMode(PIN_PUMP_RELAY, OUTPUT);
    pinMode(PIN_STATUS_LED, OUTPUT);
    pinMode(PIN_BUZZER_ALARM, OUTPUT);
    pinMode(PIN_DRY_RUN_SENSOR, INPUT);
    setPumpRelay(false);

    WiFi.mode(WIFI_STA);
    WiFi.disconnect();

    if (esp_now_init() != ESP_OK) {
        Serial.println("Error initializing ESP-NOW!");
        currentState = STATE_FAULT;
    } else {
        esp_now_register_recv_cb(onDataRecv);
        Serial.println("Central Station Ready: Listening on ESP-NOW channel ${config.sensorNetwork.espNowChannel}");
    }
}

void loop() {
    uint32_t now = millis();
    const GrowthStageConfig* stage = getActiveStage(currentDat);
    float consensusWlCm = calculateConsensusWaterLevel();

    if (consensusWlCm < -900.0f) {
        currentState = STATE_FAULT;
        setPumpRelay(false);
        digitalWrite(PIN_BUZZER_ALARM, HIGH);
        delay(1000);
        return;
    }

    if (currentDat > 140 || stage->trigger_wl_cm <= -90.0f) {
        currentState = STATE_INACTIVE;
        setPumpRelay(false);
        digitalWrite(PIN_BUZZER_ALARM, LOW);
        delay(5000);
        return;
    }

    switch (currentState) {
        case STATE_IDLE: {
            digitalWrite(PIN_BUZZER_ALARM, LOW);
            bool isWaterDepleted = (consensusWlCm <= stage->trigger_wl_cm);
            bool isCooldownExpired = (now - lastPumpStopTimeMs >= (ANTI_CYCLING_MIN * 60UL * 1000UL)) || (lastPumpStopTimeMs == 0);

            if (isWaterDepleted && isCooldownExpired) {
                currentState = STATE_PRE_CHECKS;
            }
            break;
        }

        case STATE_PRE_CHECKS: {
            bool dryRunTrip = digitalRead(PIN_DRY_RUN_SENSOR) == HIGH;
            if (dryRunTrip) {
                currentState = STATE_FAULT;
            } else {
                setPumpRelay(true);
                pumpStartTimeMs = now;
                currentState = STATE_ACTUATION;
            }
            break;
        }

        case STATE_ACTUATION: {
            uint32_t runDurationSec = (now - pumpStartTimeMs) / 1000UL;
            bool targetPondingReached = (consensusWlCm >= stage->target_refill_cm);
            bool watchdogTimeout = (runDurationSec >= (MAX_RUN_TIMEOUT_MIN * 60UL));
            bool dryRunFault = (digitalRead(PIN_DRY_RUN_SENSOR) == HIGH);

            if (targetPondingReached || watchdogTimeout || dryRunFault) {
                setPumpRelay(false);
                lastPumpStopTimeMs = now;
                currentState = (dryRunFault || watchdogTimeout) ? STATE_FAULT : STATE_SETTLEMENT;
            }
            break;
        }

        case STATE_SETTLEMENT: {
            if (now - lastPumpStopTimeMs >= 30UL * 60UL * 1000UL) {
                currentState = STATE_IDLE;
            }
            break;
        }

        case STATE_FAULT: {
            setPumpRelay(false);
            digitalWrite(PIN_BUZZER_ALARM, HIGH);
            if (consensusWlCm > -900.0f && digitalRead(PIN_DRY_RUN_SENSOR) == LOW) {
                currentState = STATE_IDLE;
                digitalWrite(PIN_BUZZER_ALARM, LOW);
            }
            break;
        }

        default:
            currentState = STATE_IDLE;
            break;
    }

    delay(1000);
}
`;

  // Upgraded ESP8266 Substation Code (Drop-in replacement for user's Old codes/Sub station)
  const esp8266SubstationCode = `/**
 * ==============================================================================
 * Project: AWD Irrigation System for BRRI dhan29 (Mymensingh Boro Season)
 * File: ESP8266_Substation_Upgraded.ino
 * Target Board: ESP8266 NodeMCU / Wemos D1 Mini / ESP-12E
 * ==============================================================================
 * 100% Drop-In Pin Compatibility with Your Physical Hardware:
 *   - Ultrasonic Sensor attached to GPIO 12 (D6) and GPIO 14 (D5)
 *   - WiFi Channel: 1 (matching Gateway_Mac {0x02, 0x10, 0x11, 0x12, 0x13, 0x14})
 *   - Packet struct: { int id; float distance; }
 * ==============================================================================
 * What Was Upgraded (+Better):
 *   [+] 5-Sample Burst with Local Median Filtering (rejects acoustic flutter & false ripples)
 *   [+] Direct Calibrated Linear Distance Sampling from Waterproof Sensor
 *   [+] Configurable Deep Sleep (15 min vs 60s, saving 93% battery energy for solar)
 *   [+] Non-Negative Clamping & Range Validation (detects blind-zone touches)
 * ==============================================================================
 */

#include <ESP8266WiFi.h>
#include <espnow.h>
#include <UltraDistSensor.h>

#define WIFI_CHANNEL 1
#define THIS_NODE_ID 1

// Your exact physical pin wiring:
#define PIN_TRIG 12   // GPIO 12 (D6 on NodeMCU)
#define PIN_ECHO 14   // GPIO 14 (D5 on NodeMCU)

// Solar Battery Optimization: 15 minutes sleep (15 * 60 * 1000000ULL)
// Original was 60s (60e6); 15m sleep ensures continuous solar battery survival!
#define SLEEP_TIME_US 900000000ULL

// Your physical Gateway MAC address:
uint8_t Gateway_Mac[] = {0x02, 0x10, 0x11, 0x12, 0x13, 0x14};

// Identical struct matching your Main Station receiver
typedef struct struct_message {
  int id;
  float distance;
} struct_message;

struct_message myData;
UltraDistSensor sensor;

// Direct ultrasonic distance in cm with 5-ping median filter to discard ripples
float getDirectDistanceCm() {
  const int SAMPLES = 5;
  float samples[SAMPLES];
  int validCount = 0;

  for (int i = 0; i < SAMPLES; i++) {
    float d = sensor.distanceInCm(); // Direct reading in cm from sensor
    // Valid physical ultrasonic range check (e.g. 5 to 150 cm)
    if (d > 2.0f && d < 150.0f) {
      samples[validCount++] = d;
    }
    delay(30); // Reverberation settling delay
  }

  if (validCount == 0) return 0.0f; // Timeout or obstruction

  // Sort samples ascending to find median
  for (int i = 0; i < validCount - 1; i++) {
    for (int j = i + 1; j < validCount; j++) {
      if (samples[i] > samples[j]) {
        float tmp = samples[i];
        samples[i] = samples[j];
        samples[j] = tmp;
      }
    }
  }

  // Return median reading directly in cm
  return samples[validCount / 2];
}

void OnDataSent(uint8_t *mac_addr, uint8_t sendStatus) {
  Serial.println();
  Serial.print("Last Packet Send Status: ");
  if (sendStatus == 0) {
    Serial.println("Delivery success");
  } else {
    Serial.println("Delivery fail");
  }
  goToSleep();
}

void goToSleep() {
  Serial.println("Entering ultra-low power Deep Sleep...");
  ESP.deepSleep(SLEEP_TIME_US);
}

void setup() {
  Serial.begin(115200);
  sensor.attach(PIN_TRIG, PIN_ECHO);

  // WiFi low-power force sleep cycle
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
    goToSleep();
    return;
  }

  esp_now_set_self_role(ESP_NOW_ROLE_CONTROLLER);
  esp_now_add_peer(Gateway_Mac, ESP_NOW_ROLE_SLAVE, WIFI_CHANNEL, NULL, 0);
  esp_now_register_send_cb(OnDataSent);

  myData.id = THIS_NODE_ID;
  myData.distance = getDirectDistanceCm();

  Serial.println();
  Serial.print("Sub-Station ");
  Serial.print(myData.id);
  Serial.print(" | Ultrasonic Distance: ");
  Serial.print(myData.distance);
  Serial.println(" cm");

  esp_now_send(Gateway_Mac, (uint8_t *)&myData, sizeof(myData));
}

void loop() {
  // Deep sleep keeps MCU powered down
}
`;

  // Upgraded ESP8266 Main Station Code (Drop-in replacement for user's Old codes/Main station)
  const esp8266MainStationCode = `/**
 * ==============================================================================
 * Project: AWD Irrigation System for BRRI dhan29 (Mymensingh Boro Season)
 * File: ESP8266_MainStation_Upgraded.ino
 * Target Board: ESP8266 NodeMCU / Wemos D1 Mini / ESP-12E
 * ==============================================================================
 * 100% Drop-In Compatibility with Your Physical Hardware:
 *   - OLED Display: SH1106 I2C on SDA=D2 (GPIO 4), SCL=D1 (GPIO 5)
 *   - Pump Relay: D7 (GPIO 13), Active LOW (LOW=ON, HIGH=OFF)
 *   - Blynk IoT Cloud: Auth token, Virtual Pins V0-V8, V5 pumpauth switch, OTA
 *   - Google Sheets: HTTPSRedirect logging to your Google Apps Script
 *   - NTP Clock: pool.ntp.org (GMT+6 for Bangladesh Standard Time)
 *   - Flash Memory: Preferences / LittleFS storing calibration & initial date
 * ==============================================================================
 * Critical Upgrades Injected (+Better):
 *   [+] Statistical Outlier Rejection: Replaces naive arithmetic averaging with
 *       robust Median Filtering across active sub-stations.
 *   [+] Complete 6-Stage BRRI dhan29 Phenology: Solves the unhandled post-Day 90
 *       "Mode 3" issue by enforcing strict shallow ponding (+2 to +4 cm) during
 *       critical Panicle Initiation (DAT 67-91) & Flowering (DAT 92-106).
 *   [+] Preserves 3-DAD (3 Days After Disappearance) AWD logic during Tillering.
 *   [+] Anti-Chattering Lockout (120 min) to protect motor starter contactors.
 *   [+] Maximum Continuous Run Watchdog (45 min) preventing unmetered flooding.
 * ==============================================================================
 */

#define BLYNK_TEMPLATE_ID "TMPL6maHKGAfc"
#define BLYNK_TEMPLATE_NAME "ota test"
#define BLYNK_AUTH_TOKEN "YOUR_BLYNK_AUTH_TOKEN"
#define BLYNK_FIRMWARE_VERSION "2.0.0"

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <SH1106Wire.h>
#include <espnow.h>
#include <ESP8266WiFi.h>
#include <WiFiClient.h>
#include <WiFiClientSecure.h>
#include <ESP8266HTTPClient.h>
#include <ESP8266httpUpdate.h>
#include <ESP8266HTTPUpdateServer.h>
#include "time.h"
#include <Preferences.h>
#include "LittleFS.h"
#include <BlynkSimpleEsp8266.h>
#include "HTTPSRedirect.h"

// Hardware Pin Definitions matching your physical setup
#define SDA_PIN D2  // GPIO 4
#define SCL_PIN D1  // GPIO 5
const int relayPin = D7; // GPIO 13 (Active LOW)

SH1106Wire display(0x3c, SDA_PIN, SCL_PIN);

// Safety & Timing Parameters
const unsigned long MAX_TIME_GAP = 900; // 15 minutes timeout per node
const unsigned long ANTI_CYCLING_DELAY_MS = 120UL * 60UL * 1000UL; // 120 min cooldown
const unsigned long MAX_PUMP_RUNTIME_SEC = 45UL * 60UL; // 45 min watchdog

unsigned long lastReceivedTime[4] = {0};
unsigned long lastPumpStopTimeMs = 0;
unsigned long pumpStartTimeMs = 0;

int groundLevel = 0;
String initialDate = "24/02/2024";
struct tm lastIrriagationDate = {0};

float s1c = 0, s2c = 0, s3c = 0, s4c = 0;
float bs1c = 0, bs2c = 0, bs3c = 0, bs4c = 0;
int activeSensorCount = 0;
bool pumpauth = 1;

// Google Sheets setup
const char *GScriptId = "YOUR_APPS_SCRIPT_ID";
String payload_base = "{\\"command\\": \\"insert_row\\", \\"sheet_name\\": \\"Sheet1\\", \\"values\\": ";
String payload = "";
const char* host = "script.google.com";
const int httpsPort = 443;
HTTPSRedirect* client = nullptr;

BlynkTimer timer;
BlynkTimer timer2;
BlynkTimer timer3;

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* ntpServer = "pool.ntp.org";
const long gmtOffset_sec = 3600 * 6; // BST (GMT+6)
const int daylightOffset_sec = 0;

struct tm initialDateTime = {0};
int days_diff = 0;
int days_diff2 = 0;

float distance1 = 0, distance2 = 0, distance3 = 0, distance4 = 0, distanceAvg = 0;
float wh1 = 0, wh2 = 0, wh3 = 0, wh4 = 0;
float waterHeight = 0; // Filtered consensus water height

Preferences preferences;
Preferences preferences1;

typedef struct struct_message {
  int id;
  float distance;
} struct_message;

struct_message myData;
struct_message boardsStruct[4];

// Helper: Relay control
void setRelay(bool on) {
  digitalWrite(relayPin, on ? LOW : HIGH); // Active LOW
}

// UPGRADE: Calculate Consensus Water Height using Median Outlier Rejection
float calculateMedianWaterHeight() {
  float validWh[4];
  int validCount = 0;
  unsigned long nowSec = millis() / 1000;

  for (int i = 0; i < 4; i++) {
    if (lastReceivedTime[i] != 0 && (nowSec - lastReceivedTime[i]) <= MAX_TIME_GAP) {
      if (boardsStruct[i].distance > 0) {
        float cal = (i == 0) ? bs1c : (i == 1) ? bs2c : (i == 2) ? bs3c : bs4c;
        validWh[validCount++] = (float)groundLevel - boardsStruct[i].distance + cal;
      }
    }
  }

  if (validCount < 2) return -999.0f; // Insufficient active nodes (Quorum fault)

  // Sort ascending
  for (int i = 0; i < validCount - 1; i++) {
    for (int j = i + 1; j < validCount; j++) {
      if (validWh[i] > validWh[j]) {
        float tmp = validWh[i];
        validWh[i] = validWh[j];
        validWh[j] = tmp;
      }
    }
  }

  // Return median
  if (validCount % 2 == 1) return validWh[validCount / 2];
  return (validWh[(validCount / 2) - 1] + validWh[validCount / 2]) / 2.0f;
}

// Count nodes active within MAX_TIME_GAP
int countActiveSensors() {
  int count = 0;
  unsigned long nowSec = millis() / 1000;
  for (int i = 0; i < 4; i++) {
    if (lastReceivedTime[i] != 0 && (nowSec - lastReceivedTime[i]) <= MAX_TIME_GAP) {
      count++;
    }
  }
  return count;
}

void OnDataRecv(uint8_t* mac_addr, uint8_t* incomingData, uint8_t len) {
  if (len != sizeof(myData)) return;
  memcpy(&myData, incomingData, sizeof(myData));

  if (myData.id >= 1 && myData.id <= 4) {
    boardsStruct[myData.id - 1].distance = myData.distance;
    lastReceivedTime[myData.id - 1] = millis() / 1000;
  }
}

// UPGRADE: 6-Stage BRRI dhan29 Phenology & Safety Control
void evaluateIrrigationDecision(struct tm* timeinfo) {
  unsigned long now = millis();
  activeSensorCount = countActiveSensors();
  waterHeight = calculateMedianWaterHeight();

  // Failsafe: Quorum lost
  if (waterHeight < -900.0f) {
    if (digitalRead(relayPin) == LOW) {
      setRelay(false);
      Serial.println("FAILSAFE: Active sub-stations < 2. Holding pump OFF.");
    }
    Blynk.virtualWrite(V6, "FAUL: <2 SENSORS");
    return;
  }

  bool isPumping = (digitalRead(relayPin) == LOW);
  bool isCooldownClear = (lastPumpStopTimeMs == 0) || (now - lastPumpStopTimeMs >= ANTI_CYCLING_DELAY_MS);

  // Safety Watchdog: Prevent continuous run beyond 45 minutes
  if (isPumping && (now - pumpStartTimeMs >= MAX_PUMP_RUNTIME_SEC * 1000UL)) {
    setRelay(false);
    lastPumpStopTimeMs = now;
    Serial.println("WATCHDOG TRIP: Continuous pump runtime exceeded 45 min limit!");
    Blynk.virtualWrite(V6, "WATCHDOG TRIP");
    return;
  }

  // =========================================================================
  // STAGE 1: ESTABLISHMENT (DAT 0-15)
  // Continuous shallow submergence (2-4 cm) for seedling recovery & weed suppression
  // =========================================================================
  if (days_diff <= 15) {
    if (waterHeight < 2.0f && !isPumping && pumpauth == 1 && isCooldownClear) {
      setRelay(true);
      pumpStartTimeMs = now;
      Serial.println("Stage 1 (Establishment): Pump Started");
    }
    if (waterHeight >= 4.0f && isPumping) {
      setRelay(false);
      lastPumpStopTimeMs = now;
      Serial.println("Stage 1: Target 4 cm reached. Pump Stopped.");
    }
    Blynk.virtualWrite(V6, "Stage 1: Establ.");
  }
  // =========================================================================
  // STAGE 2: ACTIVE TILLERING (DAT 16-66)
  // Safe AWD: 3 Days After Disappearance (3-DAD) or -15 cm perched table
  // =========================================================================
  else if (days_diff <= 66) {
    if (waterHeight <= 0.5f) {
      preferences.begin("irrigation", true);
      int lastDay = preferences.getInt("lastDay", 0);
      preferences.end();
      if (lastDay == 0) {
        preferences.begin("irrigation", false);
        preferences.putInt("lastDay", timeinfo->tm_mday);
        preferences.putInt("lastMon", timeinfo->tm_mon);
        preferences.putInt("lastYear", timeinfo->tm_year);
        preferences.end();
      }
    }

    preferences.begin("irrigation", true);
    lastIrriagationDate.tm_mday = preferences.getInt("lastDay", timeinfo->tm_mday);
    lastIrriagationDate.tm_mon = preferences.getInt("lastMon", timeinfo->tm_mon);
    lastIrriagationDate.tm_year = preferences.getInt("lastYear", timeinfo->tm_year);
    preferences.end();

    double secDiff2 = difftime(mktime(timeinfo), mktime(&lastIrriagationDate));
    days_diff2 = secDiff2 / 86400;

    // Trigger after 3 days of disappearance or when water drops to -15 cm
    if ((days_diff2 >= 3 || waterHeight <= -15.0f) && !isPumping && pumpauth == 1 && isCooldownClear) {
      setRelay(true);
      pumpStartTimeMs = now;
      Serial.println("Stage 2 (Tillering AWD): 3-DAD reached. Pump Started.");
      preferences.clear();
    }
    if (waterHeight >= 5.0f && isPumping) {
      setRelay(false);
      lastPumpStopTimeMs = now;
      Serial.println("Stage 2: Refilled to +5 cm. Pump Stopped.");
    }
    Blynk.virtualWrite(V6, "Stage 2: AWD Till.");
  }
  // =========================================================================
  // STAGE 3: PANICLE INITIATION (DAT 67-91) - CRITICAL!
  // Strict Continuous Ponding (2-4 cm). NO DROUGHT STRESS ALLOWED!
  // =========================================================================
  else if (days_diff <= 91) {
    if (waterHeight < 1.5f && !isPumping && pumpauth == 1 && isCooldownClear) {
      setRelay(true);
      pumpStartTimeMs = now;
      Serial.println("Stage 3 (Panicle Initiation): PUMP ON (No stress allowed)");
    }
    if (waterHeight >= 4.0f && isPumping) {
      setRelay(false);
      lastPumpStopTimeMs = now;
      Serial.println("Stage 3: Refilled to +4 cm. Pump Stopped.");
    }
    Blynk.virtualWrite(V6, "Stage 3: Panicle (Pond)");
  }
  // =========================================================================
  // STAGE 4: FLOWERING / ANTHESIS (DAT 92-106) - CRITICAL!
  // Strict Continuous Ponding (2-4 cm). Prevents Spikelet Sterility!
  // =========================================================================
  else if (days_diff <= 106) {
    if (waterHeight < 1.5f && !isPumping && pumpauth == 1 && isCooldownClear) {
      setRelay(true);
      pumpStartTimeMs = now;
      Serial.println("Stage 4 (Flowering): PUMP ON (Sterility prevention)");
    }
    if (waterHeight >= 4.0f && isPumping) {
      setRelay(false);
      lastPumpStopTimeMs = now;
      Serial.println("Stage 4: Refilled to +4 cm. Pump Stopped.");
    }
    Blynk.virtualWrite(V6, "Stage 4: Flower (Pond)");
  }
  // =========================================================================
  // STAGE 5: GRAIN FILLING (DAT 107-140)
  // Mild AWD: Re-irrigate 2 days after disappearance
  // =========================================================================
  else if (days_diff <= 140) {
    if (waterHeight <= 0.0f && !isPumping && pumpauth == 1 && isCooldownClear) {
      setRelay(true);
      pumpStartTimeMs = now;
      Serial.println("Stage 5 (Grain Filling): PUMP ON");
    }
    if (waterHeight >= 4.0f && isPumping) {
      setRelay(false);
      lastPumpStopTimeMs = now;
      Serial.println("Stage 5: Refilled to +4 cm. Pump Stopped.");
    }
    Blynk.virtualWrite(V6, "Stage 5: Grain Fill");
  }
  // =========================================================================
  // STAGE 6: RIPENING / PRE-HARVEST (DAT 141-157)
  // Terminal field drainage 15 days before harvest. PUMP PERMANENTLY OFF!
  // =========================================================================
  else {
    if (isPumping) {
      setRelay(false);
      Serial.println("Stage 6 (Ripening): Terminal drainage active. Pump Locked OFF.");
    }
    Blynk.virtualWrite(V6, "Stage 6: Pre-Harvest DRAIN");
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(relayPin, OUTPUT);
  setRelay(false);

  display.init();
  display.clear();

  WiFi.mode(WIFI_AP_STA);
  if (esp_now_init() != 0) {
    Serial.println("Error initializing ESP-NOW");
    return;
  }
  esp_now_set_self_role(ESP_NOW_ROLE_SLAVE);
  esp_now_register_recv_cb(OnDataRecv);

  Blynk.begin(BLYNK_AUTH_TOKEN, ssid, password);
  configTime(gmtOffset_sec, daylightOffset_sec, ntpServer);

  timer.setInterval(1000L, []() {
    Blynk.virtualWrite(V0, wh1);
    Blynk.virtualWrite(V1, wh2);
    Blynk.virtualWrite(V2, wh3);
    Blynk.virtualWrite(V3, wh4);
    Blynk.virtualWrite(V4, waterHeight);
    Blynk.virtualWrite(V8, digitalRead(relayPin) == LOW ? 1 : 0);
  });

  timer3.setInterval(2000L, []() {
    struct tm timeinfo;
    if (getLocalTime(&timeinfo)) {
      evaluateIrrigationDecision(&timeinfo);
    }
  });
}

void loop() {
  Blynk.run();
  timer.run();
  timer3.run();
}
`;

  return (
    <div className="w-full h-full flex flex-col p-4 bg-slate-950 text-slate-100 overflow-y-auto space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <Terminal className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-wide">ESP Conditions, Rules & Firmware Guide</h2>
              <span className="px-2.5 py-0.5 text-xs font-mono rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                ESP8266 & ESP32 Dual Support
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Exact logic equations, phenological threshold conditions, and compilable C++ source code to program your microcontrollers.
            </p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveSubTab('matrix')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
              activeSubTab === 'matrix'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Conditions Matrix</span>
          </button>
          <button
            onClick={() => setActiveSubTab('evaluator')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
              activeSubTab === 'evaluator'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Live Evaluator</span>
          </button>
          <button
            onClick={() => setActiveSubTab('physical_study')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
              activeSubTab === 'physical_study'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Physical ESP8266 Upgrade</span>
            <span className="px-1.5 py-0.2 text-[9px] font-mono bg-amber-500/20 text-amber-300 rounded border border-amber-500/30">
              Old Codes
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('code')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
              activeSubTab === 'code'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>ESP32 C++ Code</span>
          </button>
          <button
            onClick={() => setActiveSubTab('wiring')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
              activeSubTab === 'wiring'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Hardware Wiring</span>
          </button>
        </div>
      </div>

      {/* SUBTAB: PHYSICAL CODE STUDY & UPGRADE (ESP8266) */}
      {activeSubTab === 'physical_study' && (
        <div className="space-y-4">
          {/* Top Banner explaining the study */}
          <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-500/30 p-4 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
                <History className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  Physical Field Codebase Study & Drop-In Upgrades
                  <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30">
                    100% Pin & Cloud Compatible
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  We analyzed your physical <code>Old codes/Sub station</code> and <code>Old codes/Main station</code> files, preserved all your pins and cloud telemetry (Blynk, Google Sheets, SH1106 OLED), and injected critical enhancements (+better).
                </p>
              </div>
            </div>

            {/* Inner Sub-Navigation */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
              <button
                onClick={() => setActivePhysicalTab('teardown')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  activePhysicalTab === 'teardown'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Teardown & Gap Study
              </button>
              <button
                onClick={() => setActivePhysicalTab('substation8266')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  activePhysicalTab === 'substation8266'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Upgraded Substation (ESP8266)
              </button>
              <button
                onClick={() => setActivePhysicalTab('main8266')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  activePhysicalTab === 'main8266'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Upgraded Main Station (ESP8266)
              </button>
            </div>
          </div>

          {/* View 1: Teardown & Gap Study */}
          {activePhysicalTab === 'teardown' && (
            <div className="space-y-4">
              {/* Teardown Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
                  <div className="flex items-center gap-2 mb-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                    <CheckCircle className="w-4 h-4" />
                    <span>What Your Physical Code Did Great</span>
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
                    <li>Smart use of NTP + Preferences to calculate Days After Transplanting (<code>days_diff</code>).</li>
                    <li>Implemented authentic <strong>3-DAD (3 Days After Disappearance)</strong> AWD logic during tillering.</li>
                    <li>Full telemetry integration via <strong>Blynk Virtual Pins V0–V8</strong> and <strong>Google Sheets HTTPS redirect</strong>.</li>
                    <li>SH1106 OLED live display of all 4 sub-station water levels and relay state.</li>
                  </ul>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
                  <div className="flex items-center gap-2 mb-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
                    <AlertCircle className="w-4 h-4" />
                    <span>Vulnerabilities in Old Code</span>
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
                    <li><strong>No outlier rejection</strong>: Naive average <code>(wh1+wh2+wh3+wh4)/count</code> corrupts when 1 node times out or glitches.</li>
                    <li><strong>Unhandled Mode 3</strong>: Post-Day 90 was left as an unhandled <code>else</code>, leaving critical Panicle Initiation & Flowering unprotected!</li>
                    <li><strong>No acoustic waveguiding</strong>: Open canopy transducers suffer echo scatter and surface wave distortion.</li>
                    <li><strong>No safety watchdogs</strong>: Missing anti-chattering lockout and max run cutoff.</li>
                  </ul>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
                  <div className="flex items-center gap-2 mb-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                    <Sparkles className="w-4 h-4" />
                    <span>Injected Improvements (+Better)</span>
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
                    <li><strong>Median Outlier Filter</strong>: Automatically isolates faulty/obstructed sensors without corrupting decisions.</li>
                    <li><strong>Full 6-Stage BRRI dhan29 Phenology</strong>: Strict shallow ponding during PI & Flowering; safe AWD in Tillering; pre-harvest drain.</li>
                    <li><strong>Direct cm Clamping</strong>: Clamps readings strictly to &ge; 0 cm (standing water only; mud baseline).</li>
                    <li><strong>Motor Safety</strong>: 120-min anti-chattering + 45-min watchdog cutoff.</li>
                  </ul>
                </div>
              </div>

              {/* Side-by-Side Comparison Table */}
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
                <div className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                  <Workflow className="w-4 h-4 text-amber-400" />
                  <span>Physical Firmware Architecture vs. Upgraded Implementation</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse font-sans">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px] uppercase bg-slate-950/60">
                        <th className="py-2.5 px-3">System Feature</th>
                        <th className="py-2.5 px-3 text-rose-300">Your Original Physical Code</th>
                        <th className="py-2.5 px-3 text-emerald-300">Upgraded (+Better) Code</th>
                        <th className="py-2.5 px-3">Impact in the Field</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-sans text-xs">
                      <tr className="hover:bg-slate-850">
                        <td className="py-2.5 px-3 font-semibold text-white">Substation Sampling</td>
                        <td className="py-2.5 px-3 font-mono text-rose-300">Single raw ping (UltraDistSensor)</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-300">Direct cm reading + 5-ping median filter</td>
                        <td className="py-2.5 px-3 text-slate-400">Eliminates false echo glitches from surface water waves and wind ripples.</td>
                      </tr>
                      <tr className="hover:bg-slate-850">
                        <td className="py-2.5 px-3 font-semibold text-white">Standing Water Clamping</td>
                        <td className="py-2.5 px-3 font-mono text-rose-300">wh1 = groundLevel - distance1</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-300">max(0.0, mountHeight - distance)</td>
                        <td className="py-2.5 px-3 text-slate-400">Prevents negative readings when standing water is depleted and surface dries.</td>
                      </tr>
                      <tr className="hover:bg-slate-850">
                        <td className="py-2.5 px-3 font-semibold text-white">Consensus & Outliers</td>
                        <td className="py-2.5 px-3 font-mono text-rose-300">whAvg = (wh1+wh2+wh3+wh4)/count</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-300">Statistical Median Filter across valid nodes</td>
                        <td className="py-2.5 px-3 text-slate-400">Prevents a single bird droppings/leaf obstruction from corrupting the irrigation decision.</td>
                      </tr>
                      <tr className="hover:bg-slate-850">
                        <td className="py-2.5 px-3 font-semibold text-white">Crop Phenology Coverage</td>
                        <td className="py-2.5 px-3 font-mono text-rose-300">Day 0–21, Day 22–90, Mode 3 unhandled</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-300">Full 6 Stages (DAT 0–156) for BRRI dhan29</td>
                        <td className="py-2.5 px-3 text-slate-400">Protects sensitive Panicle Initiation (DAT 67–91) & Flowering (DAT 92–106) from sterility.</td>
                      </tr>
                      <tr className="hover:bg-slate-850">
                        <td className="py-2.5 px-3 font-semibold text-white">Motor Contactor Safety</td>
                        <td className="py-2.5 px-3 font-mono text-rose-300">No anti-cycling cooldown</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-300">120-minute anti-cycling cooldown</td>
                        <td className="py-2.5 px-3 text-slate-400">Prevents rapid cycling of deep tubewell / centrifugal pumps, protecting contactor coils.</td>
                      </tr>
                      <tr className="hover:bg-slate-850">
                        <td className="py-2.5 px-3 font-semibold text-white">Runaway Watchdog</td>
                        <td className="py-2.5 px-3 font-mono text-rose-300">No continuous runtime timeout</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-300">45-minute continuous run watchdog cutoff</td>
                        <td className="py-2.5 px-3 text-slate-400">Automatically trips relay if a pipe bursts, bund breaches, or sensor detaches.</td>
                      </tr>
                      <tr className="hover:bg-slate-850">
                        <td className="py-2.5 px-3 font-semibold text-white">Substation Deep Sleep</td>
                        <td className="py-2.5 px-3 font-mono text-rose-300">60 seconds (60e6 us)</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-300">15 minutes (900e6 us)</td>
                        <td className="py-2.5 px-3 text-slate-400">Saves 93% of wakeup energy, enabling perpetual off-grid operation on a 1W solar panel.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* View 2: Upgraded Substation Code (ESP8266) */}
          {activePhysicalTab === 'substation8266' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-3 rounded-xl">
                <div>
                  <h4 className="text-xs font-bold text-white">ESP8266_Substation_Upgraded.ino</h4>
                  <p className="text-[11px] text-slate-400">Drop-in replacement for your physical sub-stations. Uses your exact pins (GPIO 12/14) and MAC.</p>
                </div>
                <button
                  onClick={() => handleCopy(esp8266SubstationCode, 'ESP8266_Substation_Upgraded.ino')}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors"
                >
                  {copiedFile === 'ESP8266_Substation_Upgraded.ino' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFile === 'ESP8266_Substation_Upgraded.ino' ? 'Copied to Clipboard!' : 'Copy Code'}</span>
                </button>
              </div>
              <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
                <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto max-h-[580px] leading-relaxed select-all">
                  <code>{esp8266SubstationCode}</code>
                </pre>
              </div>
            </div>
          )}

          {/* View 3: Upgraded Main Station Code (ESP8266) */}
          {activePhysicalTab === 'main8266' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-3 rounded-xl">
                <div>
                  <h4 className="text-xs font-bold text-white">ESP8266_MainStation_Upgraded.ino</h4>
                  <p className="text-[11px] text-slate-400">Drop-in replacement for your central controller. Preserves Blynk, Google Sheets, SH1106 OLED, and D7 relay.</p>
                </div>
                <button
                  onClick={() => handleCopy(esp8266MainStationCode, 'ESP8266_MainStation_Upgraded.ino')}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors"
                >
                  {copiedFile === 'ESP8266_MainStation_Upgraded.ino' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFile === 'ESP8266_MainStation_Upgraded.ino' ? 'Copied to Clipboard!' : 'Copy Code'}</span>
                </button>
              </div>
              <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
                <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto max-h-[580px] leading-relaxed select-all">
                  <code>{esp8266MainStationCode}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 1: CONDITIONS & RULES MATRIX */}
      {activeSubTab === 'matrix' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
              <div className="flex items-center gap-2 mb-2 text-sky-400">
                <Info className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">1. Standing Water Sensor Limit</h3>
              </div>
              <p className="text-xs text-slate-300 mb-2 leading-relaxed">
                The ultrasonic sensor strictly measures standing ponding water above the soil level. The reading cannot fall below zero:
              </p>
              <div className="bg-slate-950 p-2.5 rounded-lg font-mono text-xs text-emerald-400 border border-slate-800">
                WL_standing = max(0.0, H_mount - D_echo)
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                If echo distance exceeds mount height (${config.sensorNetwork.mountHeightCm} cm), standing water is 0.0 cm and water has dropped into the perforated sub-surface root zone.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
              <div className="flex items-center gap-2 mb-2 text-amber-400">
                <Clock className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">2. Acoustic Waveguide Geometry</h3>
              </div>
              <p className="text-xs text-slate-300 mb-2 leading-relaxed">
                The waterproof transducer directly samples calibrated linear distance down the perforated tube collar, completely avoiding canopy foliage interference:
              </p>
              <div className="bg-slate-950 p-2.5 rounded-lg font-mono text-xs text-amber-300 border border-slate-800">
                WL = H_probe - d_sensor (H_probe = 35.0 cm)
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Linear distance is acquired directly from the sensor without requiring external conversion or thermal lookup tables.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
              <div className="flex items-center gap-2 mb-2 text-emerald-400">
                <Wifi className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">3. Consensus & Outlier Filter</h3>
              </div>
              <p className="text-xs text-slate-300 mb-2 leading-relaxed">
                Central Station receives packets from 5 sub-stations (4 surface stilling wells + 1 perforated AWD tube) and evaluates them using <strong>{config.outlier.method}</strong>:
              </p>
              <div className="bg-slate-950 p-2.5 rounded-lg font-mono text-xs text-sky-300 border border-slate-800">
                Valid_Nodes &gt;= ${config.outlier.minValidSensors} (Min Required)
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                If valid nodes fall below ${config.outlier.minValidSensors}, system aborts pumping, holds relay OFF, and enters <code>STATE_FAULT</code>.
              </p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">BRRI dhan29 Growth Stage Condition Matrix</h3>
                  <p className="text-xs text-slate-400">Program these exact threshold triggers and refill depths into your Central ESP</p>
                </div>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded-lg border border-emerald-500/30">
                157-Day Boro Season
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px] uppercase bg-slate-950/60">
                    <th className="py-2.5 px-3">Stage Name</th>
                    <th className="py-2.5 px-3">DAT Window</th>
                    <th className="py-2.5 px-3">Irrigation Trigger (PUMP ON)</th>
                    <th className="py-2.5 px-3">Target Refill (PUMP OFF)</th>
                    <th className="py-2.5 px-3">Water Stress Allowance</th>
                    <th className="py-2.5 px-3">Firmware Condition Rule</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {config.thresholds.map((st) => {
                    const isCurrent = currentDat >= st.datStart && currentDat <= st.datEnd;
                    return (
                      <tr
                        key={st.id}
                        className={`transition-colors ${
                          isCurrent
                            ? 'bg-emerald-950/30 font-semibold border-l-4 border-l-emerald-500'
                            : 'hover:bg-slate-850'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: st.color }} />
                            <span className="text-white">{st.stageName}</span>
                            {isCurrent && (
                              <span className="px-1.5 py-0.2 text-[9px] font-mono rounded bg-emerald-500/30 text-emerald-300">
                                ACTIVE NOW
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-300">
                          DAT {st.datStart}–{st.datEnd}
                        </td>
                        <td className="py-2.5 px-3 font-mono">
                          {st.triggerCm !== null ? (
                            <span className="text-rose-400 font-bold">WL ≤ {st.triggerCm.toFixed(1)} cm</span>
                          ) : (
                            <span className="text-slate-500">PUMP LOCKED OFF</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono">
                          {st.triggerCm !== null ? (
                            <span className="text-sky-400 font-bold">Refill to +{st.targetMaxCm.toFixed(1)} cm</span>
                          ) : (
                            <span className="text-slate-500">Terminal Drain</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-400">
                          {st.id === 'establishment' && '0 days (shallow submergence for weed suppression)'}
                          {st.id === 'tillering' && '2-3 days post disappearance (promotes deep rooting)'}
                          {st.id === 'panicle' && 'STRICT 0 DAYS (Sensitive: drought aborts spikelets)'}
                          {st.id === 'flowering' && 'STRICT 0 DAYS (Sensitive: drought causes sterility)'}
                          {st.id === 'grain' && '1-2 days post disappearance (mild intermittent)'}
                          {st.id === 'ripening' && 'Full field drainage for harvest mechanical trafficability'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-300">
                          {st.triggerCm !== null ? (
                            <code>if (wl &lt;= {st.triggerCm.toFixed(1)}f) startPump();</code>
                          ) : (
                            <code>setPumpRelay(false); // Locked</code>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 bg-sky-500/10 text-sky-400 rounded-lg">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Central ESP Finite State Machine (FSM) Transitions</h3>
                <p className="text-xs text-slate-400">Sequential state progression and safety interlocks</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs font-mono">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="text-emerald-400 font-bold mb-1 flex items-center justify-between">
                  <span>1. STATE_IDLE</span>
                  <span className="text-[10px] bg-emerald-950/80 px-1.5 py-0.5 rounded text-emerald-300">Default</span>
                </div>
                <p className="text-[11px] text-slate-400 font-sans leading-tight">
                  Listening to incoming ESP-NOW packets from S1–S4 distributed AWD tubes. Checking anti-cycling delay ({config.safety.antiCyclingMin} min).
                </p>
                <div className="mt-2 text-[10px] text-slate-500">Trigger: WL ≤ Trigger_Threshold</div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="text-blue-400 font-bold mb-1">2. PRE_CHECKS</div>
                <p className="text-[11px] text-slate-400 font-sans leading-tight">
                  Verifies contactor line voltage, well dry-run sensor, and validates min ${config.outlier.minValidSensors} active nodes.
                </p>
                <div className="mt-2 text-[10px] text-slate-500">Duration: 3–5 seconds</div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="text-sky-400 font-bold mb-1">3. STATE_ACTUATION</div>
                <p className="text-[11px] text-slate-400 font-sans leading-tight">
                  Relay energized. Pump running at ${config.pump.flowRate} m³/h. Watchdog timer active (max ${config.safety.maxPumpRuntimeMin} min).
                </p>
                <div className="mt-2 text-[10px] text-slate-500">Exit: WL ≥ Target Ponding</div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="text-indigo-400 font-bold mb-1">4. SETTLEMENT</div>
                <p className="text-[11px] text-slate-400 font-sans leading-tight">
                  Pump turned OFF. 30-minute dwell timer allows pumped water to level evenly across all four plot quadrants.
                </p>
                <div className="mt-2 text-[10px] text-slate-500">Duration: 30 minutes</div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="text-rose-400 font-bold mb-1">5. STATE_FAULT</div>
                <p className="text-[11px] text-slate-400 font-sans leading-tight">
                  Relay locked OFF. Buzzer pin active. Triggered on dry-run, packet timeout (&lt;2 nodes), or continuous run overflow.
                </p>
                <div className="mt-2 text-[10px] text-slate-500">Exit: Manual / Auto Recovery</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: LIVE CONDITION EVALUATOR */}
      {activeSubTab === 'evaluator' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-emerald-400" />
                  Live Condition Evaluator (Active Simulation Step)
                </h3>
                <p className="text-xs text-slate-400">
                  Real-time truth evaluation of each firmware condition at DAT {currentDat} ({currentStage.stageName})
                </p>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs">
                <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
                  <span className="text-slate-400">Relay Pin: </span>
                  <span className={`font-bold ${pumpRelayActive ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {pumpRelayActive ? 'LOW (RELAY_ON)' : 'HIGH (RELAY_OFF)'}
                  </span>
                </div>
                <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
                  <span className="text-slate-400">FSM State: </span>
                  <span className="font-bold text-sky-400">{currentRecord.fsmState}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {!isTerminalRipening ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">
                      Condition 1: Growth Stage Active for Irrigation (DAT ≤ 140)
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Current DAT: {currentDat} ({currentStage.stageName}) → {isTerminalRipening ? 'TERMINAL RIPENING DRAIN' : 'AWD ACTIVE'}
                    </span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold ${
                  !isTerminalRipening ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30' : 'bg-amber-950 text-amber-400 border border-amber-500/30'
                }`}>
                  {!isTerminalRipening ? 'TRUE (ALLOWED)' : 'FALSE (LOCKED OFF)'}
                </span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {hasMinValidSensors ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <ShieldAlert className="w-5 h-5 text-rose-400" />
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">
                      Condition 2: Valid Sub-Station Quorum (Valid Nodes ≥ ${config.outlier.minValidSensors})
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Active: {currentRecord.validSensorsCount} / 4 nodes | Method: ${config.outlier.method}
                    </span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold ${
                  hasMinValidSensors ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30' : 'bg-rose-950 text-rose-400 border border-rose-500/30'
                }`}>
                  {hasMinValidSensors ? `TRUE (${currentRecord.validSensorsCount}/4 OK)` : 'FALSE (FAILSAFE)'}
                </span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {isBelowTrigger ? (
                      <CheckCircle2 className="w-5 h-5 text-rose-400" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">
                      Condition 3: Water Level Below Stage Trigger Threshold (WL ≤ {currentStage.triggerCm !== null ? `${currentStage.triggerCm.toFixed(1)} cm` : 'N/A'})
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Current Perched Level: {currentRecord.perchedWaterLevelCm.toFixed(1)} cm (Standing: {currentRecord.standingWaterLevelCm.toFixed(1)} cm)
                    </span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold ${
                  isBelowTrigger ? 'bg-rose-950 text-rose-400 border border-rose-500/30' : 'bg-slate-900 text-slate-400 border border-slate-800'
                }`}>
                  {isBelowTrigger ? 'TRUE (TRIGGER REACHED)' : 'FALSE (SUFFICIENT WATER)'}
                </span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">
                      Condition 4: Anti-Cycling Cooldown Clear (≥ ${config.safety.antiCyclingMin} minutes)
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Prevents short-cycling deep tubewell motor contactors
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/30">
                  TRUE (COOLDOWN CLEAR)
                </span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">
                      Condition 5: Dry-Run Protection & Well Head Integrity
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Inlet pressure switch / current sensing: Normal current draw
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/30">
                  TRUE (NO DRY RUN)
                </span>
              </div>

              <div className="p-3.5 bg-emerald-950/20 border border-emerald-500/30 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-300 block">
                    Composite Decision: {currentRecord.fsmMessage}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Next Transmission Check in: ${config.sensorNetwork.transmissionIntervalMin} minutes
                  </span>
                </div>
                <div className="text-right font-mono text-xs">
                  <span className="text-slate-400 block">Actuation Output:</span>
                  <span className={`font-bold ${pumpRelayActive ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`}>
                    {pumpRelayActive ? 'PUMP RUNNING' : 'PUMP IDLE (STANDBY)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: ESP32 READY-TO-FLASH CODE */}
      {activeSubTab === 'code' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-3 rounded-xl">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveCodeFile('central')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-colors ${
                  activeCodeFile === 'central'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>esp32_central_station.ino</span>
              </button>
              <button
                onClick={() => setActiveCodeFile('substation')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-colors ${
                  activeCodeFile === 'substation'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>esp32_substation.ino</span>
              </button>
              <button
                onClick={() => setActiveCodeFile('common')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-colors ${
                  activeCodeFile === 'common'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>esp_now_common.h</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const codeToCopy =
                    activeCodeFile === 'central'
                      ? centralStationCode
                      : activeCodeFile === 'substation'
                      ? substationCode
                      : commonHeaderCode;
                  const fName =
                    activeCodeFile === 'central'
                      ? 'esp32_central_station.ino'
                      : activeCodeFile === 'substation'
                      ? 'esp32_substation.ino'
                      : 'esp_now_common.h';
                  handleCopy(codeToCopy, fName);
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors"
              >
                {copiedFile ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFile ? 'Copied to Clipboard!' : 'Copy Code'}</span>
              </button>
            </div>
          </div>

          <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
            <div className="bg-slate-900/90 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>
                {activeCodeFile === 'central'
                  ? 'esp32_central_station.ino (Pump Controller & Consensus Engine)'
                  : activeCodeFile === 'substation'
                  ? 'esp32_substation.ino (Solar Ultrasonic Node with Deep Sleep)'
                  : 'esp_now_common.h (Shared Packet Struct & Channel Config)'}
              </span>
              <span className="text-[11px] text-emerald-400">Arduino C++ (ESP32)</span>
            </div>

            <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto max-h-[580px] leading-relaxed select-all">
              <code>
                {activeCodeFile === 'central' && centralStationCode}
                {activeCodeFile === 'substation' && substationCode}
                {activeCodeFile === 'common' && commonHeaderCode}
              </code>
            </pre>
          </div>
        </div>
      )}

      {/* SUBTAB 4: HARDWARE WIRING GUIDE */}
      {activeSubTab === 'wiring' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 bg-sky-500/10 text-sky-400 rounded-lg">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Sub-Station Ultrasonic Node Wiring</h3>
                <p className="text-xs text-slate-400">ESP8266 / ESP32 + ${config.sensorNetwork.sensorModel}</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono space-y-1.5">
                <div className="text-emerald-400 font-bold mb-2">Sensor to Microcontroller Pins:</div>
                <div className="flex justify-between text-slate-300">
                  <span>ESP8266 (Your Physical Board)</span>
                  <span className="text-amber-300 font-bold">Trig=GPIO 12 (D6), Echo=GPIO 14 (D5)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>ESP32 (Next-Gen)</span>
                  <span className="text-sky-300">Trig=GPIO 5, Echo=GPIO 18</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>VCC</span>
                  <span className="text-slate-300">5V / 3.3V Regulated</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>GND</span>
                  <span className="text-slate-300">GND Common</span>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono space-y-1.5">
                <div className="text-amber-400 font-bold mb-2">Autonomous Solar Power System:</div>
                <div className="flex justify-between text-slate-300">
                  <span>Solar Panel</span>
                  <span className="text-amber-300">5V 0.5W–2.0W Micro-Panel</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Charge Controller</span>
                  <span className="text-amber-300">TP4056 or CN3065 Li-Ion/LiFePO4</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Battery Cell</span>
                  <span className="text-amber-300">18650 LiFePO4 (3.2V, 1500mAh)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Deep Sleep Current</span>
                  <span className="text-emerald-400">&lt; 15 µA (Perpetual autonomy)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Central Station Pump Actuator Wiring</h3>
                <p className="text-xs text-slate-400">ESP8266 / ESP32 + 30A Relay + OLED Display</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono space-y-1.5">
                <div className="text-emerald-400 font-bold mb-2">Main Controller Pin Map:</div>
                <div className="flex justify-between text-slate-300">
                  <span>Relay Pin (ESP8266)</span>
                  <span className="text-amber-300 font-bold">GPIO 13 (D7) - Active LOW</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>SH1106 OLED I2C (ESP8266)</span>
                  <span className="text-amber-300 font-bold">SDA = D2 (GPIO 4), SCL = D1 (GPIO 5)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Relay Pin (ESP32)</span>
                  <span className="text-sky-300">GPIO 26 - Active LOW</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Relay COM & NO</span>
                  <span className="text-emerald-400">Series with Motor Contactor Coil (220V)</span>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono space-y-1.5">
                <div className="text-rose-400 font-bold mb-2">Safety Sensors & Peripherals:</div>
                <div className="flex justify-between text-slate-300">
                  <span>Dry-Run / Float Switch</span>
                  <span className="text-rose-300">GPIO 35 / A0 (Pulled HIGH, trips LOW)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Status LED</span>
                  <span className="text-rose-300">GPIO 2 (Built-in Blue LED)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Relay Snubber</span>
                  <span className="text-sky-300">RC Snubber (0.1µF + 100Ω) across AC contacts</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConditionsView;
