Feature: Create blood tests

  Scenario: Save a blood test
    Given I am authenticated
    When I create a blood test with HGB value 145
    Then the response status is 200
    And the blood test contains HGB value 145
