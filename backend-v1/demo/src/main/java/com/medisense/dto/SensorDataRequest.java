package com.medisense.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;

public record SensorDataRequest(

        @JsonProperty("mac_address")
        String macAddress,

        @JsonProperty("status")
        String status,

        @JsonProperty("temperature")
        BigDecimal temperature,

        @JsonProperty("humidity")
        BigDecimal humidity,

        @JsonProperty("mq-135")
        BigDecimal mq135,

        @JsonProperty("mq-2")
        BigDecimal mq2,

        @JsonProperty("mq-8")
        BigDecimal mq8

) {
}