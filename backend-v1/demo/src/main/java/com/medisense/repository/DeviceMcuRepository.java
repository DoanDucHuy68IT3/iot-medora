package com.medisense.repository;

import com.medisense.entity.DeviceMcu;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DeviceMcuRepository
        extends JpaRepository<DeviceMcu, Long> {

    // Tìm thiết bị bằng MAC
    Optional<DeviceMcu> findByMacAddress(String macAddress);

    // Kiểm tra MAC tồn tại
    boolean existsByMacAddress(String macAddress);

    // Danh sách thiết bị theo User
    List<DeviceMcu> findByUserId(Long userId);

    // Tìm thiết bị thuộc User
    Optional<DeviceMcu> findByIdAndUserId(
            Long id,
            Long userId
    );

    // Danh sách thiết bị theo trạng thái
    List<DeviceMcu> findByStatus(String status);

    // Đếm thiết bị của User
    long countByUserId(Long userId);
}