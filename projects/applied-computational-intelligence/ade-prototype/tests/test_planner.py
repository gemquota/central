import pytest
from ade.planner import validate_plan

def test_valid_plan():
    plan = {"summary":"Inspect then test", "steps":[{"description":"List files","rationale":"Understand layout","command":["pwd"]}], "risks":[]}
    assert validate_plan(plan)["steps"][0]["command"] == ["pwd"]

def test_rejects_arbitrary_shell():
    plan = {"summary":"Bad", "steps":[{"description":"Run shell","rationale":"No","command":["sh","-c","rm -rf /"]}]}
    with pytest.raises(PermissionError):
        validate_plan(plan)

def test_rejects_malformed_command():
    with pytest.raises(ValueError):
        validate_plan({"summary":"Bad","steps":[{"description":"x","rationale":"y","command":"pwd"}]})
