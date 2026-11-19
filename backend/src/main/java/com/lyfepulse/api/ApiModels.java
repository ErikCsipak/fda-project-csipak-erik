package com.lyfepulse.api;

import java.time.Instant;
import java.util.Map;

record Credentials(String email, String password) {}
record AuthResponse(String token, String email) {}
record TestInput(Map<String, Double> values) {}
record TestSummary(Long id, Instant createdAt, String createdBy, Map<String, Double> values) {}
record Recommendation(String component, double minimum, double maximum, String unit, String description) {}

