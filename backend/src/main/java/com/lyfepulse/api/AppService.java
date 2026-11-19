package com.lyfepulse.api;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import org.mindrot.jbcrypt.BCrypt;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@ApplicationScoped
public class AppService {
  private final Map<String, Long> sessions = new ConcurrentHashMap<>();
  private static final List<String> COMPONENTS = List.of("hemoglobin", "glucose", "cholesterol", "whiteBloodCells", "platelets", "hematocrit", "creatinine", "uricAcid", "sodium", "potassium");
  private static final Map<String, String> UNITS = Map.of("hemoglobin", "g/L", "glucose", "mmol/L", "cholesterol", "mmol/L", "whiteBloodCells", "10^9/L", "platelets", "10^9/L", "hematocrit", "%", "creatinine", "µmol/L", "uricAcid", "µmol/L", "sodium", "mmol/L", "potassium", "mmol/L");
  private static final Map<String, double[]> RANGES = Map.of("hemoglobin", new double[]{120, 160}, "glucose", new double[]{3.9, 5.6}, "cholesterol", new double[]{3.0, 5.2}, "whiteBloodCells", new double[]{4, 10}, "platelets", new double[]{150, 400}, "hematocrit", new double[]{36, 48}, "creatinine", new double[]{45, 90}, "uricAcid", new double[]{150, 360}, "sodium", new double[]{135, 145}, "potassium", new double[]{3.5, 5.1});

  @PostConstruct @Transactional
  void seedRecommendations() {
    if (RecommendedValue.count() == 0) for (String component : COMPONENTS) {
      RecommendedValue value = new RecommendedValue(); value.component = component; value.minimum = RANGES.get(component)[0]; value.maximum = RANGES.get(component)[1]; value.unit = UNITS.get(component); value.persist();
    }
  }

  @Transactional public AuthResponse register(Credentials credentials) {
    validateCredentials(credentials);
    if (UserEntity.count("email", credentials.email().toLowerCase()) > 0) throw error(409, "Email is already registered");
    UserEntity user = new UserEntity(); user.email = credentials.email().toLowerCase(); user.passwordHash = BCrypt.hashpw(credentials.password(), BCrypt.gensalt(12)); user.persist();
    return session(user);
  }
  public AuthResponse login(Credentials credentials) {
    validateCredentials(credentials);
    UserEntity user = UserEntity.find("email", credentials.email().toLowerCase()).firstResult();
    if (user == null || !BCrypt.checkpw(credentials.password(), user.passwordHash)) throw error(401, "Invalid email or password");
    return session(user);
  }
  public Long userId(String authorization) {
    if (authorization == null || !authorization.startsWith("Bearer ")) throw error(401, "Authentication required");
    Long id = sessions.get(authorization.substring(7));
    if (id == null) throw error(401, "Session expired");
    return id;
  }
  @Transactional public TestSummary save(Long userId, TestInput input) {
    BloodTest test = new BloodTest(); test.userId = userId; test.createdAt = Instant.now();
    if (input == null || input.values() == null || input.values().isEmpty()) throw error(400, "At least one component is required");
    input.values().forEach((name, value) -> { if (!COMPONENTS.contains(name) || value == null) throw error(400, "Invalid component or value"); set(test, name, value); });
    test.persist(); return summary(test);
  }
  public List<TestSummary> list(Long userId) { return BloodTest.<BloodTest>list("userId = ?1 order by createdAt desc", userId).stream().map(this::summary).toList(); }
  public TestSummary get(Long userId, Long id) { BloodTest test = BloodTest.find("id = ?1 and userId = ?2", id, userId).firstResult(); if (test == null) throw error(404, "Blood test not found"); return summary(test); }
  public List<Recommendation> recommendations() { return RecommendedValue.<RecommendedValue>listAll().stream().map(r -> new Recommendation(r.component, r.minimum, r.maximum, r.unit)).toList(); }
  private AuthResponse session(UserEntity user) { String token = UUID.randomUUID().toString(); sessions.put(token, user.id); return new AuthResponse(token, user.email); }
  private TestSummary summary(BloodTest t) { Map<String, Double> values = new LinkedHashMap<>(); for (String c : COMPONENTS) { Double v = get(t, c); if (v != null) values.put(c, v); } return new TestSummary(t.id, t.createdAt, values); }
  private static void set(BloodTest t, String c, Double v) { switch(c) { case "hemoglobin" -> t.hemoglobin=v; case "glucose" -> t.glucose=v; case "cholesterol" -> t.cholesterol=v; case "whiteBloodCells" -> t.whiteBloodCells=v; case "platelets" -> t.platelets=v; case "hematocrit" -> t.hematocrit=v; case "creatinine" -> t.creatinine=v; case "uricAcid" -> t.uricAcid=v; case "sodium" -> t.sodium=v; case "potassium" -> t.potassium=v; default -> throw error(400, "Invalid component"); } }
  private static Double get(BloodTest t, String c) { return switch(c) { case "hemoglobin" -> t.hemoglobin; case "glucose" -> t.glucose; case "cholesterol" -> t.cholesterol; case "whiteBloodCells" -> t.whiteBloodCells; case "platelets" -> t.platelets; case "hematocrit" -> t.hematocrit; case "creatinine" -> t.creatinine; case "uricAcid" -> t.uricAcid; case "sodium" -> t.sodium; case "potassium" -> t.potassium; default -> null; }; }
  private static void validateCredentials(Credentials c) { if (c == null || c.email() == null || !c.email().contains("@") || c.password() == null || c.password().length() < 8) throw error(400, "A valid email and password of at least 8 characters are required"); }
  private static WebApplicationException error(int status, String message) { return new WebApplicationException(message, Response.status(status).entity(Map.of("error", message)).build()); }
}
