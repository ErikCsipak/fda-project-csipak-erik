package com.lyfepulse.api;

import io.cucumber.core.cli.Main;
import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

@QuarkusTest
class RunCucumberIT {
    @Test
    void runCucumberFeatures() {
        byte exitCode = Main.run(
                new String[]{"--glue", "com.lyfepulse.api", "--plugin", "pretty", "classpath:features"},
                Thread.currentThread().getContextClassLoader());
        assertEquals(0, exitCode, "Cucumber scenarios failed");
    }
}
