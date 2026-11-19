package com.lyfepulse.api;

import jakarta.persistence.*;
import java.time.Instant;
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
}

@Entity @Table(name = "TESTS")
class BloodTest extends PanacheEntityBase {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
  @Column(name = "created_at", nullable = false) public Instant createdAt;
  @Column(name = "user_id", nullable = false) public Long userId;
  public Double hemoglobin, glucose, cholesterol, whiteBloodCells, platelets, hematocrit, creatinine, uricAcid, sodium, potassium;
}
