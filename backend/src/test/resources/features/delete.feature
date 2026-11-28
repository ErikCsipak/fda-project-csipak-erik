Feature: Delete blood tests

  Scenario: Delete a saved blood test
    Given I am authenticated
    And a blood test exists with HGB value 145
    When I delete that blood test
    Then the response status is 204
    And the blood test is no longer available
