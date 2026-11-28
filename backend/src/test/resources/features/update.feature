Feature: Update blood tests

  Scenario: Update a saved blood test
    Given I am authenticated
    And a blood test exists with HGB value 145
    When I update that blood test to HGB value 150
    Then the response status is 200
    And the blood test contains HGB value 150
