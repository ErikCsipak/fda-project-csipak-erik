package com.lyfepulse.api;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;

class ApiResourceTest {
    private static final String AUTHORIZATION = "Bearer test-token";
    private static final Long USER_ID = 42L;
    private static final Long TEST_ID = 7L;

    private ApiResource resource;
    private RecordingAppService service;

    @BeforeEach
    void setUp() {
        service = new RecordingAppService();
        resource = new ApiResource();
        resource.service = service;
    }

    @Test
    void listsTestsForAuthenticatedUser() {
        List<TestSummary> tests = List.of(summary());
        service.tests = tests;

        assertSame(tests, resource.tests(AUTHORIZATION));
        assertEquals(AUTHORIZATION, service.authorization);
        assertEquals(USER_ID, service.listUserId);
    }

    @Test
    void readsTestForAuthenticatedUser() {
        TestSummary test = summary();
        service.test = test;

        assertSame(test, resource.test(AUTHORIZATION, TEST_ID));
        assertEquals(AUTHORIZATION, service.authorization);
        assertEquals(USER_ID, service.getUserId);
        assertEquals(TEST_ID, service.getTestId);
    }

    @Test
    void createsTestForAuthenticatedUser() {
        TestInput input = new TestInput(Map.of("HGB", 145.0));
        TestSummary test = summary();
        service.test = test;

        assertSame(test, resource.create(AUTHORIZATION, input));
        assertEquals(AUTHORIZATION, service.authorization);
        assertEquals(USER_ID, service.saveUserId);
        assertSame(input, service.savedInput);
    }

    @Test
    void updatesTestForAuthenticatedUser() {
        TestInput input = new TestInput(Map.of("HGB", 150.0));
        TestSummary test = summary();
        service.test = test;

        assertSame(test, resource.update(AUTHORIZATION, TEST_ID, input));
        assertEquals(AUTHORIZATION, service.authorization);
        assertEquals(USER_ID, service.updateUserId);
        assertEquals(TEST_ID, service.updateTestId);
        assertSame(input, service.updatedInput);
    }

    @Test
    void deletesTestForAuthenticatedUser() {
        resource.delete(AUTHORIZATION, TEST_ID);

        assertEquals(AUTHORIZATION, service.authorization);
        assertEquals(USER_ID, service.deleteUserId);
        assertEquals(TEST_ID, service.deleteTestId);
    }

    private static TestSummary summary() {
        return new TestSummary(TEST_ID, Instant.parse("2026-01-01T00:00:00Z"),
                "test@example.com", Map.of("HGB", 145.0));
    }

    private static class RecordingAppService extends AppService {
        private String authorization;
        private Long listUserId;
        private Long getUserId;
        private Long getTestId;
        private Long saveUserId;
        private TestInput savedInput;
        private Long updateUserId;
        private Long updateTestId;
        private TestInput updatedInput;
        private Long deleteUserId;
        private Long deleteTestId;
        private List<TestSummary> tests;
        private TestSummary test;

        @Override
        public Long userId(String authorization) {
            this.authorization = authorization;
            return USER_ID;
        }

        @Override
        public List<TestSummary> list(Long userId) {
            listUserId = userId;
            return tests;
        }

        @Override
        public TestSummary get(Long userId, Long id) {
            getUserId = userId;
            getTestId = id;
            return test;
        }

        @Override
        public TestSummary save(Long userId, TestInput input) {
            saveUserId = userId;
            savedInput = input;
            return test;
        }

        @Override
        public TestSummary update(Long userId, Long id, TestInput input) {
            updateUserId = userId;
            updateTestId = id;
            updatedInput = input;
            return test;
        }

        @Override
        public void delete(Long userId, Long id) {
            deleteUserId = userId;
            deleteTestId = id;
        }
    }
}
