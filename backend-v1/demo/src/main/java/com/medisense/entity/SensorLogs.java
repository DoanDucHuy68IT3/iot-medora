package com.medisense.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "sensor_logs")
public class SensorLogs {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mcu_id", nullable = false)
    private DeviceMcu deviceMcu;

    @Column(name = "temperature", precision = 6, scale = 2)
    private BigDecimal temperature;

    @Column(name = "humidity", precision = 6, scale = 2)
    private BigDecimal humidity;

    @Column(name = "mq135", precision = 6, scale = 2)
    private BigDecimal mq135;

    @Column(name = "mq2", precision = 6, scale = 2)
    private BigDecimal mq2;

    @Column(name = "mq8", precision = 6, scale = 2)
    private BigDecimal mq8;

    @Column(name = "recorded_at", nullable = false, updatable = false)
    private LocalDateTime recordedAt;

    public SensorLogs() {
    }

    // ================= GETTERS =================

    public Long getId() {
        return id;
    }

    public DeviceMcu getDeviceMcu() {
        return deviceMcu;
    }

    public BigDecimal getTemperature() {
        return temperature;
    }

    public BigDecimal getHumidity() {
        return humidity;
    }

    public BigDecimal getMq135() {
        return mq135;
    }

    public BigDecimal getMq2() {
        return mq2;
    }

    public BigDecimal getMq8() {
        return mq8;
    }

    public LocalDateTime getRecordedAt() {
        return recordedAt;
    }

    // ================= SETTERS =================

    public void setId(Long id) {
        this.id = id;
    }

    public void setDeviceMcu(DeviceMcu deviceMcu) {
        this.deviceMcu = deviceMcu;
    }

    public void setTemperature(BigDecimal temperature) {
        this.temperature = temperature;
    }

    public void setHumidity(BigDecimal humidity) {
        this.humidity = humidity;
    }

    public void setMq135(BigDecimal mq135) {
        this.mq135 = mq135;
    }

    public void setMq2(BigDecimal mq2) {
        this.mq2 = mq2;
    }

    public void setMq8(BigDecimal mq8) {
        this.mq8 = mq8;
    }

    public void setRecordedAt(LocalDateTime recordedAt) {
        this.recordedAt = recordedAt;
    }

    @PrePersist
    protected void onCreate() {
        if (recordedAt == null) {
            recordedAt = LocalDateTime.now();
        }
    }
}