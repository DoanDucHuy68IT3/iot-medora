package com.medisense.service;

import com.medisense.dto.SensorDataRequest;
import com.medisense.entity.DeviceMcu;
import com.medisense.entity.SensorLogs;

import com.medisense.repository.DeviceMcuRepository;
import com.medisense.repository.SensorLogsRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class SensorLogsService {

    private final SensorLogsRepository sensorLogsRepository;
    private final DeviceMcuRepository deviceMcuRepository;

    // Constructor thủ công
    public SensorLogsService(
            SensorLogsRepository sensorLogsRepository,
            DeviceMcuRepository deviceMcuRepository
    ) {
        this.sensorLogsRepository = sensorLogsRepository;
        this.deviceMcuRepository = deviceMcuRepository;
    }

    // ==================================================
    // 1. NHẬN VÀ LƯU DỮ LIỆU TỪ ESP32
    // ==================================================
    @Transactional
    public SensorLogs saveSensorData(SensorDataRequest request) {

        if (request == null || request.macAddress() == null) {
            throw new IllegalArgumentException(
                    "Thiếu địa chỉ MAC của ESP32"
            );
        }

        // Chuẩn hóa MAC
        String macAddress = request.macAddress()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (!macAddress.matches(
                "^([0-9A-F]{2}:){5}[0-9A-F]{2}$"
        )) {
            throw new IllegalArgumentException(
                    "Địa chỉ MAC không hợp lệ"
            );
        }

        // Kiểm tra trạng thái
        String status = request.status();

        if (!"OK".equals(status) && !"ERROR".equals(status)) {
            throw new IllegalArgumentException(
                    "Status phải là OK hoặc ERROR"
            );
        }

        // Tìm ESP32 bằng MAC
        DeviceMcu device = deviceMcuRepository
                .findByMacAddress(macAddress)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Thiết bị ESP32 chưa được đăng ký"
                        )
                );

        LocalDateTime now = LocalDateTime.now();

        // Tạo bản ghi cảm biến
        SensorLogs log = new SensorLogs();

        log.setDeviceMcu(device);
        log.setTemperature(request.temperature());
        log.setHumidity(request.humidity());
        log.setMq135(request.mq135());
        log.setMq2(request.mq2());
        log.setMq8(request.mq8());
        log.setRecordedAt(now);

        // Lưu dữ liệu cảm biến
        SensorLogs savedLog = sensorLogsRepository.save(log);

        // Cập nhật trạng thái tổng thể ESP32
        device.setStatus(status);

        // Cập nhật thời gian gửi dữ liệu
        device.setLastSeen(now);

        deviceMcuRepository.save(device);

        return savedLog;
    }

    // ==================================================
    // 2. LẤY TOÀN BỘ LỊCH SỬ CẢM BIẾN
    // ==================================================
    @Transactional(readOnly = true)
    public List<SensorLogs> getSensorHistory(Long deviceId) {

        return sensorLogsRepository
                .findByDeviceMcuIdOrderByRecordedAtDesc(deviceId);
    }

    // ==================================================
    // 3. LẤY DỮ LIỆU MỚI NHẤT
    // ==================================================
    @Transactional(readOnly = true)
    public SensorLogs getLatestSensorData(Long deviceId) {

        return sensorLogsRepository
                .findFirstByDeviceMcuIdOrderByRecordedAtDesc(deviceId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Thiết bị chưa có dữ liệu cảm biến"
                        )
                );
    }

    // ==================================================
    // 4. LẤY TẤT CẢ DỮ LIỆU
    // ==================================================
    @Transactional(readOnly = true)
    public List<SensorLogs> getAllSensorLogs() {

        return sensorLogsRepository
                .findAllByOrderByRecordedAtDesc();
    }

    // ==================================================
    // 5. ĐẾM BẢN GHI THEO THIẾT BỊ
    // ==================================================
    @Transactional(readOnly = true)
    public long countSensorLogs(Long deviceId) {

        return sensorLogsRepository.countByDeviceMcuId(deviceId);
    }
}