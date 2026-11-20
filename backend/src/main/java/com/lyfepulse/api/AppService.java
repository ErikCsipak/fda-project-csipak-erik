package com.lyfepulse.api;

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
    validateTestInput(input);
    BloodTest test = new BloodTest(); test.createdBy = userId; test.createdAt = Instant.now(); test.values = new LinkedHashMap<>(input.values());
    test.persist(); return summary(test);
  }
  @Transactional public TestSummary update(Long userId, Long id, TestInput input) {
    validateTestInput(input);
    BloodTest test = BloodTest.find("id = ?1 and createdBy = ?2", id, userId).firstResult();
    if (test == null) throw error(404, "Blood test not found");
    test.values = new LinkedHashMap<>(input.values());
    test.persist();
    return summary(test);
  }
  @Transactional public void delete(Long userId, Long id) {
    BloodTest test = BloodTest.find("id = ?1 and createdBy = ?2", id, userId).firstResult();
    if (test == null) throw error(404, "Blood test not found");
    test.delete();
  }
  private void validateTestInput(TestInput input) {
    if (input == null || input.values() == null || input.values().isEmpty()) throw error(400, "At least one component is required");
    Set<String> validComponents = recommendations().stream().map(Recommendation::component).collect(java.util.stream.Collectors.toSet());
    input.values().forEach((name, value) -> { if (!validComponents.contains(name) || value == null) throw error(400, "Invalid component or value"); });
  }
  public List<TestSummary> list(Long userId) { return BloodTest.<BloodTest>list("createdBy = ?1 order by createdAt desc", userId).stream().map(this::summary).toList(); }
  public TestSummary get(Long userId, Long id) { BloodTest test = BloodTest.find("id = ?1 and createdBy = ?2", id, userId).firstResult(); if (test == null) throw error(404, "Blood test not found"); return summary(test); }
  public List<Recommendation> recommendations() { return RecommendedValue.<RecommendedValue>listAll().stream().map(r -> new Recommendation(r.component, r.minimum, r.maximum, r.unit, r.description)).toList(); }
  private AuthResponse session(UserEntity user) { String token = UUID.randomUUID().toString(); sessions.put(token, user.id); return new AuthResponse(token, user.email); }
  private TestSummary summary(BloodTest t) {
    UserEntity user = UserEntity.findById(t.createdBy);
    return new TestSummary(t.id, t.createdAt, user == null ? null : user.email, t.values);
  }
  private static void validateCredentials(Credentials c) { if (c == null || c.email() == null || !c.email().contains("@") || c.password() == null || c.password().length() < 8) throw error(400, "A valid email and password of at least 8 characters are required"); }
  private static WebApplicationException error(int status, String message) { return new WebApplicationException(message, Response.status(status).entity(Map.of("error", message)).build()); }
}
