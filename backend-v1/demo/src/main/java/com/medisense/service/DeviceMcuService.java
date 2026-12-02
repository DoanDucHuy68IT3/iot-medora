package com.medisense.service;

import com.medisense.entity.DeviceMcu;
import com.medisense.entity.User;

import com.medisense.repository.DeviceMcuRepository;
import com.medisense.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class DeviceMcuService {

    private final DeviceMcuRepository deviceMcuRepository;
    private final UserRepository userRepository;

    // Constructor thủ công - Không sử dụng Lombok
    public DeviceMcuService(
            DeviceMcuRepository deviceMcuRepository,
            UserRepository userRepository
    ) {
        this.deviceMcuRepository = deviceMcuRepository;
        this.userRepository = userRepository;
    }

    // ==================================================
    // 1. THÊM THIẾT BỊ ESP32
    // ==================================================
    @Transactional
    public DeviceMcu createDevice(
            Long userId,
            String macAddress,
            String deviceName,
            String location
    ) {

        // Kiểm tra người dùng
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("Người dùng không tồn tại")
                );

        // Kiểm tra tên thiết bị
        if (deviceName == null || deviceName.isBlank()) {
            throw new IllegalArgumentException(
                    "Tên thiết bị không được để trống"
            );
        }

        // Chuẩn hóa địa chỉ MAC
        String normalizedMac = normalizeMac(macAddress);

        // Kiểm tra địa chỉ MAC tồn tại
        if (deviceMcuRepository.existsByMacAddress(normalizedMac)) {
            throw new IllegalArgumentException(
                    "Địa chỉ MAC đã được đăng ký"
            );
        }

        // Tạo thiết bị mới - Không sử dụng Builder
        DeviceMcu device = new DeviceMcu();

        device.setUser(user);
        device.setMacAddress(normalizedMac);
        device.setDeviceName(deviceName.trim());
        device.setLocation(location);
        device.setStatus("UNKNOWN");

        // Lưu MySQL
        return deviceMcuRepository.save(device);
    }

    // ==================================================
    // 2. LẤY DANH SÁCH THIẾT BỊ CỦA USER
    // ==================================================
    @Transactional(readOnly = true)
    public List<DeviceMcu> getDevicesByUser(Long userId) {

        return deviceMcuRepository.findByUserId(userId);
    }

    // ==================================================
    // 3. LẤY CHI TIẾT THIẾT BỊ
    // ==================================================
    @Transactional(readOnly = true)
    public DeviceMcu getDeviceById(
            Long deviceId,
            Long userId
    ) {

        return deviceMcuRepository
                .findByIdAndUserId(deviceId, userId)
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy thiết bị")
                );
    }

    // ==================================================
    // 4. TÌM THIẾT BỊ THEO MAC ADDRESS
    // ==================================================
    @Transactional(readOnly = true)
    public DeviceMcu getDeviceByMac(String macAddress) {

        String normalizedMac = normalizeMac(macAddress);

        return deviceMcuRepository
                .findByMacAddress(normalizedMac)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Không tìm thấy thiết bị với MAC: "
                                        + normalizedMac
                        )
                );
    }

    // ==================================================
    // 5. CẬP NHẬT THÔNG TIN THIẾT BỊ
    // ==================================================
    @Transactional
    public DeviceMcu updateDevice(
            Long deviceId,
            Long userId,
            String deviceName,
            String location
    ) {

        // Kiểm tra quyền sở hữu thiết bị
        DeviceMcu device = deviceMcuRepository
                .findByIdAndUserId(deviceId, userId)
                .orElseThrow(() ->
                        new RuntimeException("Thiết bị không tồn tại")
                );

        if (deviceName == null || deviceName.isBlank()) {
            throw new IllegalArgumentException(
                    "Tên thiết bị không được để trống"
            );
        }

        // Cập nhật thông tin
        device.setDeviceName(deviceName.trim());
        device.setLocation(location);

        return deviceMcuRepository.save(device);
    }

    // ==================================================
    // 6. XÓA THIẾT BỊ
    // ==================================================
    @Transactional
    public void deleteDevice(
            Long deviceId,
            Long userId
    ) {

        DeviceMcu device = deviceMcuRepository
                .findByIdAndUserId(deviceId, userId)
                .orElseThrow(() ->
                        new RuntimeException("Thiết bị không tồn tại")
                );

        deviceMcuRepository.delete(device);
    }

    // ==================================================
    // 7. CẬP NHẬT TRẠNG THÁI CẢM BIẾN ESP32
    // ==================================================
    @Transactional
    public DeviceMcu updateDeviceStatus(
            String macAddress,
            String status
    ) {

        // Kiểm tra trạng thái hợp lệ
        if (!"OK".equals(status) && !"ERROR".equals(status)) {
            throw new IllegalArgumentException(
                    "Trạng thái phải là OK hoặc ERROR"
            );
        }

        // Tìm thiết bị
        DeviceMcu device = getDeviceByMac(macAddress);

        // Cập nhật trạng thái tổng thể cảm biến
        device.setStatus(status);

        // Cập nhật thời gian nhận dữ liệu mới nhất
        device.setLastSeen(LocalDateTime.now());

        return deviceMcuRepository.save(device);
    }

    // ==================================================
    // 8. ĐẾM SỐ THIẾT BỊ CỦA USER
    // ==================================================
    @Transactional(readOnly = true)
    public long countDevicesByUser(Long userId) {

        return deviceMcuRepository.countByUserId(userId);
    }

    // ==================================================
    // 9. LẤY THIẾT BỊ THEO TRẠNG THÁI
    // ==================================================
    @Transactional(readOnly = true)
    public List<DeviceMcu> getDevicesByStatus(String status) {

        if (!"OK".equals(status)
                && !"ERROR".equals(status)
                && !"UNKNOWN".equals(status)) {

            throw new IllegalArgumentException(
                    "Trạng thái không hợp lệ"
            );
        }

        return deviceMcuRepository.findByStatus(status);
    }

    // ==================================================
    // 10. CHUẨN HÓA ĐỊA CHỈ MAC
    // ==================================================
    private String normalizeMac(String macAddress) {

        if (macAddress == null || macAddress.isBlank()) {
            throw new IllegalArgumentException(
                    "Địa chỉ MAC không được để trống"
            );
        }

        String normalized = macAddress.trim()
                .toUpperCase(Locale.ROOT);

        // Kiểm tra định dạng MAC
        if (!normalized.matches(
                "^([0-9A-F]{2}:){5}[0-9A-F]{2}$"
        )) {
            throw new IllegalArgumentException(
                    "Địa chỉ MAC không hợp lệ"
            );
        }

        return normalized;
    }
}