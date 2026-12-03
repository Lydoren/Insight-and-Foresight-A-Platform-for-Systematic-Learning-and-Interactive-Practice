#include <Arduino.h>

const uint32_t periodMs = 20;
const uint32_t slotCount = 120;
uint32_t epochMs;
uint32_t nextSlot;

void setup() {
  Serial.begin(115200);
  Serial.println("timestamp_ms,adc_code");
  epochMs = static_cast<uint32_t>(millis());
  nextSlot = 0;
}

void loop() {
  if (nextSlot >= slotCount) return;

  // 无符号减法保留计时器回卷前后经过的毫秒数。
  const uint32_t elapsedMs = static_cast<uint32_t>(millis()) - epochMs;
  const uint32_t slot = elapsedMs / periodMs;
  if (slot >= slotCount) {
    nextSlot = slotCount;
    return;
  }
  if (slot < nextSlot) return;

  // 暂停后直接处理当前槽，CSV 保留实际采样时刻。
  nextSlot = slot + 1;
  const int adcCode = analogRead(A0);
  Serial.print(elapsedMs);
  Serial.print(',');
  Serial.println(adcCode);
}
