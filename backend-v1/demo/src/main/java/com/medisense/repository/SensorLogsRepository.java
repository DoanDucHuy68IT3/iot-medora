package com.medisense.repository;

import com.medisense.entity.SensorLogs;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SensorLogsRepository
        extends JpaRepository<SensorLogs, Long> {

    // Lấy toàn bộ lịch sử cảm biến của ESP32
    List<SensorLogs> findByDeviceMcuIdOrderByRecordedAtDesc(
            Long deviceId
    );

    // Lấy bản ghi mới nhất
    Optional<SensorLogs> findFirstByDeviceMcuIdOrderByRecordedAtDesc(
            Long deviceId
    );

    // Đếm số bản ghi của thiết bị
    long countByDeviceMcuId(Long deviceId);

    // Lấy tất cả bản ghi, mới nhất trước
    List<SensorLogs> findAllByOrderByRecordedAtDesc();
}