package com.medisense.controller;

import com.medisense.dto.SensorDataRequest;
import com.medisense.entity.SensorLogs;
import com.medisense.service.SensorLogsService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/sensors")
@CrossOrigin
public class SensorLogsController {

    private final SensorLogsService sensorLogsService;

    // Constructor thủ công
    public SensorLogsController(SensorLogsService sensorLogsService) {
        this.sensorLogsService = sensorLogsService;
    }

    // ==================================================
    // DTO RESPONSE
    // ==================================================
    public record SensorResponse(
            Long id,
            Long mcuId,
            BigDecimal temperature,
            BigDecimal humidity,
            BigDecimal mq135,
            BigDecimal mq2,
            BigDecimal mq8,
            LocalDateTime recordedAt
    ) {
    }

    // Chuyển Entity thành DTO
    private SensorResponse toResponse(SensorLogs log) {

        return new SensorResponse(
                log.getId(),
                log.getDeviceMcu().getId(),
                log.getTemperature(),
                log.getHumidity(),
                log.getMq135(),
                log.getMq2(),
                log.getMq8(),
                log.getRecordedAt()
        );
    }

    // ==================================================
    // 1. ESP32 GỬI DỮ LIỆU
    // POST /api/sensors/logs
    // ==================================================
    @PostMapping("/logs")
    public ResponseEntity<SensorResponse> receiveSensorData(
            @RequestBody SensorDataRequest request
    ) {

        SensorLogs log = sensorLogsService.saveSensorData(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(toResponse(log));
    }

    // ==================================================
    // 2. LẤY TOÀN BỘ DỮ LIỆU CẢM BIẾN
    // GET /api/sensors/logs
    // ==================================================
    @GetMapping("/logs")
    public ResponseEntity<List<SensorResponse>> getAllLogs() {

        List<SensorResponse> logs = sensorLogsService
                .getAllSensorLogs()
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(logs);
    }

    // ==================================================
    // 3. LẤY LỊCH SỬ THEO THIẾT BỊ
    // GET /api/sensors/logs/{deviceId}/history
    // ==================================================
    @GetMapping("/logs/{deviceId}/history")
    public ResponseEntity<List<SensorResponse>> getHistory(
            @PathVariable Long deviceId
    ) {

        List<SensorResponse> logs = sensorLogsService
                .getSensorHistory(deviceId)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(logs);
    }

    // ==================================================
    // 4. LẤY DỮ LIỆU MỚI NHẤT
    // GET /api/sensors/logs/{deviceId}/latest
    // ==================================================
    @GetMapping("/logs/{deviceId}/latest")
    public ResponseEntity<SensorResponse> getLatest(
            @PathVariable Long deviceId
    ) {

        SensorLogs log = sensorLogsService
                .getLatestSensorData(deviceId);

        return ResponseEntity.ok(toResponse(log));
    }

    // ==================================================
    // 5. ĐẾM SỐ BẢN GHI
    // GET /api/sensors/logs/{deviceId}/count
    // ==================================================
    @GetMapping("/logs/{deviceId}/count")
    public ResponseEntity<Long> countLogs(
            @PathVariable Long deviceId
    ) {

        long count = sensorLogsService.countSensorLogs(deviceId);

        return ResponseEntity.ok(count);
    }
}