package com.lyfepulse.api;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import io.quarkus.hibernate.orm.panache.PanacheEntityBase;

@Entity @Table(name = "USERS")
class UserEntity extends PanacheEntityBase {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
  @Column(nullable = false, unique = true) public String email;
  @Column(name = "password_hash", nullable = false) public String passwordHash;
}

@Entity @Table(name = "RECOMMENDED_VALUES")
class RecommendedValue extends PanacheEntityBase {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
  @Column(nullable = false, unique = true) public String component;
  @Column(name = "minimum_value", nullable = false) public double minimum;
  @Column(name = "maximum_value", nullable = false) public double maximum;
  @Column(nullable = false) public String unit;
  @Column(nullable = false) public String description;
}

@Entity @Table(name = "TESTS")
class BloodTest extends PanacheEntityBase {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
  @Column(name = "created_at", nullable = false) public Instant createdAt;
  @Column(name = "created_by", nullable = false) public Long createdBy;
  @Column(name = "values_json", nullable = false, columnDefinition = "jsonb")
  @JdbcTypeCode(SqlTypes.JSON)
  public Map<String, Double> values;
}


