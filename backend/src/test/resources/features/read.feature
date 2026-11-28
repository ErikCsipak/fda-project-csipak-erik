Feature: Read blood tests

  Scenario: Read a saved blood test
    Given I am authenticated
    And a blood test exists with HGB value 145
    When I read that blood test
    Then the response status is 200
    And the blood test contains HGB value 145
