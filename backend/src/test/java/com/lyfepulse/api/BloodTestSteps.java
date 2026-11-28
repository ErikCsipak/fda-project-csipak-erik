package com.lyfepulse.api;

import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import io.restassured.http.ContentType;
import io.restassured.response.Response;

import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;

public class BloodTestSteps {
    private String token;
    private Long testId;
    private Response response;

    @Given("I am authenticated")
    public void authenticate() {
        response = given().contentType(ContentType.JSON)
                .body(Map.of("email", "cucumber-" + UUID.randomUUID() + "@example.com",
                        "password", "cucumber-password"))
                .post("/api/auth/register");
        assertEquals(200, response.statusCode());
        token = response.jsonPath().getString("token");
    }

    @Given("a blood test exists with HGB value {double}")
    public void aBloodTestExists(double value) {
        createBloodTest(value);
        assertEquals(200, response.statusCode());
        testId = response.jsonPath().getLong("id");
    }

    @When("I create a blood test with HGB value {double}")
    public void createBloodTest(double value) {
        response = authenticatedRequest()
                .body(Map.of("values", Map.of("HGB", value)))
                .post("/api/tests");
        if (response.statusCode() == 200) {
            testId = response.jsonPath().getLong("id");
        }
    }

    @When("I read that blood test")
    public void readBloodTest() {
        response = authenticatedRequest().get("/api/tests/{id}", testId);
    }

    @When("I update that blood test to HGB value {double}")
    public void updateBloodTest(double value) {
        response = authenticatedRequest()
                .body(Map.of("values", Map.of("HGB", value)))
                .put("/api/tests/{id}", testId);
    }

    @When("I delete that blood test")
    public void deleteBloodTest() {
        response = authenticatedRequest().delete("/api/tests/{id}", testId);
    }

    @Then("the response status is {int}")
    public void responseStatusIs(int status) {
        assertEquals(status, response.statusCode());
    }

    @Then("the blood test contains HGB value {double}")
    public void bloodTestContainsHgbValue(double value) {
        assertEquals(value, response.jsonPath().getDouble("values.HGB"), 0.001);
    }

    @Then("the blood test is no longer available")
    public void bloodTestIsNoLongerAvailable() {
        response = authenticatedRequest().get("/api/tests/{id}", testId);
        assertEquals(404, response.statusCode());
    }

    private io.restassured.specification.RequestSpecification authenticatedRequest() {
        return given().contentType(ContentType.JSON).header("Authorization", "Bearer " + token);
    }
}
