#define BLYNK_TEMPLATE_ID "TMPL6maHKGAfc"
#define BLYNK_TEMPLATE_NAME "ota test"
#define BLYNK_AUTH_TOKEN "YOUR_BLYNK_AUTH_TOKEN"  // redacted: set your own token

#define BLYNK_FIRMWARE_VERSION            "1.9.4"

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
//#include <ctime>

// Define a constant for the maximum allowed time gap in seconds (5 minutes = 300 seconds)
const unsigned long MAX_TIME_GAP = 300;

// Define an array to store the last received timestamps for each sensor
unsigned long lastReceivedTime[4] = {0}; // Initialize all elements to 0

int groundLevel=0;
int m1low = 3;
int m1high = 5;
int m2t =5;
String initialDate="24/02/2024";  //please use exactly dd/mm/yyyy as date format
String binitialDate;
struct tm lastIrriagationDate = {0};

//wh1 = groundLevel - distance1 + bs1c
float s1c, s2c, s3c, s4c;
float bs1c, bs2c, bs3c, bs4c;

int activeSensorCount = 0;
String overTheAirURL = "";
bool pumpauth=1;

#define SDA_PIN D2
#define SCL_PIN D1

SH1106Wire display(0x3c, SDA_PIN, SCL_PIN);

#define BLYNK_PRINT Serial

// Enter Google Script Deployment ID:
const char *GScriptId = "YOUR_APPS_SCRIPT_ID";  // redacted

// Enter command (insert_row or append_row) and your Google Sheets sheet name (default is Sheet1):
String payload_base =  "{\"command\": \"insert_row\", \"sheet_name\": \"Sheet1\", \"values\": ";
String payload = "";

// Google Sheets setup (do not edit)
const char* host = "script.google.com";
const int httpsPort = 443;
const char* fingerprint = "";
String url = String("/macros/s/") + GScriptId + "/exec";
HTTPSRedirect* client = nullptr;

// Declare variables that will be published to Google Sheets
float value0 = 0;
float value1 = 0;
float value2 = 0;
float value3 = 0;
float value4 = 0;
bool value5 = 0;
bool value6 = 0;
float value7 = 0;
float value8 = 0;
float value9 = 0;
float value10 = 0;
float value11 = 0;
String value12 = initialDate;
float value13 = 0;
float value14 = 0;
float value15 = 0;
float value16 = 0;
float value17 = 0;
float value18 = 0;
float value19 = 0;
float value20 = 0;


BlynkTimer timer;
BlynkTimer timer2;
BlynkTimer timer3;

const char* ssid = "YOUR_WIFI_SSID";  // redacted // Name of the Wi-Fi box
const char* password = "YOUR_WIFI_PASSWORD";  // redacted // MDP of the Wi-Fi box

const char* ntpServer = "pool.ntp.org";
const long  gmtOffset_sec = 3600 * 6;
const int   daylightOffset_sec = 3600 * 0;

struct tm initialDateTime = {0};

double seconds_diff;

int days_diff;
int days_diff2;



// Relay pin

const int relayPin = D7;

// Ground level constant



float distance1, distance2, distance3, distance4, distanceAvg;

float wh1, wh2, wh3, wh4;
float waterHeight =0;


Preferences preferences;
Preferences preferences1;
// Structure example to receive data
// Must match the sender structure
typedef struct struct_message {
int id;
float distance;
} struct_message;

// Create a struct_message called myData

struct_message myData;

// Create a structure to hold the readings from each board



struct_message board1;
struct_message board2;
struct_message board3;
struct_message board4;

// Create an array with all the structures

struct_message boardsStruct[4] = {board1, board2, board3, board4};

// Define day and month names arrays



const char* dayNames[] = {"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"};
const char* monthNames[] = {"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"};

void myTimer() 

{
 Blynk.virtualWrite(V0, wh1);
 Blynk.virtualWrite(V1, wh2); 
 Blynk.virtualWrite(V2, wh3); 
 Blynk.virtualWrite(V3, wh4); 
 Blynk.virtualWrite(V4, waterHeight);
 Blynk.virtualWrite(V8, value6);
 Blynk.virtualWrite(V7, "Dis1: " + String(distance1) + " Dis2: " + String(distance2) + " Dis3: " + String(distance3) + " Dis4: " + String(distance4) + " DisAVG: " + String(distanceAvg));
 Blynk.virtualWrite(V7, "s1c: " + String(s1c) + " s2c: " + String(s2c) + " s3c: " + String(s3c) + " s4c: " + String(s4c));
 Blynk.virtualWrite(V7, "groundLevel: " + String(groundLevel));
  Blynk.virtualWrite(V7, "initialDate: " + String(initialDate));
 Blynk.virtualWrite(V7, "days_diff: " + String(days_diff));
//  Blynk.virtualWrite(V7, "days_diff2: " + String(days_diff2));

// float s1c, s2c, s3c, s4c;
// float bs1c, bs2c, bs3c, bs4c;
 bs1c = s1c;
 bs2c = s2c;
 bs3c = s3c;
 bs4c = s4c;
 binitialDate = initialDate;
}
void myTimer2() 
{
  value0 = wh1;
  value1 = wh2;
  value2 = wh3;
  value3 = wh4;
  value4 = waterHeight;
  value5 = pumpauth;
  value7 = distance1;
  value8 = distance2;
  value9 = distance3;
  value10 = distance4;

  value11 = distanceAvg;
  value12 = initialDate;
  value13 = days_diff;
  value14 = activeSensorCount;
  value16 = groundLevel;
  value17 = s1c;
  value18 = s2c;
  value19 = s3c;
  value20 = s4c;

   

  static bool flag = false;
  if (!flag){
    client = new HTTPSRedirect(httpsPort);
    client->setInsecure();
    flag = true;
    client->setPrintResponseBody(true);
    client->setContentTypeHeader("application/json");
  }
  if (client != nullptr){
    if (!client->connected()){
      client->connect(host, httpsPort);
    }
  }
  else{
    Serial.println("Error creating client object!");
  }
  
  // Create json object string to send to Google Sheets
payload = payload_base + "\"" + \
  value12 + "," + value13 + "," + value15 + "," + value14 + "," + value5 + "," + \
  value6 + "," + value4 + "," + value0 + "," + value1 + "," + value2 +  "," + \
  value3 + "," + value11 + "," + value7 + "," + value8 + "," + value9 + "," + \
  value10 + "," + value16 + "," + value17 + "," + value18 + "," + value19 + \
  "," + value20 + "\"}";

  
  // Publish data to Google Sheets
  Serial.println("Publishing data...");
  Serial.println(payload);
  if(client->POST(url, host, payload)){ 
    // do stuff here if publish was successful
  }
  else{
    // do stuff here if publish was not successful
    Serial.println("Error while connecting");
  }
}

void myTimer3()
{ 
struct tm timeinfo;
if (!getLocalTime(&timeinfo)) {
Serial.println("Failed to obtain time");
}

//start
Serial.print("\t");
// Print time in the desired format
Serial.print("Day: ");
Serial.print(dayNames[timeinfo.tm_wday]);
Serial.print(", Month: ");
Serial.print(monthNames[timeinfo.tm_mon]);
Serial.print(" ");
Serial.print(timeinfo.tm_mday);
Serial.print(" ");
Serial.print(timeinfo.tm_year + 1900);
Serial.print(" ");
Serial.print(timeinfo.tm_hour);
Serial.print(":");
if (timeinfo.tm_min < 10) Serial.print("0"); // Leading zero for minutes < 10
Serial.print(timeinfo.tm_min);
Serial.print(":");
if (timeinfo.tm_sec < 10) Serial.print("0"); // Leading zero for seconds < 10
Serial.println(timeinfo.tm_sec);
seconds_diff = difftime(mktime(&timeinfo), mktime(&initialDateTime));
Serial.print("Seconds since Given date in the current timezone");
Serial.print("\t");
Serial.print(seconds_diff);
days_diff = seconds_diff / 86400;
Serial.print("\t");
Serial.print("Number of days");
Serial.print("\t");
Serial.print(days_diff);
Serial.print("\t");
//delay(1000);
// Calculate average distance from all sub-station sensors
distance1 = boardsStruct[0].distance;
distance2 = boardsStruct[1].distance;
distance3 = boardsStruct[2].distance;
distance4 = boardsStruct[3].distance;

// Assuming groundLevel, s1c, s2c, s3c, s4c are defined elsewhere in your code

if (distance1 == 0) {
    wh1 = 0;
} else {
    wh1 = groundLevel - distance1 + bs1c;
}

if (distance2 == 0) {
    wh2 = 0;
} else {
    wh2 = groundLevel - distance2 + bs2c;
}

if (distance3 == 0) {
    wh3 = 0;
} else {
    wh3 = groundLevel - distance3 + bs3c;
}

if (distance4 == 0) {
    wh4 = 0;
} else {
    wh4 = groundLevel - distance4 + bs4c;
}


activeSensorCount = countActiveSensors();
Serial.print("Active Sensors: ");
Serial.println(activeSensorCount);
if (activeSensorCount !=0 ) {
  distanceAvg = (distance1 + distance2 + distance3 + distance4) / activeSensorCount;
// Calculate water height
waterHeight = (wh1+wh2+wh3+wh4)/activeSensorCount;
}
else {
  distanceAvg =100;
  waterHeight=100;
}

// Print water height


Serial.print("Water height: ");
Serial.print(waterHeight);
Serial.println(" cm");

if (days_diff >= 0 && days_diff <= 21)
  {
    if(waterHeight < m1low && digitalRead(relayPin) == HIGH && pumpauth == 1)
    {
      digitalWrite(relayPin, LOW);
      Serial.println("Pump started");
    }
    
    if(waterHeight < m1low && digitalRead(relayPin) == LOW && pumpauth == 0)
    {
      digitalWrite(relayPin, HIGH);
      Serial.println("Pump stopped because of pumpauth");
    }

    if(waterHeight > m1high && digitalRead(relayPin) == LOW)
    {
      digitalWrite(relayPin, HIGH);
      Serial.println("Pump stopped");
    }
    
    value15 = 1;
    Blynk.virtualWrite(V6, "mode 1");
  }
  else if (days_diff > 21 && days_diff <= 90)
  {
    if(waterHeight > m2t && digitalRead(relayPin) == LOW)
    {
      digitalWrite(relayPin, HIGH);
      Serial.println("Pump stopped");
    }
    
    
    if(waterHeight <= .5)
    {
      preferences.begin("irrigation", true);
      int lastIrriagationDay = preferences.getInt("lastIrriagationDay",0);
      preferences.end();
      if(lastIrriagationDay == 0)  // means no data is stored 
      {
        preferences.begin("irrigation", false);
        preferences.putInt("lastIrriagationYear", timeinfo.tm_year);
        preferences.putInt("lastIrriagationMon", timeinfo.tm_mon);
        preferences.putInt("lastIrriagationDay", timeinfo.tm_mday);
        preferences.putInt("lastIrriagationHr", timeinfo.tm_hour);
        preferences.putInt("lastIrriagationMin", timeinfo.tm_min);
        preferences.putInt("lastIrriagationSec", timeinfo.tm_sec);
        preferences.end();
        Blynk.virtualWrite(V6, "pref current date");
      }
    }
      
      if(waterHeight <m2t)
      {
        preferences.begin("irrigation", true);
        lastIrriagationDate.tm_year = preferences.getInt("lastIrriagationYear",0);
        lastIrriagationDate.tm_mon = preferences.getInt("lastIrriagationMon",0);
        lastIrriagationDate.tm_mday = preferences.getInt("lastIrriagationDay",0);
        lastIrriagationDate.tm_hour = preferences.getInt("lastIrriagationHr",0);
        lastIrriagationDate.tm_min = preferences.getInt("lastIrriagationMin",0);
        lastIrriagationDate.tm_sec = preferences.getInt("lastIrriagationSec",0);
        preferences.end();
        
        double seconds_diff2 = difftime(mktime(&timeinfo),mktime(&lastIrriagationDate));
        days_diff2 = seconds_diff2/86400;
        Blynk.virtualWrite(V7, "days_diff2: " + String(days_diff2));
        
        if(days_diff2 >= 3 && digitalRead(relayPin) == HIGH && pumpauth == 1)
        {
          digitalWrite(relayPin, LOW);
          Serial.println("Pump started");
          preferences.clear();
        }
        if(days_diff2 >= 3 && digitalRead(relayPin) == LOW && pumpauth == 0)
        {
          digitalWrite(relayPin, HIGH);
          Serial.println("Pump stopped because of pumpauth");
          //preferences.clear();
        }
      }
      value15= 2;
      Blynk.virtualWrite(V6, "mode 2");
    }
    
  else
  {
    Serial.print("The unconditional case");
    Blynk.virtualWrite(V6, "mode 3");
    value15 =3;
  }
  

  if (digitalRead(relayPin) == HIGH){
     value6 = 0;
  }
  else {
     value6 = 1;
  }
  displayValues();
  getlastirrigationdate();
  }


void setup() {
    Serial.begin(115200);
  
    // Set relay pin as output
  pinMode(relayPin, OUTPUT);

  // Initialize relay to OFF
  digitalWrite(relayPin, HIGH);

  display.init();
  display.clear();

WiFi.mode(WIFI_AP_STA);
// Init ESP-NOW

if (esp_now_init() != 0) {
Serial.println("Error initializing ESP-NOW");
return;
}
// Once ESPNow is successfully Init, we will register for recv CB to
// get recv packer info
esp_now_set_self_role(ESP_NOW_ROLE_SLAVE);
esp_now_register_recv_cb(OnDataRecv);
//preferences.begin("irrigation", false);
//preferences1.begin("values", false);
loadPreferences1();
Blynk.begin(BLYNK_AUTH_TOKEN, ssid, password);
Blynk.syncAll();
timer.setInterval(1000L, myTimer);
timer2.setInterval(60000L,myTimer2);
timer3.setInterval(1000L,myTimer3);

// We configure the NTP server

configTime(gmtOffset_sec, daylightOffset_sec, ntpServer);


GetDateTime(initialDate);
// Use HTTPSRedirect class to create a new TLS connection
  client = new HTTPSRedirect(httpsPort);
  client->setInsecure();
  client->setPrintResponseBody(true);
  client->setContentTypeHeader("application/json");
  
  Serial.print("Connecting to ");
  Serial.println(host);

  // Try to connect for a maximum of 5 times
  bool flag = false;
  for (int i=0; i<5; i++){ 
    int retval = client->connect(host, httpsPort);
    if (retval == 1){
       flag = true;
       Serial.println("Connected");
       break;
    }
    else
      Serial.println("Connection failed. Retrying...");
  }
  if (!flag){
    Serial.print("Could not connect to server: ");
    Serial.println(host);
    return;
  }
  delete client;    // delete HTTPSRedirect object
  client = nullptr; // delete HTTPSRedirect object
}

void loop() {

//preferences1.end();
Blynk.run();
timer.run(); 
timer2.run();
timer3.run();
}

void displayValues() {
  display.clear();
  // Print water heights
  display.setFont(ArialMT_Plain_10);
  display.drawString(0, 0, "wh1:" + String(wh1));
  display.drawString(0, 10, "wh2:" + String(wh2));
  display.drawString(0, 20, "wh3:" + String(wh3));
  display.drawString(0, 30, "wh4:" + String(wh4));

  // Print averages and other parameters
  display.drawString(0, 40, "DisAvg: " + String(distanceAvg));
  display.drawString(0, 50, "whAvg: " + String(waterHeight));
  // Add more display statements for other parameters
  display.drawString(70, 0, "Day:" + String(days_diff));
  display.drawString(70, 10, "Sensor:" + String(activeSensorCount));
  display.drawString(70, 20, "Pumpauth:" + String(pumpauth));
  display.drawString(70, 30, "Pump:" + String(value6));
  display.drawString(70, 50, "FW:" + String( BLYNK_FIRMWARE_VERSION));
  // Display the content
  display.display();
}

BLYNK_WRITE(InternalPinOTA) {
 Serial.println("OTA Started"); 
 Blynk.virtualWrite(V6, "ota started");
  overTheAirURL = param.asString();
 Serial.print("overTheAirURL = ");  
 Serial.println(overTheAirURL);  
 otadisplay();
  WiFiClient my_wifi_client;
  HTTPClient http;
  http.begin(my_wifi_client, overTheAirURL);


t_httpUpdate_return ret = ESPhttpUpdate.update(my_wifi_client, overTheAirURL);
switch(ret) {
    case HTTP_UPDATE_FAILED:
        Serial.println("[update] Update failed.");
        otafaileddisplay();
        break;
    case HTTP_UPDATE_NO_UPDATES:
        Serial.println("[update] Update no Update.");
        otafaileddisplay();
        break;
    case HTTP_UPDATE_OK:
        Serial.println("[update] Update ok."); // may not be called since we reboot the ESP
        break;
}
}

// callback function that will be executed when data is received

void OnDataRecv(uint8_t* mac_addr, uint8_t* incomingData, uint8_t len) {


char macStr[18];
Serial.print("Packet received from: ");
snprintf(macStr, sizeof(macStr), "%02x:%02x:%02x:%02x:%02x:%02x",
       mac_addr[0], mac_addr[1], mac_addr[2], mac_addr[3], mac_addr[4], mac_addr[5]);


Serial.println(macStr);
memcpy(&myData, incomingData, sizeof(myData));

Serial.printf("Board ID %u: %u bytes\n", myData.id, len);

// Update the structures with the new incoming data

boardsStruct[myData.id - 1].distance = myData.distance;

Serial.printf("distance value: %f \n", boardsStruct[myData.id - 1].distance);

Serial.println();
 // Extract sensor ID from incoming data
    uint8_t sensorID = incomingData[0]; // Assuming the first byte contains the sensor ID

    // Update the timestamp for the corresponding sensor
    lastReceivedTime[sensorID - 1] = millis() / 1000; // Store current time in seconds
}

void GetDateTime(String initialDate) {

String strs[3];
int StringCount = 0;
while (initialDate.length() > 0) {
int index = initialDate.indexOf('/');
if (index == -1) // No slash found
{
  strs[StringCount++] = initialDate;
  break;
}
else {
  strs[StringCount++] = initialDate.substring(0, index);
  initialDate = initialDate.substring(index + 1);
}


}


initialDateTime.tm_hour = 0; initialDateTime.tm_min = 0; initialDateTime.tm_sec = 0;
initialDateTime.tm_year = (strs[2].toInt() - 1900); initialDateTime.tm_mon = (strs[1].toInt() - 1); initialDateTime.tm_mday = strs[0].toInt();

}

// This function will be called every time button Widget
// in Blynk app writes values to the Virtual Pin V3
BLYNK_WRITE(V5) {
 int pinValue = param.asInt(); // Assigning incoming value from pin V3 to a variable
 if (pinValue == 1) {
    pumpauth=1;
  } else {
    pumpauth=0;
 }
}

// Function to check if a sensor has sent data within the allowed time gap and has a non-zero timestamp
bool isSensorActive(int sensorID) {
    unsigned long currentTime = millis() / 1000; // Current time in seconds
    unsigned long lastReceived = lastReceivedTime[sensorID - 1]; // Last received time for the sensor

    // Check if the time difference is within the allowed limit and the timestamp is non-zero
    return (lastReceived != 0 && (currentTime - lastReceived) <= MAX_TIME_GAP);
}

// Function to count active sensors
int countActiveSensors() {
    int activeCount = 0;
    for (int i = 0; i < 4; ++i) {
        if (isSensorActive(i + 1)) {
            activeCount++;
        }
    }
    return activeCount;
}

void otadisplay() {
  display.clear();
  // Print water heights
  display.setFont(ArialMT_Plain_10);
  display.drawString(0, 0, "OTA Started from:" + String(overTheAirURL));
  display.drawString(0, 10, String(overTheAirURL));
  display.display();
}
void otafaileddisplay(){
  display.clear();
  // Print water heights
  display.setFont(ArialMT_Plain_10);
  display.drawString(0, 0, "OTA failed");
  display.display();
}

BLYNK_WRITE_DEFAULT() {
  String command = param.asStr();
  if (command.startsWith("s1c")) {
    s1c = command.substring(4).toFloat();
    Blynk.virtualWrite(V6, "s1c is changed");
  } else if (command.startsWith("s2c")) {
    s2c = command.substring(4).toFloat();
    Blynk.virtualWrite(V6, "s2c is changed");
  } else if (command.startsWith("s3c")) {
    s3c = command.substring(4).toFloat();
    Blynk.virtualWrite(V6, "s3c is changed");
  } else if (command.startsWith("s4c")) {
    s4c = command.substring(4).toFloat();
    Blynk.virtualWrite(V6, "s4c is changed");
  } else if (command.startsWith("gl")) {
    groundLevel = command.substring(3).toInt();
    Blynk.virtualWrite(V6, "groundLevel is changed");
  } else if (command.equals("reboot")) {
    Blynk.virtualWrite(V6, "Restarting ESP8266...");
    delay(1000);
    ESP.restart();
    } else if (command.startsWith("idate")) {
    String newDate = command.substring(6);
    if (isValidDateFormat(newDate)) {
      initialDate = newDate;
      GetDateTime(initialDate);
      savePreferences1();
      Blynk.virtualWrite(V6, "initialDate is changed");
    } else {
      Blynk.virtualWrite(V6, "Invalid date format. Please use dd/mm/yyyy.");
    }
  }
  else if (command.startsWith("lidate")) {
    String newDate2 = command.substring(7);
    if (isValidDateFormat(newDate2)) {
        int liday = newDate2.substring(0, 2).toInt();
        int limonth = newDate2.substring(3, 5).toInt();
        int liyear = newDate2.substring(6).toInt();

Serial.print("Last irrigation day: ");
Serial.println(liday);
Serial.print("Last irrigation month: ");
Serial.println(limonth);
Serial.print("Last irrigation year: ");
Serial.println(liyear);
          preferences.begin("irrigation", false);
          preferences.putInt("lastIrriagationDay", liday);
          preferences.putInt("lastIrriagationMon", limonth);
          preferences.putInt("lastIrriagationYear", liyear);
          preferences.end();
      Blynk.virtualWrite(V6, "last irrigation Date is changed");
    } else {
      Blynk.virtualWrite(V6, "Invalid date format. Please use dd/mm/yyyy.");
    }
  }
    savePreferences1();
}

void savePreferences1() {
  preferences1.begin("settings", false); // Open preferences with settings namespace
  preferences1.putString("initialDate", initialDate);
  preferences1.putFloat("s1c", s1c);
  preferences1.putFloat("s2c", s2c);
  preferences1.putFloat("s3c", s3c);
  preferences1.putFloat("s4c", s4c);
  preferences1.putFloat("distanceAvg", distanceAvg);
  preferences1.putInt("groundLevel", groundLevel);
  preferences1.end(); // Close the preferences
  Blynk.virtualWrite(V6, "savepref1");
}

void loadPreferences1() {
  preferences1.begin("settings", true); // Open preferences with settings namespace, read-only
  initialDate = preferences1.getString("initialDate", initialDate);
  s1c = preferences1.getFloat("s1c", 0);
  s2c = preferences1.getFloat("s2c", 0);
  s3c = preferences1.getFloat("s3c", 0);
  s4c = preferences1.getFloat("s4c", 0);
  distanceAvg = preferences1.getFloat("distanceAvg", 0);
  groundLevel = preferences1.getInt("groundLevel", 0);
  preferences1.end(); // Close the preferences
  Blynk.virtualWrite(V6, "savepref1");
}


bool isValidDateFormat(String date) {
  if (date.length() != 10) {
    return false;
  }
  if (date[2] != '/' || date[5] != '/') {
    return false;
  }
  for (int i = 0; i < 10; i++) {
    if (i != 2 && i != 5 && !isdigit(date[i])) {
      return false;
    }
  }
  return true;
}

void getlastirrigationdate()
{
preferences.begin("irrigation", true);
lastIrriagationDate.tm_year = preferences.getInt("lastIrriagationYear",0); // Years since 1900
lastIrriagationDate.tm_mon = preferences.getInt("lastIrriagationMon",0); // Months since January
lastIrriagationDate.tm_mday = preferences.getInt("lastIrriagationDay",0);
lastIrriagationDate.tm_hour = preferences.getInt("lastIrriagationHr",0);
lastIrriagationDate.tm_min = preferences.getInt("lastIrriagationMin",0);
lastIrriagationDate.tm_sec = preferences.getInt("lastIrriagationSec",0);

char date_str[20]; // Assuming 20 characters are sufficient

// Set the values for lastIrriagationDate as you have done

// Convert the date to a string
strftime(date_str, sizeof(date_str), "%d/%m/%Y", &lastIrriagationDate);

// Print the formatted date string

Serial.print("Last irrigation date: ");
Serial.println(date_str);
}