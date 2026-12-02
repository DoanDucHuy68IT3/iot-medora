package com.medisense.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "device_mcu")
public class DeviceMcu {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "mac_address", nullable = false, unique = true, length = 17)
    private String macAddress;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "device_name", nullable = false, length = 100)
    private String deviceName;

    @Column(name = "location", length = 255)
    private String location;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "UNKNOWN";

    @Column(name = "last_seen")
    private LocalDateTime lastSeen;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    // Constructor mặc định
    public DeviceMcu() {
    }

    // Constructor đầy đủ
    public DeviceMcu(
            Long id,
            String macAddress,
            User user,
            String deviceName,
            String location,
            String status,
            LocalDateTime lastSeen,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        this.id = id;
        this.macAddress = macAddress;
        this.user = user;
        this.deviceName = deviceName;
        this.location = location;
        this.status = status;
        this.lastSeen = lastSeen;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    // ================= GETTER =================

    public Long getId() {
        return id;
    }

    public String getMacAddress() {
        return macAddress;
    }

    public User getUser() {
        return user;
    }

    public String getDeviceName() {
        return deviceName;
    }

    public String getLocation() {
        return location;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getLastSeen() {
        return lastSeen;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    // ================= SETTER =================

    public void setId(Long id) {
        this.id = id;
    }

    public void setMacAddress(String macAddress) {
        this.macAddress = macAddress;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public void setDeviceName(String deviceName) {
        this.deviceName = deviceName;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public void setStatus(String status) {
        if (status == null ||
                (!status.equals("OK") &&
                 !status.equals("ERROR") &&
                 !status.equals("UNKNOWN"))) {
            throw new IllegalArgumentException("Trạng thái không hợp lệ");
        }

        this.status = status;
    }

    public void setLastSeen(LocalDateTime lastSeen) {
        this.lastSeen = lastSeen;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    // ================= LIFECYCLE =================

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        updatedAt = now;

        if (status == null) {
            status = "UNKNOWN";
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}