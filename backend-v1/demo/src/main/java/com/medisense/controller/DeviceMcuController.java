package com.medisense.controller;

import com.medisense.entity.DeviceMcu;
import com.medisense.service.DeviceMcuService;

import lombok.Data;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/devices")
@RequiredArgsConstructor
@CrossOrigin
public class DeviceMcuController {

    private final DeviceMcuService deviceMcuService;

    // ==========================================
    // DTO REQUEST
    // ==========================================
    @Data
    public static class DeviceRequest {
        private String macAddress;
        private String deviceName;
        private String location;
    }

    // ==========================================
    // DTO RESPONSE
    // ==========================================
    public record DeviceResponse(
            Long id,
            String macAddress,
            Long userId,
            String deviceName,
            String location,
            String status,
            LocalDateTime lastSeen,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    // Chuyển Entity thành Response DTO
    private DeviceResponse toResponse(DeviceMcu device) {
        return new DeviceResponse(
                device.getId(),
                device.getMacAddress(),
                device.getUser().getId(),
                device.getDeviceName(),
                device.getLocation(),
                device.getStatus(),
                device.getLastSeen(),
                device.getCreatedAt(),
                device.getUpdatedAt()
        );
    }

    // ==========================================
    // 1. THÊM THIẾT BỊ
    // POST /api/devices?userId=1
    // ==========================================
    @PostMapping
    public ResponseEntity<DeviceResponse> createDevice(
            @RequestParam Long userId,
            @RequestBody DeviceRequest request
    ) {

        DeviceMcu device = deviceMcuService.createDevice(
                userId,
                request.getMacAddress(),
                request.getDeviceName(),
                request.getLocation()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(toResponse(device));
    }

    // ==========================================
    // 2. LẤY DANH SÁCH THIẾT BỊ CỦA USER
    // GET /api/devices?userId=1
    // ==========================================
    @GetMapping
    public ResponseEntity<List<DeviceResponse>> getDevices(
            @RequestParam Long userId
    ) {

        List<DeviceResponse> devices = deviceMcuService
                .getDevicesByUser(userId)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(devices);
    }

    // ==========================================
    // 3. LẤY CHI TIẾT THIẾT BỊ
    // GET /api/devices/101?userId=1
    // ==========================================
    @GetMapping("/{id}")
    public ResponseEntity<DeviceResponse> getDeviceById(
            @PathVariable Long id,
            @RequestParam Long userId
    ) {

        DeviceMcu device = deviceMcuService
                .getDeviceById(id, userId);

        return ResponseEntity.ok(toResponse(device));
    }

    // ==========================================
    // 4. CẬP NHẬT THÔNG TIN THIẾT BỊ
    // PUT /api/devices/101?userId=1
    // ==========================================
    @PutMapping("/{id}")
    public ResponseEntity<DeviceResponse> updateDevice(
            @PathVariable Long id,
            @RequestParam Long userId,
            @RequestBody DeviceRequest request
    ) {

        DeviceMcu device = deviceMcuService.updateDevice(
                id,
                userId,
                request.getDeviceName(),
                request.getLocation()
        );

        return ResponseEntity.ok(toResponse(device));
    }

    // ==========================================
    // 5. XÓA THIẾT BỊ
    // DELETE /api/devices/101?userId=1
    // ==========================================
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDevice(
            @PathVariable Long id,
            @RequestParam Long userId
    ) {

        deviceMcuService.deleteDevice(id, userId);

        return ResponseEntity.noContent().build();
    }

    // ==========================================
    // 6. ĐẾM THIẾT BỊ CỦA USER
    // GET /api/devices/count?userId=1
    // ==========================================
    @GetMapping("/count")
    public ResponseEntity<Long> countDevices(
            @RequestParam Long userId
    ) {

        long count = deviceMcuService.countDevicesByUser(userId);

        return ResponseEntity.ok(count);
    }

    // ==========================================
    // 7. LỌC THIẾT BỊ THEO TRẠNG THÁI
    // GET /api/devices/status/OK
    // ==========================================
    @GetMapping("/status/{status}")
    public ResponseEntity<List<DeviceResponse>> getDevicesByStatus(
            @PathVariable String status
    ) {

        List<DeviceResponse> devices = deviceMcuService
                .getDevicesByStatus(status)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(devices);
    }
}